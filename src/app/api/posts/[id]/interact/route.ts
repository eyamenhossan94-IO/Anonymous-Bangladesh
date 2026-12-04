import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { sanitizeText } from "@/lib/security/sanitize";
import { awardReputationPoints } from "@/lib/reputation/engine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to interact with posts." }, { status: 401 });
  }

  const { id: postId } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action: "like" | "bookmark" | "comment" | "mark_helpful_comment";
    content?: string;
    isOneTimeAnon?: boolean;
    commentId?: string;
  };

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post || post.isRemoved) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  if (body.action === "like") {
    const existing = await prisma.postReaction.findUnique({
      where: { postId_profileId_type: { postId, profileId: auth.profile.id, type: "LIKE" } }
    });
    if (existing) {
      await prisma.$transaction([
        prisma.postReaction.delete({ where: { id: existing.id } }),
        prisma.post.update({ where: { id: postId }, data: { likeCount: { decrement: 1 } } })
      ]);
      return NextResponse.json({ liked: false });
    } else {
      await prisma.$transaction([
        prisma.postReaction.create({ data: { postId, profileId: auth.profile.id, type: "LIKE" } }),
        prisma.post.update({ where: { id: postId }, data: { likeCount: { increment: 1 } } })
      ]);
      return NextResponse.json({ liked: true });
    }
  }

  if (body.action === "bookmark") {
    const existing = await prisma.postBookmark.findUnique({
      where: { postId_profileId: { postId, profileId: auth.profile.id } }
    });
    if (existing) {
      await prisma.postBookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ bookmarked: false });
    } else {
      await prisma.postBookmark.create({ data: { postId, profileId: auth.profile.id } });
      return NextResponse.json({ bookmarked: true });
    }
  }

  if (body.action === "comment") {
    if (!body.content || body.content.trim().length < 1) {
      return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
    }
    const comment = await prisma.$transaction(async (tx) => {
      const created = await tx.postComment.create({
        data: {
          postId,
          authorId: auth.profile.id,
          content: sanitizeText(body.content!, 2000),
          isOneTimeAnon: Boolean(body.isOneTimeAnon),
          anonAlias: body.isOneTimeAnon ? `AnonReply_${Math.floor(100 + Math.random() * 899)}` : null
        },
        include: { author: { select: { id: true, username: true, avatarId: true, level: true } } }
      });
      await tx.post.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } });
      return created;
    });
    return NextResponse.json({ comment }, { status: 201 });
  }

  if (body.action === "mark_helpful_comment" && body.commentId) {
    if (post.authorId !== auth.profile.id) {
      return NextResponse.json({ error: "Only the post author can highlight a helpful answer." }, { status: 403 });
    }
    const comment = await prisma.postComment.findUnique({ where: { id: body.commentId } });
    if (!comment || comment.postId !== postId || comment.authorId === auth.profile.id) {
      return NextResponse.json({ error: "Invalid comment selection." }, { status: 400 });
    }
    await prisma.$transaction(async (tx) => {
      await tx.postComment.update({
        where: { id: comment.id },
        data: { isHelpful: true, helpfulVotes: { increment: 1 } }
      });
      await awardReputationPoints(
        {
          profileId: comment.authorId,
          eventType: "HELPFUL_ANSWER",
          sourceType: "post_comment",
          sourceId: comment.id,
          reason: "Answer marked helpful in community discussion"
        },
        tx
      );
    });
    return NextResponse.json({ markedHelpful: true });
  }

  return NextResponse.json({ error: "Unsupported interaction." }, { status: 400 });
}
