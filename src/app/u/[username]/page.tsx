"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AvatarChip } from "@/components/ui/avatar-chip";
import { formatRelativeDate } from "@/lib/utils";

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const username = params?.username;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!username) return;
    fetch(`/api/profiles/${encodeURIComponent(username)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-muted-foreground">Loading member profile...</div>;
  }

  if (!data) {
    return <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-muted-foreground">Anonymous member not found.</div>;
  }

  const { profile, levelProgress, badges, stats, recentReviews, submittedPlaces } = data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <AvatarChip
              username={profile.username}
              avatarId={profile.avatarId}
              level={profile.level}
              clickable={false}
            />
            <div className="flex gap-2">
              <Badge variant="cyan">{profile.reputationPoints} BRS pts</Badge>
              <Badge variant="green">Trust {profile.trustScore.toFixed(1)}</Badge>
              <Badge variant="outline">{levelProgress.current.label}</Badge>
            </div>
          </div>

          {profile.bio && <p className="text-sm text-muted-foreground">{profile.bio}</p>}

          <div className="grid grid-cols-3 gap-3 text-center text-xs pt-2 border-t border-border/60">
            <div><strong className="text-base">{stats.reviews}</strong><p className="text-muted-foreground">Reviews</p></div>
            <div><strong className="text-base">{stats.visits}</strong><p className="text-muted-foreground">Visits</p></div>
            <div><strong className="text-base">{stats.safetyReviews}</strong><p className="text-muted-foreground">Safety Reports</p></div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-amber-400" />
              Badges ({badges.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {badges.map((b: any) => (
              <div key={b.name} className="rounded-lg border border-border p-3 text-xs">
                <p className="font-semibold">{b.name}</p>
                <p className="text-muted-foreground">{b.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Contributions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {submittedPlaces.map((p: any) => (
              <Link key={p.id} href={`/places/${p.slug}`} className="block rounded-lg border border-border p-3 text-xs hover:border-primary/40">
                <span className="font-semibold">{p.name}</span> · {p.district}
              </Link>
            ))}
            {recentReviews.map((r: any) => (
              <Link key={r.id} href={`/places/${r.place.slug}`} className="block rounded-lg bg-muted/40 p-3 text-xs space-y-1">
                <div className="flex justify-between font-medium">
                  <span>{r.place.name}</span>
                  <span>★ {r.overallRating}.0 · {formatRelativeDate(r.createdAt)}</span>
                </div>
                <p className="text-muted-foreground line-clamp-2">{r.body}</p>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
