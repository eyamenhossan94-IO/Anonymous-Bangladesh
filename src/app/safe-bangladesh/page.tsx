"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ShieldCheck, AlertTriangle, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SafetyBadge } from "@/components/ui/safety-badge";
import { BANGLADESH_DIVISIONS } from "@/data/bangladesh-geo";
import { useApp } from "@/components/providers/app-providers";

const BangladeshMap = dynamic(() => import("@/components/map/bangladesh-map"), { ssr: false });

export default function SafeBangladeshPage() {
  const { t } = useApp();
  const [places, setPlaces] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [division, setDivision] = useState("");
  const [label, setLabel] = useState("");
  const [feature, setFeature] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("");
  const [sort, setSort] = useState("safety_first");
  const [loading, setLoading] = useState(true);

  const loadSafetyData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (division) params.set("division", division);
    if (label) params.set("label", label);
    if (feature) params.set("feature", feature);
    if (timeOfDay) params.set("timeOfDay", timeOfDay);
    params.set("sort", sort);

    try {
      const res = await fetch(`/api/safety?${params.toString()}`);
      const data = await res.json();
      setPlaces(data.places || []);
      setAlerts(data.alerts || []);
    } finally {
      setLoading(false);
    }
  }, [division, label, feature, timeOfDay, sort]);

  useEffect(() => {
    loadSafetyData();
  }, [loadSafetyData]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            {t.safety.title}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl mt-1">
            {t.safety.subtitle}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">{t.safety.disclaimer}</p>
        </div>

        <Link href="/safe-bangladesh/report">
          <Button variant="outline">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Private Safety Report
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            value={division}
            onChange={(e) => setDivision(e.target.value)}
          >
            <option value="">All Divisions</option>
            {BANGLADESH_DIVISIONS.map((d) => (
              <option key={d.name} value={d.name}>{d.name}</option>
            ))}
          </select>

          <select
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          >
            <option value="">All Feedback Labels</option>
            <option value="GREEN">Green — Positive Feedback</option>
            <option value="YELLOW">Yellow — Mixed Experiences</option>
            <option value="RED">Red — Reported Concerns</option>
            <option value="GREY">Grey — Insufficient Info</option>
          </select>

          <select
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
          >
            <option value="">Personal Safety Filters</option>
            <option value="familyFriendly">Family-friendly experiences</option>
            <option value="soloFriendly">Solo visitor experiences</option>
            <option value="wellLit">Well-lit surroundings</option>
            <option value="securityPersonnel">Security personnel available</option>
            <option value="wheelchairAccessible">Wheelchair accessibility</option>
            <option value="populatedArea">Populated areas</option>
          </select>

          <select
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(e.target.value)}
          >
            <option value="">Any Time of Day</option>
            <option value="MORNING">Morning Feedback</option>
            <option value="AFTERNOON">Afternoon Feedback</option>
            <option value="EVENING">Evening Feedback</option>
            <option value="NIGHTTIME">Nighttime Feedback</option>
          </select>

          <select
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="safety_first">Sort: Safety First</option>
            <option value="popular">Sort: Popular</option>
            <option value="trending">Sort: Trending</option>
            <option value="all">Sort: All Places</option>
          </select>
        </CardContent>
      </Card>

      {/* Safety Map Mode */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <BangladeshMap places={places} mode="safety" heightClass="h-[460px]" />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-sm">
                <Info className="h-4 w-4 text-cyan-400" />
                How Labels Work
              </div>
              <p className="text-muted-foreground">
                Places without enough reports are never hidden—they remain visible with a Grey label
                so you know where data is thin.
              </p>
              <div className="space-y-1.5 pt-1">
                <SafetyBadge label="GREEN" />
                <SafetyBadge label="YELLOW" />
                <SafetyBadge label="RED" />
                <SafetyBadge label="GREY" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-2.5">
              <p className="text-sm font-semibold">Recent Regional Alerts ({alerts.length})</p>
              {alerts.map((a) => (
                <div key={a.id} className="rounded-lg border border-border bg-muted/40 p-2.5 text-xs space-y-1">
                  <div className="font-semibold text-amber-400">{a.district} · {a.title}</div>
                  <p className="text-muted-foreground">{a.summary}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Places Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading safety summaries...</p>
        ) : (
          places.map((p) => (
            <Link key={p.id} href={`/places/${p.slug}`}>
              <Card className="h-full hover:border-emerald-500/40 transition-colors">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-xs text-muted-foreground">{p.district}, {p.division}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {p.safetySummary?.totalReviews || 0} reports
                    </span>
                  </div>
                  <SafetyBadge label={p.safetyLabel} />
                  <p className="text-xs text-muted-foreground">
                    Confidence: {p.safetySummary?.confidence || "INSUFFICIENT"}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
