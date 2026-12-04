"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Flag,
  EyeOff,
  Clock,
  Send
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AvatarChip } from "@/components/ui/avatar-chip";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";
import type { PostType } from "@prisma/client";

const CONFESSION_ZONES = [
  "University",
  "Career Struggles",
  "Family Discussions",
  "Relationships",
  "Friendship",
  "Personal Experiences",
  "Anonymous Questions"
];

export default function CommunityFeedPage() {
  const { auth } = useApp();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "CONFESSION" | "QUESTION" | "POLL">("all");
  const [confessionZone, setConfessionZone] = useState("");
  const [sort, setSort] = useState<"recent" | "relevant">("recent");

  // Composer state
  const [postType, setPostType] = useState<PostType>("TEXT");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [zone, setZone] = useState("University");
  const [isOneTimeAnon, setIsOneTimeAnon] = useState(false);
  const [isWhisper, setIsWhisper] = useState(false);
  const [whisperHours, setWhisperHours] = useState(24);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionA, setPollOptionA] = useState("");
  const [pollOptionB, setPollOptionB] = useState("");
  const [posting, setPosting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (tab !== "all") params.set("postType", tab);
    if (tab === "CONFESSION" && confessionZone) params.set("confessionZone", confessionZone);
    params.set("sort", sort);

    try {
      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();
      setPosts(data.posts || []);
    } finally {
      setLoading(false);
    }
  }, [tab, confessionZone, sort]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setPosting(true);
    try {
      const payload: Record<string, unknown> = {
        postType,
        title: title || undefined,
        content,
        confessionZone: postType === "CONFESSION" ? zone : undefined,
        isOneTimeAnon,
        isWhisper,
        whisperHours: isWhisper ? whisperHours : undefined
      };
      if (postType === "POLL" && pollQuestion && pollOptionA && pollOptionB) {
        payload.pollQuestion = pollQuestion;
        payload.pollOptions = [pollOptionA, pollOptionB];
      }
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setTitle("");
        setContent("");
        setPollQuestion("");
        setPollOptionA("");
        setPollOptionB("");
        await loadPosts();
      }
    } finally {
      setPosting(false);
    }
  }

  async function interact(postId: string, action: "like" | "bookmark" | "comment", commentText?: string) {
    const res = await fetch(`/api/posts/${postId}/interact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, content: commentText })
    });
    if (res.ok) {
      if (action === "comment") {
        setCommentDrafts((d) => ({ ...d, [postId]: "" }));
      }
      await loadPosts();
    }
  }

  async function votePoll(pollId: string, optionId: string) {
    const res = await fetch("/api/polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollId, optionId })
    });
    if (res.ok) await loadPosts();
  }

  async function reportPost(postId: string) {
    const reason = window.prompt("Reason for reporting this post:");
    if (!reason) return;
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "POST", targetId: postId, reason })
    });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Community Feed</h1>
          <p className="text-sm text-muted-foreground">
            Share stories, place tips, polls, Confession Zone threads, or temporary Whisper posts.
          </p>
        </div>

        <select
          className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
          value={sort}
          onChange={(e) => setSort(e.target.value as "recent" | "relevant")}
        >
          <option value="recent">Sort: Recent</option>
          <option value="relevant">Sort: Relevant</option>
        </select>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: "All Feed" },
          { id: "CONFESSION", label: "Confession Zone" },
          { id: "QUESTION", label: "Questions" },
          { id: "POLL", label: "Polls" }
        ].map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={tab === item.id ? "default" : "outline"}
            onClick={() => setTab(item.id as typeof tab)}
          >
            {item.label}
          </Button>
        ))}

        {tab === "CONFESSION" && (
          <select
            className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs ml-auto"
            value={confessionZone}
            onChange={(e) => setConfessionZone(e.target.value)}
          >
            <option value="">All Zones</option>
            {CONFESSION_ZONES.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>
        )}
      </div>

      {/* Post Composer */}
      {auth.authenticated ? (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handlePublish} className="space-y-3">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <select
                  className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                  value={postType}
                  onChange={(e) => setPostType(e.target.value as PostType)}
                >
                  <option value="TEXT">Community Post</option>
                  <option value="EXPERIENCE">Local Experience</option>
                  <option value="QUESTION">Question</option>
                  <option value="CONFESSION">Confession Zone</option>
                  <option value="POLL">Community Poll</option>
                </select>

                {postType === "CONFESSION" && (
                  <select
                    className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                  >
                    {CONFESSION_ZONES.map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                )}
              </div>

              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Optional headline..."
              />
              <Textarea
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write something constructive, ask for advice, or share a local tip..."
              />

              {postType === "POLL" && (
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input required value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} placeholder="Poll question" />
                  <Input required value={pollOptionA} onChange={(e) => setPollOptionA(e.target.value)} placeholder="Option 1" />
                  <Input required value={pollOptionB} onChange={(e) => setPollOptionB(e.target.value)} placeholder="Option 2" />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isOneTimeAnon}
                      onChange={(e) => setIsOneTimeAnon(e.target.checked)}
                    />
                    <EyeOff className="h-3.5 w-3.5 text-cyan-400" />
                    Mask handle for this post
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isWhisper}
                      onChange={(e) => setIsWhisper(e.target.checked)}
                    />
                    <Clock className="h-3.5 w-3.5 text-amber-400" />
                    Whisper Mode (expires in {whisperHours}h)
                  </label>
                  {isWhisper && (
                    <select
                      className="h-7 rounded border border-border bg-background px-2"
                      value={whisperHours}
                      onChange={(e) => setWhisperHours(Number(e.target.value))}
                    >
                      <option value={6}>6h</option>
                      <option value={24}>24h</option>
                      <option value={72}>72h</option>
                    </select>
                  )}
                </div>

                <Button type="submit" size="sm" disabled={posting}>
                  {posting ? "Publishing..." : "Post"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Sign in to post, vote on polls, or reply.</span>
            <Link href="/login"><Button size="sm">Sign in</Button></Link>
          </CardContent>
        </Card>
      )}

      {/* Feed List */}
      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading community feed...</p>
        ) : posts.length === 0 ? (
          <Card><CardContent className="p-6 text-sm text-muted-foreground">No posts found in this view.</CardContent></Card>
        ) : (
          posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <AvatarChip
                    username={post.author.username}
                    avatarId={post.author.avatarId}
                    level={post.author.level}
                    clickable={!post.isOneTimeAnon}
                  />
                  <div className="flex items-center gap-1.5">
                    {post.confessionZone && <Badge variant="outline">{post.confessionZone}</Badge>}
                    {post.isWhisper && <Badge variant="yellow">Whisper</Badge>}
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeDate(post.createdAt)}
                    </span>
                  </div>
                </div>

                {post.title && <h2 className="text-base font-semibold">{post.title}</h2>}
                <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
                  {post.content}
                </p>

                {post.place && (
                  <Link
                    href={`/places/${post.place.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-xs hover:border-primary/40"
                  >
                    <span>Linked Place: <strong>{post.place.name}</strong> ({post.place.district})</span>
                  </Link>
                )}

                {post.poll && (
                  <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
                    <p className="text-xs font-semibold">{post.poll.question}</p>
                    <div className="space-y-1.5">
                      {post.poll.options.map((opt: any) => {
                        const total = post.poll.options.reduce((s: number, o: any) => s + o.voteCount, 0);
                        const pct = total > 0 ? Math.round((opt.voteCount / total) * 100) : 0;
                        const selected = post.poll.viewerVotedOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={Boolean(post.poll.viewerVotedOptionId)}
                            onClick={() => votePoll(post.poll.id, opt.id)}
                            className={`w-full rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                              selected ? "border-primary bg-primary/15" : "border-border hover:bg-muted"
                            }`}
                          >
                            <div className="flex justify-between">
                              <span>{opt.label}</span>
                              <span>{pct}% ({opt.voteCount})</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-border/60">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={post.viewerLiked ? "default" : "ghost"}
                      onClick={() => interact(post.id, "like")}
                    >
                      <Heart className="h-4 w-4" />
                      {post.likeCount}
                    </Button>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground px-2">
                      <MessageCircle className="h-4 w-4" />
                      {post.commentCount}
                    </span>
                    <Button
                      size="sm"
                      variant={post.viewerBookmarked ? "secondary" : "ghost"}
                      onClick={() => interact(post.id, "bookmark")}
                    >
                      <Bookmark className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => reportPost(post.id)} title="Report">
                    <Flag className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Comments */}
                {post.comments?.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    {post.comments.map((c: any) => (
                      <div key={c.id} className="rounded-lg bg-muted/40 px-3 py-2 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-cyan-400">{c.author.username}</span>
                          {c.isHelpful && <Badge variant="green">Helpful Answer</Badge>}
                        </div>
                        <p className="text-foreground/90">{c.content}</p>
                      </div>
                    ))}
                  </div>
                )}

                {auth.authenticated && (
                  <div className="flex gap-2 pt-1">
                    <Input
                      className="h-8 text-xs"
                      value={commentDrafts[post.id] || ""}
                      onChange={(e) =>
                        setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                      }
                      placeholder="Write a reply..."
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={() => interact(post.id, "comment", commentDrafts[post.id])}
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
