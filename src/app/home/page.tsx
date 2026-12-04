"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  ShieldCheck,
  Award,
  TrendingUp,
  Plus,
  AlertTriangle,
  Compass,
  MessageSquare
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SafetyBadge } from "@/components/ui/safety-badge";
import { useApp } from "@/components/providers/app-providers";
import { getCategoryLabel } from "@/data/place-categories";
import { formatRelativeDate } from "@/lib/utils";
import type { PlaceMainCategory } from "@prisma/client";

interface PlaceSummary {
  id: string;
  slug: string;
  name: string;
  district: string;
  division: string;
  mainCategory: PlaceMainCategory;
  subCategory: string;
  averageRating: number;
  reviewCount: number;
  safetyLabel: "GREEN" | "YELLOW" | "RED" | "GREY";
  approxBudgetBdt: number | null;
}

interface AlertSummary {
  id: string;
  district: string;
  title: string;
  summary: string;
  severity: "GREEN" | "YELLOW" | "RED" | "GREY";
  createdAt: string;
}

export default function HomeDashboardPage() {
  const { auth, locale } = useApp();
  const [places, setPlaces] = useState<PlaceSummary[]>([]);
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/places?sort=recommended&limit=6").then((r) => r.json()),
      fetch("/api/safety").then((r) => r.json())
    ])
      .then(([placeData, safetyData]) => {
        setPlaces(placeData.places || []);
        setAlerts(safetyData.alerts || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {auth.authenticated && auth.profile
              ? `Welcome back, ${auth.profile.username}`
              : "Bangladesh Community Hub"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Explore community-verified places, check recent safety notes, and share local tips.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/discover">
            <Button variant="outline">
              <Compass className="h-4 w-4" />
              Open Map
            </Button>
          </Link>
          <Link href="/places/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add a Place
            </Button>
          </Link>
        </div>
      </div>

      {/* Member BRS Summary or Sign-In Callout */}
      {auth.authenticated && auth.profile ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">BRS Reputation</p>
                <p className="text-2xl font-bold text-cyan-400 mt-0.5">
                  {auth.profile.reputationPoints} pts
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {auth.profile.level.replace(/_/g, " ")}
                </p>
              </div>
              <Award className="h-8 w-8 text-cyan-400/80" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Trust Score</p>
                <p className="text-2xl font-bold text-emerald-400 mt-0.5">
                  {auth.profile.trustScore.toFixed(1)} / 100
                </p>
                <p className="text-xs text-muted-foreground mt-1">Reliability index</p>
              </div>
              <ShieldCheck className="h-8 w-8 text-emerald-400/80" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Home Region</p>
                <p className="text-lg font-bold mt-0.5">
                  {auth.profile.homeDistrict || "Bangladesh"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {auth.profile.homeDivision || "All divisions"}
                </p>
              </div>
              <MapPin className="h-8 w-8 text-blue-400/80" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Account Status</p>
                <p className="text-lg font-bold mt-0.5">
                  {auth.emailVerified ? "Verified ID" : "Unverified"}
                </p>
                <Link href="/profile" className="text-xs text-primary hover:underline mt-1 inline-block">
                  View Reputation Dashboard →
                </Link>
              </div>
              <TrendingUp className="h-8 w-8 text-amber-400/80" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="border-cyan-500/30 bg-cyan-500/5">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-semibold">Browse freely, or claim your pseudonymous handle</h2>
              <p className="text-sm text-muted-foreground">
                Create a handle to submit places (+30 pts), confirm visits (+10 pts), and contribute
                to Safe Bangladesh.
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link href="/login">
                <Button variant="outline" size="sm">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Create Anonymous ID</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Discovery Modes */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/pulse" className="group">
          <Card className="h-full transition-colors group-hover:border-cyan-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-cyan-400">Bangladesh Pulse</p>
              <p className="text-xs text-muted-foreground">Vote anonymously and compare with the stated member sample.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/personality" className="group">
          <Card className="h-full transition-colors group-hover:border-violet-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-violet-400">Who Are You, Anonymously?</p>
              <p className="text-xs text-muted-foreground">Take a fun personality test and create a shareable result card.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/challenge" className="group">
          <Card className="h-full transition-colors group-hover:border-emerald-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-emerald-400">64 District Challenge</p>
              <p className="text-xs text-muted-foreground">Test your geography knowledge across Bangladesh.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/discover?hiddenGems=1" className="group">
          <Card className="h-full transition-colors group-hover:border-amber-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-amber-400">Hidden Gems</p>
              <p className="text-xs text-muted-foreground">Lesser-known local spots recommended by members.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/discover?maxBudget=300" className="group">
          <Card className="h-full transition-colors group-hover:border-cyan-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-cyan-400">Budget Explorer (≤ ৳300)</p>
              <p className="text-xs text-muted-foreground">Affordable food, tea stalls, and campus hangouts.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/safe-bangladesh" className="group">
          <Card className="h-full transition-colors group-hover:border-emerald-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-emerald-400">Safe Bangladesh</p>
              <p className="text-xs text-muted-foreground">Time-of-day safety notes and personal filters.</p>
            </CardContent>
          </Card>
        </Link>
        <Link href="/feed" className="group">
          <Card className="h-full transition-colors group-hover:border-blue-500/40">
            <CardContent className="p-4 space-y-1">
              <p className="text-sm font-semibold text-blue-400">Community & Confessions</p>
              <p className="text-xs text-muted-foreground">Join anonymous threads, Whisper posts, and polls.</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Grid: Recommended Places + Moderated Local Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Recommended Across Bangladesh</h2>
            <Link href="/discover" className="text-sm text-primary hover:underline">
              View all on map →
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-36 rounded-xl border border-border bg-muted/30 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {places.map((place) => (
                <Link key={place.id} href={`/places/${place.slug}`}>
                  <Card className="h-full hover:border-primary/40 transition-colors">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold leading-snug">{place.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {place.district}, {place.division} ·{" "}
                            {getCategoryLabel(place.mainCategory, locale)}
                          </p>
                        </div>
                        <Badge variant="cyan">★ {place.averageRating.toFixed(1)}</Badge>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <SafetyBadge label={place.safetyLabel} compact />
                        <span className="text-xs text-muted-foreground">
                          {place.reviewCount} reviews
                          {place.approxBudgetBdt ? ` · ~৳${place.approxBudgetBdt}` : ""}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Moderated Local Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active alerts right now.</p>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-400">{alert.district}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeDate(alert.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{alert.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{alert.summary}</p>
                  </div>
                ))
              )}
              <Link href="/safe-bangladesh/report">
                <Button variant="outline" size="sm" className="w-full mt-2">
                  Submit a Safety Concern
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <MessageSquare className="h-4 w-4 text-cyan-400" />
                Voice of Bangladesh
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Join constructive discussions on university campuses, public transport, tech careers,
                and consumer rights.
              </p>
              <Link href="/voice">
                <Button variant="secondary" size="sm" className="w-full">
                  Join Discussions
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
