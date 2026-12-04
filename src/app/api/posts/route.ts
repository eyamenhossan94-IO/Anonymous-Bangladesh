import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createPostSchema } from "@/lib/validation/schemas";
import { sanitizeText, getClientIpFromHeaders } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { PostType, Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const postType = sp.get("postType") as PostType | null;
  const communityId = sp.get("communityId");
  const topic = sp.get("topic");
  const confessionZone = sp.get("confessionZone");
  const sort = sp.get("sort") || "recent";
  const auth = await getAuthContext();

  const now = new Date();
  const where: Prisma.PostWhereInput = {
    isRemoved: false,
    OR: [{ isWhisper: false }, { isWhisper: true, whisperExpiresAt: { gt: now } }]
  };

  if (postType && Object.values(PostType).includes(postType)) where.postType = postType;
  if (communityId) where.communityId = communityId;
  if (topic) where.topic = topic;
  if (confessionZone) where.confessionZone = confessionZone;

  const orderBy: Prisma.PostOrderByWithRelationInput[] =
    sort === "relevant"
      ? [{ likeCount: "desc" }, { commentCount: "desc" }, { createdAt: "desc" }]
      : [{ createdAt: "desc" }];

  const posts = await prisma.post.findMany({
    where,
    orderBy,
    take: 40,
    include: {
      author: { select: { id: true, username: true, avatarId: true, level: true } },
      community: { select: { id: true, slug: true, name: true } },
      place: { select: { id: true, slug: true, name: true, district: true, safetyLabel: true } },
      poll: { include: { options: true } },
      comments: {
        where: { isRemoved: false, parentId: null },
        orderBy: [{ isHelpful: "desc" }, { createdAt: "asc" }],
        take: 10,
        include: {
          author: { select: { id: true, username: true, avatarId: true, level: true } }
        }
      }
    }
  });

  let likedIds = new Set<string>();
  let bookmarkedIds = new Set<string>();
  let votedPollMap = new Map<string, string>();

  if (auth) {
    const [likes, bookmarks, pollVotes] = await Promise.all([
      prisma.postReaction.findMany({
        where: { profileId: auth.profile.id, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true }
      }),
      prisma.postBookmark.findMany({
        where: { profileId: auth.profile.id, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true }
      }),
      prisma.pollVote.findMany({
        where: {
          profileId: auth.profile.id,
          pollId: { in: posts.map((p) => p.poll?.id).filter((id): id is string => Boolean(id)) }
        },
        select: { pollId: true, optionId: true }
      })
    ]);
    likedIds = new Set(likes.map((l) => l.postId));
    bookmarkedIds = new Set(bookmarks.map((b) => b.postId));
    votedPollMap = new Map(pollVotes.map((v) => [v.pollId, v.optionId]));
  }

  // Mask author identity on one-time anonymous posts before returning to clients
  const safePosts = posts.map((p) => ({
    id: p.id,
    postType: p.postType,
    topic: p.topic,
    confessionZone: p.confessionZone,
    title: p.title,
    content: p.content,
    isOneTimeAnon: p.isOneTimeAnon,
    isWhisper: p.isWhisper,
    whisperExpiresAt: p.whisperExpiresAt,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    createdAt: p.createdAt,
    author: p.isOneTimeAnon
      ? { id: null, username: p.anonAlias || "MaskedVoice", avatarId: "avatar-lantern", level: "ANONYMOUS" }
      : p.author,
    community: p.community,
    place: p.place,
    poll: p.poll
      ? {
          ...p.poll,
          viewerVotedOptionId: votedPollMap.get(p.poll.id) ?? null
        }
      : null,
    comments: p.comments.map((c) => ({
      ...c,
      author: c.isOneTimeAnon
        ? { id: null, username: c.anonAlias || "MaskedReply", avatarId: "avatar-owl", level: "ANONYMOUS" }
        : c.author
    })),
    viewerLiked: likedIds.has(p.id),
    viewerBookmarked: bookmarkedIds.has(p.id)
  }));

  return NextResponse.json({ posts: safePosts });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to publish to the community." }, { status: 401 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`post:${auth.profile.id}:${ip}`, 20, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Posting rate limit reached." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid post content." },
      { status: 400 }
    );
  }

  const anonAlias = parsed.data.isOneTimeAnon
    ? `AnonVoice_${Math.floor(100 + Math.random() * 899)}`
    : null;

  const whisperExpiresAt =
    parsed.data.isWhisper && parsed.data.whisperHours
      ? new Date(Date.now() + parsed.data.whisperHours * 60 * 60 * 1000)
      : parsed.data.isWhisper
        ? new Date(Date.now() + 24 * 60 * 60 * 1000)
        : null;

  const post = await prisma.$transaction(async (tx) => {
    const created = await tx.post.create({
      data: {
        authorId: auth.profile.id,
        postType: parsed.data.postType,
        communityId: parsed.data.communityId || null,
        placeId: parsed.data.placeId || null,
        topic: parsed.data.topic ? sanitizeText(parsed.data.topic, 60) : null,
        confessionZone: parsed.data.confessionZone ? sanitizeText(parsed.data.confessionZone, 50) : null,
        title: parsed.data.title ? sanitizeText(parsed.data.title, 160) : null,
        content: sanitizeText(parsed.data.content, 4000),
        isOneTimeAnon: parsed.data.isOneTimeAnon,
        anonAlias,
        isWhisper: parsed.data.isWhisper,
        whisperExpiresAt
      }
    });

    if (parsed.data.postType === "POLL" && parsed.data.pollQuestion && parsed.data.pollOptions?.length) {
      await tx.poll.create({
        data: {
          postId: created.id,
          question: sanitizeText(parsed.data.pollQuestion, 240),
          options: {
            create: parsed.data.pollOptions.map((opt) => ({
              label: sanitizeText(opt, 100)
            }))
          }
        }
      });
    }

    return created;
  });

  return NextResponse.json({ post }, { status: 201 });
}
