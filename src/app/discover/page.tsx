"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Map as MapIcon,
  List,
  LocateFixed,
  Plus,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  SlidersHorizontal
} from "lucide-react";
import { BANGLADESH_DIVISIONS, getDistrictsForDivision } from "@/data/bangladesh-geo";
import {
  BUDGET_PRESETS,
  MOOD_FILTERS,
  PLACE_CATEGORIES,
  getCategoryLabel
} from "@/data/place-categories";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { SafetyBadge } from "@/components/ui/safety-badge";
import { useApp } from "@/components/providers/app-providers";
import type { MapPlacePin } from "@/components/map/bangladesh-map";
import type { PlaceMainCategory, SafetyLabel } from "@prisma/client";

const BangladeshMap = dynamic(() => import("@/components/map/bangladesh-map"), {
  ssr: false,
  loading: () => (
    <div className="h-[540px] w-full rounded-xl border border-border bg-muted/40 animate-pulse flex items-center justify-center text-sm text-muted-foreground">
      Loading Bangladesh map...
    </div>
  )
});

interface PlaceRecord extends MapPlacePin {
  description: string;
  address: string;
  isHiddenGem: boolean;
  isSponsored: boolean;
  distanceKm?: number | null;
}

function DiscoverContent() {
  const searchParams = useSearchParams();
  const { locale } = useApp();

  const [places, setPlaces] = useState<PlaceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [mapMode, setMapMode] = useState<"category" | "safety">("category");
  const [showDivisions, setShowDivisions] = useState(true);

  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [category, setCategory] = useState<PlaceMainCategory | "">("");
  const [safetyFilter, setSafetyFilter] = useState<SafetyLabel | "">("");
  const [mood, setMood] = useState("");
  const [maxBudget, setMaxBudget] = useState(searchParams.get("maxBudget") || "");
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState(searchParams.get("hiddenGems") === "1");
  const [sort, setSort] = useState("recommended");
  const [searchText, setSearchText] = useState("");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceRecord | null>(null);

  const districts = useMemo(() => getDistrictsForDivision(division), [division]);

  const mapViewport = useMemo(() => {
    if (district) {
      const distObj = districts.find((d) => d.name === district);
      if (distObj) return { center: [distObj.lat, distObj.lng] as [number, number], zoom: 11 };
    }
    if (division) {
      const divObj = BANGLADESH_DIVISIONS.find((d) => d.name === division);
      if (divObj) return { center: [divObj.lat, divObj.lng] as [number, number], zoom: divObj.zoom };
    }
    if (userCoords && sort === "nearby") {
      return { center: [userCoords.lat, userCoords.lng] as [number, number], zoom: 12 };
    }
    return { center: [23.685, 90.3563] as [number, number], zoom: 7 };
  }, [division, district, districts, userCoords, sort]);

  const fetchPlaces = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (division) params.set("division", division);
    if (district) params.set("district", district);
    if (category) params.set("category", category);
    if (safetyFilter) params.set("safety", safetyFilter);
    if (mood) params.set("mood", mood);
    if (maxBudget) params.set("maxBudget", maxBudget);
    if (hiddenGemsOnly) params.set("hiddenGems", "1");
    if (searchText.trim()) params.set("q", searchText.trim());
    params.set("sort", sort);
    if (userCoords) {
      params.set("lat", String(userCoords.lat));
      params.set("lng", String(userCoords.lng));
    }

    try {
      const res = await fetch(`/api/places?${params.toString()}`);
      const data = await res.json();
      setPlaces(data.places || []);
      if (data.places?.length && !selectedPlace) {
        setSelectedPlace(data.places[0]);
      }
    } finally {
      setLoading(false);
    }
  }, [division, district, category, safetyFilter, mood, maxBudget, hiddenGemsOnly, searchText, sort, userCoords]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  function requestNearby() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort("nearby");
      },
      () => {
        // User declined location permission; keep browsing normally
      }
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Discover Bangladesh</h1>
          <p className="text-sm text-muted-foreground">
            Explore places across 8 divisions and 64 districts, filter by budget or mood, and switch
            to Safe Bangladesh layer anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={mapMode === "safety" ? "default" : "outline"}
            onClick={() => setMapMode((m) => (m === "category" ? "safety" : "category"))}
          >
            <ShieldCheck className="h-4 w-4" />
            {mapMode === "safety" ? "Safety Layer: ON" : "Safety Map Mode"}
          </Button>
          <Button size="sm" variant="outline" onClick={requestNearby}>
            <LocateFixed className="h-4 w-4" />
            Near Me
          </Button>
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
            <Button
              size="sm"
              variant={viewMode === "map" ? "default" : "ghost"}
              className="h-8"
              onClick={() => setViewMode("map")}
            >
              <MapIcon className="h-4 w-4" />
              Map
            </Button>
            <Button
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              className="h-8"
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
              List
            </Button>
          </div>
          <Link href="/places/new">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Place
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter map by place or area..."
            />

            <select
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              value={division}
              onChange={(e) => {
                setDivision(e.target.value);
                setDistrict("");
              }}
              aria-label="Division"
            >
              <option value="">All 8 Divisions</option>
              {BANGLADESH_DIVISIONS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.nameBn})
                </option>
              ))}
            </select>

            <select
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              disabled={!division}
              aria-label="District"
            >
              <option value="">All Districts</option>
              {districts.map((dist) => (
                <option key={dist.name} value={dist.name}>
                  {dist.name} ({dist.nameBn})
                </option>
              ))}
            </select>

            <select
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value as PlaceMainCategory | "")}
              aria-label="Category"
            >
              <option value="">All Categories</option>
              {PLACE_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {locale === "bn" ? c.labelBn : c.label}
                </option>
              ))}
            </select>

            <select
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort order"
            >
              <option value="recommended">Recommended</option>
              <option value="safety_first">Safety First</option>
              <option value="popular">Most Popular</option>
              <option value="highest_rated">Highest Rated</option>
              <option value="newest">Newest</option>
              {userCoords && <option value="nearby">Nearest First</option>}
            </select>
          </div>

          {/* Mood, Budget, Safety & Hidden Gem Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Quick filters:
            </span>

            <button
              type="button"
              onClick={() => setHiddenGemsOnly((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 transition-colors ${
                hiddenGemsOnly
                  ? "border-amber-500 bg-amber-500/15 text-amber-400"
                  : "border-border text-muted-foreground hover:bg-muted"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Hidden Gems
            </button>

            <select
              className="h-7 rounded-full border border-border bg-background px-2.5 text-xs"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              aria-label="Budget filter"
            >
              <option value="">Any Budget</option>
              {BUDGET_PRESETS.map((b) => (
                <option key={b.amount} value={b.amount}>
                  {b.label}
                </option>
              ))}
            </select>

            <select
              className="h-7 rounded-full border border-border bg-background px-2.5 text-xs"
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              aria-label="Mood filter"
            >
              <option value="">Any Mood</option>
              {MOOD_FILTERS.map((m) => (
                <option key={m.key} value={m.key}>
                  {locale === "bn" ? m.labelBn : m.label}
                </option>
              ))}
            </select>

            <select
              className="h-7 rounded-full border border-border bg-background px-2.5 text-xs"
              value={safetyFilter}
              onChange={(e) => setSafetyFilter(e.target.value as SafetyLabel | "")}
              aria-label="Safety label filter"
            >
              <option value="">All Safety Tiers</option>
              <option value="GREEN">Positive Feedback (Green)</option>
              <option value="YELLOW">Mixed Experiences (Yellow)</option>
              <option value="RED">Reported Concerns (Red)</option>
              <option value="GREY">Insufficient Info (Grey)</option>
            </select>

            <label className="ml-auto inline-flex items-center gap-1.5 text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={showDivisions}
                onChange={(e) => setShowDivisions(e.target.checked)}
              />
              Division boundaries
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Map + Preview Split OR Full List View */}
      {viewMode === "map" ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <BangladeshMap
              places={places}
              mode={mapMode}
              showDivisions={showDivisions}
              center={mapViewport.center}
              zoom={mapViewport.zoom}
              onSelectPlace={(p) => setSelectedPlace(p as PlaceRecord)}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            {selectedPlace ? (
              <Card>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="outline" className="mb-2">
                        {getCategoryLabel(selectedPlace.mainCategory, locale)}
                      </Badge>
                      <h2 className="text-lg font-bold leading-snug">{selectedPlace.name}</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {selectedPlace.district}, {selectedPlace.division}
                      </p>
                    </div>
                    <Badge variant="cyan">★ {selectedPlace.averageRating.toFixed(1)}</Badge>
                  </div>

                  <SafetyBadge label={selectedPlace.safetyLabel} />

                  <p className="text-sm text-muted-foreground line-clamp-4 leading-relaxed">
                    {selectedPlace.description}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>{selectedPlace.reviewCount} reviews</span>
                    {selectedPlace.approxBudgetBdt ? (
                      <span>· ~৳{selectedPlace.approxBudgetBdt} avg</span>
                    ) : null}
                    {selectedPlace.distanceKm !== null && selectedPlace.distanceKm !== undefined ? (
                      <span>· {selectedPlace.distanceKm} km away</span>
                    ) : null}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Link href={`/places/${selectedPlace.slug}`} className="flex-1">
                      <Button className="w-full" size="sm">
                        Open Place Details
                      </Button>
                    </Link>
                    <a
                      href={`https://www.openstreetmap.org/directions?to=${selectedPlace.latitude},${selectedPlace.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button variant="outline" size="sm" title="Get external directions">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </a>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6 text-sm text-muted-foreground">
                  Select a pin on the map to inspect its community ratings and safety summary.
                </CardContent>
              </Card>
            )}

            <Card>
              <CardContent className="p-4 space-y-2 max-h-[250px] overflow-y-auto">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Matching Places ({places.length})
                </p>
                {loading ? (
                  <p className="text-xs text-muted-foreground">Updating results...</p>
                ) : places.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No places match these filters yet.</p>
                ) : (
                  places.slice(0, 12).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlace(p)}
                      className={`w-full text-left rounded-lg p-2.5 text-xs transition-colors border ${
                        selectedPlace?.id === p.id
                          ? "border-primary bg-primary/10"
                          : "border-transparent hover:bg-muted"
                      }`}
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span className="truncate">{p.name}</span>
                        <span className="text-cyan-400">★ {p.averageRating.toFixed(1)}</span>
                      </div>
                      <div className="text-muted-foreground mt-0.5">
                        {p.district} · {p.subCategory}
                      </div>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p) => (
            <Link key={p.id} href={`/places/${p.slug}`}>
              <Card className="h-full hover:border-primary/40 transition-colors">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {p.district}, {p.division} · {p.subCategory}
                      </p>
                    </div>
                    <Badge variant="cyan">★ {p.averageRating.toFixed(1)}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                  <div className="flex items-center justify-between">
                    <SafetyBadge label={p.safetyLabel} compact />
                    <span className="text-xs text-muted-foreground">{p.reviewCount} reviews</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">Loading...</div>}>
      <DiscoverContent />
    </Suspense>
  );
}
