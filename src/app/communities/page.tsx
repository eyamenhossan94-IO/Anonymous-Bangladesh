"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Check } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-providers";

export default function CommunitiesPage() {
  const { auth } = useApp();
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningCommunityId, setJoiningCommunityId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/communities");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load communities.");
      setCommunities(data.communities || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load communities.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleJoin(communityId: string) {
    setError("");
    setJoiningCommunityId(communityId);
    try {
      const res = await fetch("/api/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ communityId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update community membership.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update community membership.");
    } finally {
      setJoiningCommunityId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Communities & Local Groups</h1>
        <p className="text-sm text-muted-foreground">
          Join regional and interest-based pseudonymous circles across Bangladesh.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading communities...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {communities.map((comm) => (
            <Card key={comm.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{comm.name}</CardTitle>
                    {comm.nameBn && (
                      <p className="text-xs text-muted-foreground mt-0.5">{comm.nameBn}</p>
                    )}
                  </div>
                  <Badge variant="outline">{comm.category}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">{comm.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {comm.memberCount} members
                  </span>
                  <span>{comm._count?.posts || 0} discussions</span>
                </div>
                <div className="flex gap-2">
                  {!auth.loading && !auth.authenticated && !comm.joined ? (
                    <Link href="/login" className="flex-1">
                      <Button size="sm" className="w-full">Sign in to join</Button>
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      variant={comm.joined ? "secondary" : "default"}
                      className="flex-1"
                      disabled={auth.loading || joiningCommunityId === comm.id}
                      onClick={() => toggleJoin(comm.id)}
                    >
                      {comm.joined && <Check className="h-3.5 w-3.5" />}
                      {joiningCommunityId === comm.id
                        ? "Updating..."
                        : comm.joined
                          ? "Joined"
                          : "Join Group"}
                    </Button>
                  )}
                  <Link href={`/feed`}>
                    <Button size="sm" variant="outline">Feed</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
