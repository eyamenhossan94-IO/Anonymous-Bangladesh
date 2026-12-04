"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SafetyBadge } from "@/components/ui/safety-badge";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQ);
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuery(initialQ);
  }, [initialQ]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(query.trim())}`)
      .then((r) => r.json())
      .then(setResults)
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Global Search</h1>
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, districts, reviews, posts, communities..."
            className="pl-9"
          />
        </div>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Searching across Bangladesh...</p>}

      {results && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Places ({results.places?.length || 0})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {results.places?.map((p: any) => (
                <Link key={p.id} href={`/places/${p.slug}`} className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:border-primary/40">
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.district} · {p.subCategory}</p>
                  </div>
                  <SafetyBadge label={p.safetyLabel} compact />
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Districts ({results.districts?.length || 0})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {results.districts?.map((d: any) => (
                <Link key={d.name} href={`/discover`} className="block rounded-lg border border-border p-2.5 text-sm hover:border-primary/40">
                  {d.name} ({d.nameBn}) — {d.division} Division
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Community Posts ({results.posts?.length || 0})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {results.posts?.map((post: any) => (
                <Link key={post.id} href="/feed" className="block rounded-lg border border-border p-3 text-xs space-y-1">
                  <p className="font-semibold text-cyan-400">@{post.author.username}</p>
                  <p className="line-clamp-2 text-sm">{post.title || post.content}</p>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Communities & Reviews</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {results.communities?.map((c: any) => (
                <Link key={c.id} href="/communities" className="block rounded-lg border border-border p-2.5 text-xs">
                  <strong>{c.name}</strong> · {c.memberCount} members
                </Link>
              ))}
              {results.reviews?.map((r: any) => (
                <Link key={r.id} href={`/places/${r.place.slug}`} className="block rounded-lg bg-muted/40 p-2.5 text-xs">
                  Review on <strong>{r.place.name}</strong>: {r.body.slice(0, 90)}...
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">Loading...</div>}>
      <SearchContent />
    </Suspense>
  );
}
