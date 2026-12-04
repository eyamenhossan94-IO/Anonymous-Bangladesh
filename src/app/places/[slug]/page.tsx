"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  MapPin,
  Bookmark,
  CheckCircle2,
  ThumbsUp,
  ShieldCheck,
  ExternalLink,
  Flag,
  Clock,
  Star
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import { SafetyBadge } from "@/components/ui/safety-badge";
import { AvatarChip } from "@/components/ui/avatar-chip";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";
import { getCategoryLabel } from "@/data/place-categories";
import type { PlaceMainCategory, SafetyLabel, TimeOfDay } from "@prisma/client";

interface ReviewItem {
  id: string;
  overallRating: number;
  foodQualityRating: number | null;
  serviceRating: number | null;
  environmentRating: number | null;
  cleanlinessRating: number | null;
  valueRating: number | null;
  title: string | null;
  body: string;
  visitConfirmed: boolean;
  helpfulCount: number;
  rankingScore: number;
  rankingReason: string | null;
  businessResponse: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    avatarId: string;
    level: string;
    trustScore: number;
    isVerifiedMember: boolean;
  };
}

interface SafetySummaryDTO {
  overallLabel: SafetyLabel;
  confidence: string;
  totalReviews: number;
  positiveCount: number;
  mixedCount: number;
  concernCount: number;
  byTimeOfDay: Record<
    TimeOfDay,
    {
      timeOfDay: TimeOfDay;
      label: SafetyLabel;
      reviewCount: number;
      averages: {
        securityPresence: number | null;
        lightingCondition: number | null;
        crowdCondition: number | null;
        transportAvailability: number | null;
      };
    }
  >;
  reportedFeatures: Record<string, number>;
}

