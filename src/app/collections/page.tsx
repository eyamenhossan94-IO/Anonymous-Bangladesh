"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Map, Route, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SafetyBadge } from "@/components/ui/safety-badge";
import { ALL_DISTRICTS } from "@/data/bangladesh-geo";
import { useApp } from "@/components/providers/app-providers";

export default function CollectionsAndJourneyPage() {
  const { auth } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [collectionTitle, setCollectionTitle] = useState("");
  const [tripTitle, setTripTitle] = useState("");
  const [tripBudget, setTripBudget] = useState("2500");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/collections");
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function createCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!collectionTitle.trim()) return;
    await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_collection", title: collectionTitle })
    });
    setCollectionTitle("");
    await load();
  }

  async function toggleDistrict(division: string, district: string) {
    await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_visited_district", division, district })
    });
    await load();
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault();
    if (!tripTitle.trim() || !data?.savedPlaces?.length) return;
    const placeIds = data.savedPlaces.slice(0, 4).map((s: any) => s.place.id);
    await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_itinerary",
        title: tripTitle,
        budgetBdt: Number(tripBudget) || undefined,
        placeIds
      })
    });
    setTripTitle("");
    await load();
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in for Saved Collections & Journey</h1>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">Loading collections...</div>;

  const visitedSet = new Set((data?.visitedDistricts || []).map((v: any) => v.district));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Saved Collections & My Bangladesh Journey</h1>
        <p className="text-sm text-muted-foreground">
          Organize favorite places, track explored districts out of 64, and plan multi-stop routes.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bookmark className="h-4 w-4 text-cyan-400" />
                Saved Places ({data?.savedPlaces?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data?.savedPlaces?.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Bookmark any place from Discover Bangladesh to see it here.
                </p>
              ) : (
                data.savedPlaces.map((item: any) => (
                  <Link
                    key={item.id}
                    href={`/places/${item.place.slug}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:border-primary/40"
                  >
                    <div>
                      <p className="font-medium">{item.place.name}</p>
                      <p className="text-xs text-muted-foreground">{item.place.district}</p>
                    </div>
                    <SafetyBadge label={item.place.safetyLabel} compact />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Custom Collections</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={createCollection} className="flex gap-2">
                <Input
                  value={collectionTitle}
                  onChange={(e) => setCollectionTitle(e.target.value)}
                  placeholder="e.g. Weekend Study Spots"
                />
                <Button type="submit" size="sm">
                  <Plus className="h-4 w-4" />
                  Create
                </Button>
              </form>
              {data?.collections?.map((col: any) => (
                <div key={col.id} className="rounded-lg border border-border p-3 text-sm">
                  <p className="font-medium">{col.title}</p>
                  <p className="text-xs text-muted-foreground">{col.items?.length || 0} places</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Map className="h-4 w-4 text-emerald-400" />
                My Bangladesh Journey ({visitedSet.size} / 64 Districts)
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[260px] overflow-y-auto">
              <div className="flex flex-wrap gap-1.5">
                {ALL_DISTRICTS.map((d) => {
                  const visited = visitedSet.has(d.name);
                  return (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => toggleDistrict(d.division, d.name)}
                      className={`rounded-md border px-2 py-1 text-xs transition-colors ${
                        visited
                          ? "border-emerald-500 bg-emerald-500/15 text-emerald-400 font-medium"
                          : "border-border text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Route className="h-4 w-4 text-amber-400" />
                Trip Planner
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form onSubmit={createTrip} className="flex flex-wrap gap-2">
                <Input
                  className="flex-1 min-w-[160px]"
                  value={tripTitle}
                  onChange={(e) => setTripTitle(e.target.value)}
                  placeholder="Itinerary title (uses saved places)"
                />
                <Input
                  type="number"
                  className="w-28"
                  value={tripBudget}
                  onChange={(e) => setTripBudget(e.target.value)}
                  placeholder="Budget ৳"
                />
                <Button type="submit" size="sm" disabled={!data?.savedPlaces?.length}>
                  Save Route
                </Button>
              </form>
              {data?.itineraries?.map((it: any) => (
                <div key={it.id} className="rounded-lg border border-border p-3 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-sm">
                    <span>{it.title}</span>
                    {it.budgetBdt && <span className="text-cyan-400">৳{it.budgetBdt}</span>}
                  </div>
                  <p className="text-muted-foreground">
                    Stops: {it.stops.map((s: any) => s.place.name).join(" → ")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
