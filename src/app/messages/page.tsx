"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Send, ShieldBan, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";

export default function MessagesPage() {
  const { auth } = useApp();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [recipientUsername, setRecipientUsername] = useState("");
  const [newMessageText, setNewMessageText] = useState("");
  const [isAnonymousQ, setIsAnonymousQ] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  async function load() {
    const res = await fetch("/api/messages");
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations || []);
      if (!selectedId && data.conversations?.length) {
        setSelectedId(data.conversations[0].id);
      }
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function startNew(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "send",
        recipientUsername,
        message: newMessageText,
        isAnonymousQ
      })
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Could not send message.");
      return;
    }
    setRecipientUsername("");
    setNewMessageText("");
    setSelectedId(data.conversationId);
    await load();
  }

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "send", conversationId: selectedId, message: replyText })
    });
    if (res.ok) {
      setReplyText("");
      await load();
    }
  }

  async function acceptRequest(conversationId: string) {
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "accept", conversationId })
    });
    await load();
  }

  async function blockUser(username: string) {
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "block", recipientUsername: username })
    });
    setStatusMsg(`Blocked @${username}.`);
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in to access private messages</h1>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === selectedId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Mail className="h-5 w-5 text-cyan-400" />
          Messages & Anonymous Inbox
        </h1>
        <p className="text-sm text-muted-foreground">
          Message members by their anonymous handle, accept requests, or disable incoming messages
          anytime in your profile settings.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm text-cyan-300">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">New Message</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={startNew} className="space-y-3">
                <Input
                  required
                  value={recipientUsername}
                  onChange={(e) => setRecipientUsername(e.target.value)}
                  placeholder="Recipient handle (e.g. SilentReviewer_18)"
                />
                <Textarea
                  required
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  placeholder="Write your message..."
                />
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymousQ}
                    onChange={(e) => setIsAnonymousQ(e.target.checked)}
                  />
                  Send as Anonymous Inbox question
                </label>
                <Button type="submit" size="sm" className="w-full">Send Message</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Conversations</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {conversations.length === 0 ? (
                <p className="text-xs text-muted-foreground">No conversations yet.</p>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left rounded-lg border p-3 text-xs ${
                      selectedId === c.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted"
                    }`}
                  >
                    <div className="flex justify-between font-semibold">
                      <span>{c.peer.username}</span>
                      {c.isAnonymousQ && <Badge variant="outline">Anon Inbox</Badge>}
                    </div>
                    <p className="text-muted-foreground mt-1 truncate">
                      {c.messages[c.messages.length - 1]?.body || "No messages"}
                    </p>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-8">
          <Card className="h-full flex flex-col">
            {activeConv ? (
              <>
                <CardHeader className="border-b border-border flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{activeConv.peer.username}</CardTitle>
                    {!activeConv.isAccepted && (
                      <p className="text-xs text-amber-400">Pending message request</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {!activeConv.isAccepted && (
                      <Button size="sm" variant="outline" onClick={() => acceptRequest(activeConv.id)}>
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </Button>
                    )}
                    {activeConv.peer.id && (
                      <Button size="sm" variant="ghost" onClick={() => blockUser(activeConv.peer.username)}>
                        <ShieldBan className="h-3.5 w-3.5 text-rose-400" />
                        Block
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[420px]">
                  {activeConv.messages.map((m: any) => {
                    const mine = m.senderId === auth.profile?.id;
                    return (
                      <div
                        key={m.id}
                        className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${
                          mine ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        <p>{m.body}</p>
                        <p className="text-[10px] opacity-70 mt-1">{formatRelativeDate(m.createdAt)}</p>
                      </div>
                    );
                  })}
                </CardContent>
                <form onSubmit={sendReply} className="border-t border-border p-3 flex gap-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Reply..."
                  />
                  <Button type="submit" size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </>
            ) : (
              <CardContent className="p-8 text-sm text-muted-foreground">
                Select a conversation or send a message using a member&apos;s handle.
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
