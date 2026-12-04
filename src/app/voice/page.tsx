"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Megaphone, ThumbsUp, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AvatarChip } from "@/components/ui/avatar-chip";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";

const VOICE_TOPICS = [
  "Education",
  "Universities",
  "Employment",
  "Careers",
  "Technology",
  "Government Services",
  "Transportation",
  "Environment",
  "Social Awareness",
  "Human Rights",
  "Consumer Rights",
  "Youth Development"
];

export default function VoiceOfBangladeshPage() {
  const { auth } = useApp();
  const [selectedTopic, setSelectedTopic] = useState("");
  const [posts, setPosts] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [topic, setTopic] = useState("Transportation");
  const [submitting, setSubmitting] = useState(false);

  const loadDiscussions = useCallback(async () => {
    const params = new URLSearchParams({ postType: "VOICE_DISCUSSION" });
    if (selectedTopic) params.set("topic", selectedTopic);
    const res = await fetch(`/api/posts?${params.toString()}`);
    const data = await res.json();
    setPosts(data.posts || []);
  }, [selectedTopic]);

  useEffect(() => {
    loadDiscussions();
  }, [loadDiscussions]);

  async function handleStartTopic(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postType: "VOICE_DISCUSSION",
          topic,
          title,
          content
        })
      });
      if (res.ok) {
        setTitle("");
        setContent("");
        await loadDiscussions();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpvote(postId: string) {
    const res = await fetch(`/api/posts/${postId}/interact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like" })
    });
    if (res.ok) await loadDiscussions();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
          <Megaphone className="h-4 w-4" />
          Voice of Bangladesh
        </div>
        <h1 className="text-2xl font-bold mt-1">Public Discussions & Social Awareness</h1>
        <p className="text-sm text-muted-foreground">
          Constructive anonymous discussions about campus issues, transit, tech careers, and consumer rights.
        </p>
      </div>

      {/* Topic Pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={selectedTopic === "" ? "default" : "outline"}
          onClick={() => setSelectedTopic("")}
        >
          All Topics
        </Button>
        {VOICE_TOPICS.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={selectedTopic === t ? "default" : "outline"}
            onClick={() => setSelectedTopic(t)}
          >
            {t}
          </Button>
        ))}
      </div>

      {auth.authenticated && (
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleStartTopic} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Discussion headline"
                  className="sm:col-span-2"
                />
                <select
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  {VOICE_TOPICS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <Textarea
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your perspective, practical suggestion, or question..."
              />
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Posting..." : "Start Discussion"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <AvatarChip username={post.author.username} avatarId={post.author.avatarId} level={post.author.level} />
                <div className="flex items-center gap-2">
                  {post.topic && <Badge variant="cyan">{post.topic}</Badge>}
                  <span className="text-xs text-muted-foreground">{formatRelativeDate(post.createdAt)}</span>
                </div>
              </div>
              {post.title && <h2 className="text-base font-semibold">{post.title}</h2>}
              <p className="text-sm text-foreground/90 leading-relaxed">{post.content}</p>
              <div className="flex items-center justify-between pt-2 border-t border-border/60">
                <Button size="sm" variant={post.viewerLiked ? "default" : "outline"} onClick={() => handleUpvote(post.id)}>
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Support ({post.likeCount})
                </Button>
                {post.comments?.some((c: any) => c.isHelpful) && (
                  <Badge variant="green">
                    <CheckCircle2 className="h-3 w-3" />
                    Helpful Answer Highlighted
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
