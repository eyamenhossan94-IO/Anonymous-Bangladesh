"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, TrendingUp, MapPin, Info, Facebook, Copy, Share2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function BangladeshPulsePage() {
  const [polls, setPolls] = useState<any[]>([]);
  const [topPlaces, setTopPlaces] = useState<any[]>([]);
  const [divisionActivity, setDivisionActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/polls");
    const data = await res.json();
    setPolls(data.polls || []);
    setTopPlaces(data.topPlaces || []);
    setDivisionActivity(data.divisionActivity || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function castVote(pollId: string, optionId: string) {
    const res = await fetch("/api/polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollId, optionId })
    });
    if (res.ok) await load();
  }

  async function sharePoll(poll: any, platform: "facebook" | "copy" | "native") {
    const url = `${window.location.origin}/pulse?poll=${poll.slug || poll.id}`;
    await fetch("/api/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "poll", entityId: poll.id, platform })
    }).catch(() => undefined);
    if (platform === "facebook") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
    } else if (platform === "copy") {
      await navigator.clipboard.writeText(url);
    } else if (navigator.share) {
      await navigator.share({
        title: "Bangladesh Pulse",
        text: poll.question,
        url
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
          <BarChart3 className="h-4 w-4" />
          Bangladesh Pulse
        </div>
        <h1 className="text-2xl font-bold mt-1">Community Polls & Regional Insights</h1>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Voluntary community polls show member responses within the stated sample size and do not
          claim to represent the entire population of Bangladesh.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading Pulse analytics...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-semibold">Active Nationwide Polls</h2>
            {polls.map((poll) => (
              <Card key={poll.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base">{poll.question}</h3>
                    <Badge variant="outline">n = {poll.totalVotes}</Badge>
                  </div>
                  {poll.division && (
                    <p className="text-xs text-muted-foreground">Focus: {poll.division}</p>
                  )}
                  <div className="space-y-2">
                    {poll.options.map((opt: any) => {
                      const pct =
                        poll.totalVotes > 0 ? Math.round((opt.voteCount / poll.totalVotes) * 100) : 0;
                      const chosen = poll.viewerVotedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(poll.viewerVotedOptionId)}
                          onClick={() => castVote(poll.id, opt.id)}
                          className={`relative w-full overflow-hidden rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                            chosen ? "border-primary bg-primary/15" : "border-border hover:bg-muted/60"
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-cyan-500/15 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative flex justify-between font-medium">
                            <span>{opt.label}</span>
                            <span>{pct}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {poll.closesAt && (
                    <p className="text-xs text-muted-foreground">
                      Closes {new Date(poll.closesAt).toLocaleString()}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => sharePoll(poll, "facebook")}>
                      <Facebook className="h-4 w-4" /> Facebook
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => sharePoll(poll, "copy")}>
                      <Copy className="h-4 w-4" /> Copy link
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => sharePoll(poll, "native")}>
                      <Share2 className="h-4 w-4" /> Share
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  Most Reviewed Destinations
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {topPlaces.map((p) => (
                  <Link
                    key={p.id}
                    href={`/places/${p.slug}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:border-primary/40"
                  >
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.district}, {p.division}</p>
                    </div>
                    <Badge variant="cyan">★ {p.averageRating.toFixed(1)}</Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  Places Listed by Division
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {divisionActivity.map((d) => (
                  <div key={d.division} className="flex items-center justify-between text-sm">
                    <span>{d.division}</span>
                    <span className="font-semibold text-cyan-400">{d.placeCount}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
