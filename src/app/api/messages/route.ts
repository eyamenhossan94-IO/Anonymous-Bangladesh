import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { sanitizeText } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to access messages." }, { status: 401 });
  }

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ participantA: auth.profile.id }, { participantB: auth.profile.id }]
    },
    orderBy: { updatedAt: "desc" },
    include: {
      profileA: { select: { id: true, username: true, avatarId: true } },
      profileB: { select: { id: true, username: true, avatarId: true } },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 40
      }
    }
  });

  return NextResponse.json({
    conversations: conversations.map((c) => {
      const peer = c.participantA === auth.profile.id ? c.profileB : c.profileA;
      return {
        id: c.id,
        isAccepted: c.isAccepted,
        isAnonymousQ: c.isAnonymousQ,
        peer: c.isAnonymousQ && c.participantB === auth.profile.id ? { id: null, username: "Anonymous Sender", avatarId: "avatar-lantern" } : peer,
        messages: c.messages,
        updatedAt: c.updatedAt
      };
    })
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to send messages." }, { status: 401 });
  }

  const limit = checkRateLimit(`dm:${auth.profile.id}`, 30, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Message rate limit reached." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "send" | "accept" | "block";
    recipientUsername?: string;
    conversationId?: string;
    message?: string;
    isAnonymousQ?: boolean;
  };

  if (body.action === "accept" && body.conversationId) {
    await prisma.conversation.updateMany({
      where: { id: body.conversationId, participantB: auth.profile.id },
      data: { isAccepted: true }
    });
    return NextResponse.json({ accepted: true });
  }

  if (body.action === "block" && body.recipientUsername) {
    const target = await prisma.anonymousProfile.findUnique({
      where: { username: body.recipientUsername }
    });
    if (!target || target.id === auth.profile.id) {
      return NextResponse.json({ error: "Target member not found." }, { status: 404 });
    }
    await prisma.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId: auth.profile.id, blockedId: target.id } },
      create: { blockerId: auth.profile.id, blockedId: target.id },
      update: {}
    });
    return NextResponse.json({ blocked: true });
  }

  if (!body.message || body.message.trim().length < 1) {
    return NextResponse.json({ error: "Message text is required." }, { status: 400 });
  }

  let conversationId = body.conversationId;
  let recipientId: string | null = null;

  if (!conversationId && body.recipientUsername) {
    const recipient = await prisma.anonymousProfile.findUnique({
      where: { username: body.recipientUsername }
    });
    if (!recipient) {
      return NextResponse.json({ error: "Recipient username not found." }, { status: 404 });
    }
    if (recipient.id === auth.profile.id) {
      return NextResponse.json({ error: "Cannot message yourself." }, { status: 400 });
    }
    if (!recipient.allowIncomingMessages) {
      return NextResponse.json({ error: "This member has disabled incoming messages." }, { status: 403 });
    }
    if (body.isAnonymousQ && !recipient.allowAnonymousInbox) {
      return NextResponse.json({ error: "This member's anonymous inbox is disabled." }, { status: 403 });
    }

    const blocked = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: recipient.id, blockedId: auth.profile.id },
          { blockerId: auth.profile.id, blockedId: recipient.id }
        ]
      }
    });
    if (blocked) {
      return NextResponse.json({ error: "Messaging is unavailable with this user." }, { status: 403 });
    }

    recipientId = recipient.id;
    const existingConv = await prisma.conversation.findFirst({
      where: {
        OR: [
          { participantA: auth.profile.id, participantB: recipient.id },
          { participantA: recipient.id, participantB: auth.profile.id }
        ]
      }
    });

    if (existingConv) {
      conversationId = existingConv.id;
    } else {
      const createdConv = await prisma.conversation.create({
        data: {
          participantA: auth.profile.id,
          participantB: recipient.id,
          isAccepted: false,
          isAnonymousQ: Boolean(body.isAnonymousQ)
        }
      });
      conversationId = createdConv.id;
    }
  }

  if (!conversationId) {
    return NextResponse.json({ error: "Specify a conversation or recipient username." }, { status: 400 });
  }

  const conv = await prisma.conversation.findUnique({ where: { id: conversationId } });
  if (!conv || (conv.participantA !== auth.profile.id && conv.participantB !== auth.profile.id)) {
    return NextResponse.json({ error: "Conversation not accessible." }, { status: 403 });
  }

  const msg = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: {
        conversationId: conv.id,
        senderId: auth.profile.id,
        body: sanitizeText(body.message!, 2000)
      }
    });
    await tx.conversation.update({ where: { id: conv.id }, data: { updatedAt: new Date() } });
    const targetProfileId = recipientId || (conv.participantA === auth.profile.id ? conv.participantB : conv.participantA);
    await tx.notification.create({
      data: {
        profileId: targetProfileId,
        type: "MESSAGE",
        title: conv.isAnonymousQ ? "New anonymous inbox question" : "New private message",
        body: "You received a new message in your inbox.",
        linkUrl: "/messages"
      }
    });
    return created;
  });

  return NextResponse.json({ message: msg, conversationId: conv.id }, { status: 201 });
}
