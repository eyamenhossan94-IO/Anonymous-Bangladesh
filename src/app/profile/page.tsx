"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  Download,
  Trash2,
  Save
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AVATAR_PRESETS } from "@/lib/auth/avatars";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";

export default function MyProfilePage() {
  const { auth } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [username, setUsername] = useState("");
  const [avatarId, setAvatarId] = useState("avatar-compass");
  const [bio, setBio] = useState("");
  const [allowIncomingMessages, setAllowIncomingMessages] = useState(true);
  const [allowAnonymousInbox, setAllowAnonymousInbox] = useState(true);
  const [showSavedPublicly, setShowSavedPublicly] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadProfile() {
    setLoading(true);
    const res = await fetch("/api/profiles/me");
    if (res.ok) {
      const json = await res.json();
      setData(json);
      setUsername(json.profile.username);
      setAvatarId(json.profile.avatarId);
      setBio(json.profile.bio || "");
      setAllowIncomingMessages(json.profile.allowIncomingMessages);
      setAllowAnonymousInbox(json.profile.allowAnonymousInbox);
      setShowSavedPublicly(json.profile.showSavedPublicly);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/profiles/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          avatarId,
          bio,
          allowIncomingMessages,
          allowAnonymousInbox,
          showSavedPublicly
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setStatusMsg(json.error || "Could not update profile.");
        return;
      }
      setStatusMsg("Profile and privacy settings saved.");
      await auth.refreshSession();
      await loadProfile();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm(
      "Request account deletion? Your active session will close and your account will enter deletion review."
    );
    if (!confirmed) return;
    const res = await fetch("/api/profiles/me", { method: "DELETE" });
    if (res.ok) {
      await auth.refreshSession();
      window.location.href = "/";
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-10 text-sm text-muted-foreground">Loading reputation dashboard...</div>;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in to view your profile</h1>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { profile, levelProgress, badges, reputationHistory, stats } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {/* BRS Reputation Banner */}
      <Card className="border-cyan-500/25">
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Bangladesh Reputation System (BRS)
              </p>
              <h1 className="text-2xl font-bold mt-0.5">@{profile.username}</h1>
              <p className="text-sm text-muted-foreground">
                Level: <strong className="text-foreground">{levelProgress.current.label}</strong>{" "}
                ({levelProgress.current.labelBn})
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-center">
                <p className="text-xs text-muted-foreground">Reputation Points</p>
                <p className="text-2xl font-bold text-cyan-400">{profile.reputationPoints}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-center">
                <p className="text-xs text-muted-foreground">Trust Score</p>
                <p className="text-2xl font-bold text-emerald-400">{profile.trustScore.toFixed(1)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress to {levelProgress.next ? levelProgress.next.label : "Max Tier"}</span>
              <span>
                {levelProgress.next
                  ? `${levelProgress.pointsToNext} pts remaining`
                  : "Community Ambassador unlocked"}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                style={{ width: `${levelProgress.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-border/60 text-center text-xs">
            <div className="rounded-lg bg-muted/30 p-2.5">
              <p className="text-lg font-bold">{stats.totalReviews}</p>
              <p className="text-muted-foreground">Reviews</p>
            </div>
            <div className="rounded-lg bg-muted/30 p-2.5">
              <p className="text-lg font-bold">{stats.helpfulVotes}</p>
              <p className="text-muted-foreground">Helpful Votes</p>
            </div>
            <div className="rounded-lg bg-muted/30 p-2.5">
              <p className="text-lg font-bold">{stats.placesSubmitted}</p>
              <p className="text-muted-foreground">Places Added</p>
            </div>
            <div className="rounded-lg bg-muted/30 p-2.5">
              <p className="text-lg font-bold">{stats.confirmedVisits}</p>
              <p className="text-muted-foreground">Confirmed Visits</p>
            </div>
            <div className="rounded-lg bg-muted/30 p-2.5">
              <p className="text-lg font-bold">{stats.safetyContributions}</p>
              <p className="text-muted-foreground">Safety Reports</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {statusMsg && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-300">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Edit Anonymous Identity & Privacy */}
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Edit Public Handle & Privacy</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Anonymous Username (14-day cooldown)</label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Avatar Preset</label>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setAvatarId(p.id)}
                        className={`rounded-lg border p-2 text-center text-lg ${
                          avatarId === p.id ? "border-primary bg-primary/15" : "border-border"
                        }`}
                      >
                        {p.emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Public Biography (never include real name/contact)</label>
                  <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Food hunter and weekend traveler..." />
                </div>

                <div className="space-y-2 pt-2 border-t border-border text-sm">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowIncomingMessages}
                      onChange={(e) => setAllowIncomingMessages(e.target.checked)}
                    />
                    Allow incoming private messages
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowAnonymousInbox}
                      onChange={(e) => setAllowAnonymousInbox(e.target.checked)}
                    />
                    Allow anonymous inbox questions
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSavedPublicly}
                      onChange={(e) => setShowSavedPublicly(e.target.checked)}
                    />
                    Display public saved collections
                  </label>
                </div>

                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data Export & Account Deletion</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <a href="/api/profiles/me?export=1">
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" />
                  Export My Data (JSON)
                </Button>
              </a>
              <Button variant="destructive" size="sm" onClick={handleDeleteAccount}>
                <Trash2 className="h-4 w-4" />
                Request Account Deletion
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Badges & Contribution Ledger */}
        <div className="lg:col-span-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-4 w-4 text-amber-400" />
                Earned Badges ({badges.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {badges.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Write reviews, confirm visits, or submit safety notes to unlock verified badges.
                </p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {badges.map((b: any) => (
                    <div key={b.id} className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{b.name}</span>
                        <Badge variant="cyan">Earned</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{b.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                BRS Contribution Ledger
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-[360px] overflow-y-auto">
              {reputationHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reputation events recorded yet.</p>
              ) : (
                reputationHistory.map((ev: any) => (
                  <div key={ev.id} className="flex items-center justify-between rounded-lg border border-border/60 p-3 text-xs">
                    <div>
                      <p className="font-medium">{ev.reason}</p>
                      <p className="text-muted-foreground mt-0.5">{formatRelativeDate(ev.createdAt)}</p>
                    </div>
                    <Badge variant={ev.pointsDelta >= 0 ? "green" : "red"}>
                      {ev.pointsDelta >= 0 ? `+${ev.pointsDelta}` : ev.pointsDelta} pts
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