export default function PlaceDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { auth, locale } = useApp();

  const [place, setPlace] = useState<any>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [safetySummary, setSafetySummary] = useState<SafetySummaryDTO | null>(null);
  const [viewerState, setViewerState] = useState({
    isSaved: false,
    hasConfirmedVisit: false,
    votedReviewIds: [] as string[]
  });
  const [sort, setSort] = useState("recommended");
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [activeTab, setActiveTab] = useState<"reviews" | "safety">("reviews");

  // Review form state
  const [overallRating, setOverallRating] = useState(5);
  const [serviceRating, setServiceRating] = useState(4);
  const [environmentRating, setEnvironmentRating] = useState(4);
  const [valueRating, setValueRating] = useState(4);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [confirmVisitChecked, setConfirmVisitChecked] = useState(true);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Safety review form state
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("EVENING");
  const [sentiment, setSentiment] = useState<"GREEN" | "YELLOW" | "RED">("GREEN");
  const [securityPresence, setSecurityPresence] = useState(4);
  const [lightingCondition, setLightingCondition] = useState(4);
  const [crowdCondition, setCrowdCondition] = useState(4);
  const [transportAvailability, setTransportAvailability] = useState(4);
  const [safetyFlags, setSafetyFlags] = useState({
    familyFriendly: true,
    soloFriendly: false,
    wellLit: true,
    securityPersonnel: false,
    wheelchairAccessible: false,
    populatedArea: true
  });
  const [safetyNotes, setSafetyNotes] = useState("");
  const [safetySubmitting, setSafetySubmitting] = useState(false);

  const loadPlace = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/places/${slug}?sort=${sort}`);
      if (!res.ok) return;
      const data = await res.json();
      setPlace(data.place);
      setReviews(data.reviews || []);
      setSafetySummary(data.safetySummary || null);
      setViewerState(
        data.viewerState || { isSaved: false, hasConfirmedVisit: false, votedReviewIds: [] }
      );
    } finally {
      setLoading(false);
    }
  }, [slug, sort]);

  useEffect(() => {
    loadPlace();
  }, [loadPlace]);

  async function toggleSave() {
    if (!place) return;
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_save_place", placeId: place.id })
    });
    if (res.ok) {
      const data = await res.json();
      setViewerState((s) => ({ ...s, isSaved: data.saved }));
    } else {
      setStatusMsg("Please sign in to save places.");
    }
  }

  async function handleConfirmVisit() {
    if (!place) return;
    const res = await fetch("/api/visit-confirmations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId: place.id })
    });
    const data = await res.json();
    if (res.ok) {
      setStatusMsg("Visit confirmed! +10 BRS points awarded.");
      await auth.refreshSession();
      await loadPlace();
    } else {
      setStatusMsg(data.error || "Could not confirm visit.");
    }
  }

  async function handleHelpfulVote(reviewId: string) {
    const res = await fetch("/api/place-reviews/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId })
    });
    const data = await res.json();
    if (res.ok) {
      setStatusMsg("Helpful vote recorded.");
      await loadPlace();
    } else {
      setStatusMsg(data.error || "Unable to vote.");
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!place) return;
    setReviewSubmitting(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/place-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: place.id,
          overallRating,
          serviceRating,
          environmentRating,
          valueRating,
          title: reviewTitle || undefined,
          body: reviewBody,
          confirmVisit: confirmVisitChecked
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not post review.");
        return;
      }
      setReviewTitle("");
      setReviewBody("");
      setStatusMsg("Review published! BRS points updated.");
      await auth.refreshSession();
      await loadPlace();
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function handleSafetySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!place) return;
    setSafetySubmitting(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/safety", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeId: place.id,
          timeOfDay,
          overallSentiment: sentiment,
          securityPresence,
          lightingCondition,
          crowdCondition,
          transportAvailability,
          ...safetyFlags,
          notes: safetyNotes
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || "Could not submit safety report.");
        return;
      }
      setSafetyNotes("");
      setStatusMsg("Safe Bangladesh report added! +15 BRS points awarded.");
      await auth.refreshSession();
      await loadPlace();
    } finally {
      setSafetySubmitting(false);
    }
  }

  async function handleFlagPlace() {
    if (!place) return;
    const reason = window.prompt("Why are you reporting this place listing?");
    if (!reason) return;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "PLACE", targetId: place.id, reason })
    });
    if (res.ok) setStatusMsg("Report submitted to moderators.");
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 space-y-4">
        <div className="h-36 rounded-xl bg-muted/40 animate-pulse" />
        <div className="h-64 rounded-xl bg-muted/40 animate-pulse" />
      </div>
    );
  }

  if (!place) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-bold">Place not found</h1>
        <Link href="/discover">
          <Button>Back to Discover Bangladesh</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {/* Place Header */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">
                  {getCategoryLabel(place.mainCategory as PlaceMainCategory, locale)}
                </Badge>
                <Badge variant="outline">{place.subCategory}</Badge>
                {place.isHiddenGem && <Badge variant="yellow">Hidden Gem</Badge>}
                {place.isSponsored && <Badge variant="cyan">Sponsored Listing</Badge>}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {place.name} {place.nameBn ? <span className="text-muted-foreground font-normal text-xl">({place.nameBn})</span> : null}
              </h1>

              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-cyan-400" />
                {place.address} · {place.district}, {place.division}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-2 text-center">
                <div className="text-xl font-bold text-cyan-400">
                  ★ {place.averageRating.toFixed(1)}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {place.reviewCount} reviews · {place.visitCount} visits
                </div>
              </div>

              <Button variant={viewerState.isSaved ? "default" : "outline"} size="sm" onClick={toggleSave}>
                <Bookmark className="h-4 w-4" />
                {viewerState.isSaved ? "Saved" : "Save"}
              </Button>

              {!viewerState.hasConfirmedVisit ? (
                <Button variant="outline" size="sm" onClick={handleConfirmVisit}>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Confirm Visit
                </Button>
              ) : (
                <Badge variant="green">Visit Confirmed</Badge>
              )}

              <a
                href={`https://www.openstreetmap.org/directions?to=${place.latitude},${place.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4" />
                  Directions
                </Button>
              </a>

              <Button variant="ghost" size="icon" onClick={handleFlagPlace} title="Report listing">
                <Flag className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-foreground/90">{place.description}</p>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border text-xs text-muted-foreground">
            {safetySummary && <SafetyBadge label={safetySummary.overallLabel} />}
            {place.approxBudgetBdt ? <span>Typical spend: ~৳{place.approxBudgetBdt}</span> : null}
            {place.bestVisitingTime ? <span>Best time: {place.bestVisitingTime}</span> : null}
            {place.helpfulTips ? <span>Tip: {place.helpfulTips}</span> : null}
          </div>
        </CardContent>
      </Card>

      {statusMsg && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-300">
          {statusMsg}
        </div>
      )}

      {/* Tabs: Quality Reviews vs Safe Bangladesh */}
      <div className="flex gap-2 border-b border-border pb-2">
        <Button
          variant={activeTab === "reviews" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("reviews")}
        >
          <Star className="h-4 w-4" />
          Community Reviews ({reviews.length})
        </Button>
        <Button
          variant={activeTab === "safety" ? "default" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("safety")}
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Safe Bangladesh ({safetySummary?.totalReviews || 0})
        </Button>
      </div>

      {activeTab === "reviews" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Ranked by Community Trust</h2>
              <select
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="recommended">Recommended (Trust Ranking)</option>
                <option value="helpful">Most Helpful</option>
                <option value="newest">Newest</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>

            {reviews.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-muted-foreground">
                  No reviews yet. Be the first to share an honest review.
                </CardContent>
              </Card>
            ) : (
              reviews.map((rev) => {
                const alreadyVoted = viewerState.votedReviewIds.includes(rev.id);
                return (
                  <Card key={rev.id}>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <AvatarChip
                          username={rev.author.username}
                          avatarId={rev.author.avatarId}
                          level={rev.author.level}
                        />
                        <div className="text-right">
                          <Badge variant="cyan">★ {rev.overallRating}.0</Badge>
                          <p className="text-[11px] text-muted-foreground mt-1">
                            {formatRelativeDate(rev.createdAt)}
                          </p>
                        </div>
                      </div>

                      {rev.title && <h3 className="font-semibold text-sm">{rev.title}</h3>}
                      <p className="text-sm text-foreground/90 leading-relaxed">{rev.body}</p>

                      {rev.rankingReason && (
                        <p className="rounded-md bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                          {rev.rankingReason}
                        </p>
                      )}

                      {rev.businessResponse && (
                        <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs">
                          <p className="font-semibold text-cyan-400">Business Representative Note</p>
                          <p className="mt-1 text-muted-foreground">{rev.businessResponse}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-border/60">
                        <div className="flex items-center gap-2">
                          {rev.visitConfirmed && (
                            <Badge variant="green">
                              <CheckCircle2 className="h-3 w-3" />
                              Confirmed Visit
                            </Badge>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant={alreadyVoted ? "secondary" : "outline"}
                          disabled={alreadyVoted}
                          onClick={() => handleHelpfulVote(rev.id)}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          Helpful ({rev.helpfulCount})
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          <div className="lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Write an Anonymous Review</CardTitle>
              </CardHeader>
              <CardContent>
                {auth.authenticated ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span>Overall (1-5)</span>
                        <Input type="number" min={1} max={5} value={overallRating} onChange={(e) => setOverallRating(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Service (1-5)</span>
                        <Input type="number" min={1} max={5} value={serviceRating} onChange={(e) => setServiceRating(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Environment (1-5)</span>
                        <Input type="number" min={1} max={5} value={environmentRating} onChange={(e) => setEnvironmentRating(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Value (1-5)</span>
                        <Input type="number" min={1} max={5} value={valueRating} onChange={(e) => setValueRating(Number(e.target.value))} />
                      </label>
                    </div>

                    <Input
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Short summary title (optional)"
                    />
                    <Textarea
                      required
                      minLength={15}
                      value={reviewBody}
                      onChange={(e) => setReviewBody(e.target.value)}
                      placeholder="Share practical details—crowd levels, food quality, pricing, or access..."
                    />
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmVisitChecked}
                        onChange={(e) => setConfirmVisitChecked(e.target.checked)}
                      />
                      Confirm I actually visited this place (+10 BRS)
                    </label>
                    <Button type="submit" className="w-full" disabled={reviewSubmitting}>
                      {reviewSubmitting ? "Publishing..." : "Publish Review (+10 BRS)"}
                    </Button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    <Link href="/login" className="text-primary underline">Sign in</Link> to publish a review.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Time-of-Day Safety Breakdown</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Conditions reflect submitted visitor reports only. Slots without submissions stay
                  marked as insufficient information.
                </p>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {(["MORNING", "AFTERNOON", "EVENING", "NIGHTTIME"] as TimeOfDay[]).map((slot) => {
                  const data = safetySummary?.byTimeOfDay[slot];
                  return (
                    <div key={slot} className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold">
                          <Clock className="h-3.5 w-3.5 text-cyan-400" />
                          {slot}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {data?.reviewCount || 0} reports
                        </span>
                      </div>
                      <SafetyBadge label={data?.label || "GREY"} compact />
                      {data && data.reviewCount > 0 && (
                        <div className="grid grid-cols-2 gap-1 text-[11px] text-muted-foreground pt-1">
                          <span>Lighting: {data.averages.lightingCondition}/5</span>
                          <span>Security: {data.averages.securityPresence}/5</span>
                          <span>Crowd: {data.averages.crowdCondition}/5</span>
                          <span>Transport: {data.averages.transportAvailability}/5</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Submit Safe Bangladesh Feedback</CardTitle>
              </CardHeader>
              <CardContent>
                {auth.authenticated ? (
                  <form onSubmit={handleSafetySubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span>Time of Visit</span>
                        <select
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                          value={timeOfDay}
                          onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                        >
                          <option value="MORNING">Morning</option>
                          <option value="AFTERNOON">Afternoon</option>
                          <option value="EVENING">Evening</option>
                          <option value="NIGHTTIME">Nighttime</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span>Overall Experience</span>
                        <select
                          className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs"
                          value={sentiment}
                          onChange={(e) => setSentiment(e.target.value as "GREEN" | "YELLOW" | "RED")}
                        >
                          <option value="GREEN">Positive (Green)</option>
                          <option value="YELLOW">Mixed (Yellow)</option>
                          <option value="RED">Concerns (Red)</option>
                        </select>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label className="space-y-1">
                        <span>Security (1-5)</span>
                        <Input type="number" min={1} max={5} value={securityPresence} onChange={(e) => setSecurityPresence(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Lighting (1-5)</span>
                        <Input type="number" min={1} max={5} value={lightingCondition} onChange={(e) => setLightingCondition(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Crowd (1-5)</span>
                        <Input type="number" min={1} max={5} value={crowdCondition} onChange={(e) => setCrowdCondition(Number(e.target.value))} />
                      </label>
                      <label className="space-y-1">
                        <span>Transport (1-5)</span>
                        <Input type="number" min={1} max={5} value={transportAvailability} onChange={(e) => setTransportAvailability(Number(e.target.value))} />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      {[
                        ["familyFriendly", "Family-friendly"],
                        ["soloFriendly", "Solo-friendly"],
                        ["wellLit", "Well-lit area"],
                        ["securityPersonnel", "Security personnel"],
                        ["wheelchairAccessible", "Wheelchair access"],
                        ["populatedArea", "Populated area"]
                      ].map(([key, label]) => (
                        <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={safetyFlags[key as keyof typeof safetyFlags]}
                            onChange={(e) =>
                              setSafetyFlags((f) => ({ ...f, [key]: e.target.checked }))
                            }
                          />
                          {label}
                        </label>
                      ))}
                    </div>

                    <Textarea
                      required
                      minLength={10}
                      value={safetyNotes}
                      onChange={(e) => setSafetyNotes(e.target.value)}
                      placeholder="Describe lighting, transport options, or anything future visitors should keep in mind..."
                    />
                    <Button type="submit" className="w-full" disabled={safetySubmitting}>
                      {safetySubmitting ? "Submitting..." : "Submit Safety Report (+15 BRS)"}
                    </Button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    <Link href="/login" className="text-primary underline">Sign in</Link> to contribute safety feedback.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
