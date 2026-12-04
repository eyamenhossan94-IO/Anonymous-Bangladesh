"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Check, X, AlertTriangle, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { BANGLADESH_DIVISIONS, ALL_DISTRICTS } from "@/data/bangladesh-geo";
import { formatRelativeDate } from "@/lib/utils";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  // Publish moderated alert state
  const [alertDivision, setAlertDivision] = useState("Dhaka");
  const [alertDistrict, setAlertDistrict] = useState("Dhaka");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertSummary, setAlertSummary] = useState("");
  const [alertSeverity, setAlertSeverity] = useState<"YELLOW" | "RED">("YELLOW");

  async function loadDashboard() {
    setLoading(true);
    const res = await fetch("/api/admin");
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Staff authorization required.");
      setLoading(false);
      return;
    }
    setData(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function takeAction(
    kind: "place_submission" | "content_report" | "safety_report" | "sensitive_report",
    targetId: string,
    decision: string,
    defaultReason: string
  ) {
    const reason = window.prompt("Enter moderation note / reason:", defaultReason);
    if (!reason) return;
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, targetId, decision, reason })
    });
    const json = await res.json();
    if (res.ok) {
      setStatusMsg(`Action completed (${json.status || "OK"}).`);
      await loadDashboard();
    } else {
      setStatusMsg(json.error || "Action failed.");
    }
  }

  async function publishAlert(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "safety_alert",
        division: alertDivision,
        district: alertDistrict,
        title: alertTitle,
        summary: alertSummary,
        severity: alertSeverity
      })
    });
    if (res.ok) {
      setAlertTitle("");
      setAlertSummary("");
      setStatusMsg("Moderated local alert published.");
    }
  }

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">Loading moderation console...</div>;

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-2">
            <ShieldAlert className="h-8 w-8 text-rose-400 mx-auto" />
            <h1 className="text-lg font-bold">Restricted Administration Console</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            Administration & Moderation Console
          </h1>
          <p className="text-xs text-muted-foreground">
            Signed in with role: <strong className="text-foreground">{data.role}</strong> · Private
            account emails and passwords remain hidden from moderation queues.
          </p>
        </div>
        <Badge variant="outline">RBAC Enforced</Badge>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm text-cyan-300">
          {statusMsg}
        </div>
      )}

      {/* Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Anonymous Members</p><p className="text-2xl font-bold mt-1">{data.stats.memberCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Approved Places</p><p className="text-2xl font-bold mt-1">{data.stats.placeCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Place Reviews</p><p className="text-2xl font-bold mt-1">{data.stats.reviewCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Community Posts</p><p className="text-2xl font-bold mt-1">{data.stats.postCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Pulse Polls</p><p className="text-2xl font-bold mt-1">{data.stats.pollCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Quiz Attempts</p><p className="text-2xl font-bold mt-1">{data.stats.quizAttemptCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">District Attempts</p><p className="text-2xl font-bold mt-1">{data.stats.challengeAttemptCount}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Share Events</p><p className="text-2xl font-bold mt-1">{data.stats.shareEventCount}</p></CardContent></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending Place Submissions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Place Submissions ({data.pendingPlaces.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.pendingPlaces.length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending place submissions.</p>
            ) : (
              data.pendingPlaces.map((p: any) => (
                <div key={p.id} className="rounded-lg border border-border p-3 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold text-sm">
                    <span>{p.name}</span>
                    <span>{p.district}</span>
                  </div>
                  <p className="text-muted-foreground">
                    By @{p.submitter.username} · {p.subCategory} · ({p.latitude}, {p.longitude})
                  </p>
                  <p>{p.description}</p>
                  <div className="flex gap-2 pt-1">
                    <Button size="sm" onClick={() => takeAction("place_submission", p.id, "APPROVE", "Verified coordinates and listing details")}>
                      <Check className="h-3.5 w-3.5" /> Approve (+30 BRS)
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => takeAction("place_submission", p.id, "REJECT", "Insufficient or duplicate location info")}>
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Content Reports */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Open Content Reports ({data.openReports.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.openReports.length === 0 ? (
              <p className="text-xs text-muted-foreground">No open reports in queue.</p>
            ) : (
              data.openReports.map((r: any) => (
                <div key={r.id} className="rounded-lg border border-border p-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <Badge variant="yellow">{r.targetType}</Badge>
                    <span className="text-muted-foreground">@{r.reporter.username}</span>
                  </div>
                  <p className="font-semibold">{r.reason}</p>
                  {r.details && <p className="text-muted-foreground">{r.details}</p>}
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive" onClick={() => takeAction("content_report", r.id, "REMOVE", "Removed for guideline violation")}>
                      Remove Content
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => takeAction("content_report", r.id, "DISMISS", "No policy violation found")}>
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Safety Reports Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Private Safety Reports ({data.pendingSafetyReports.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.pendingSafetyReports.length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending safety concern reports.</p>
            ) : (
              data.pendingSafetyReports.map((sr: any) => (
                <div key={sr.id} className="rounded-lg border border-border p-3 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{sr.district} · {sr.category}</span>
                    <span>{sr.timeOfDay || "Any time"}</span>
                  </div>
                  <p className="text-muted-foreground">{sr.locationDesc}</p>
                  <p>{sr.description}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => takeAction("safety_report", sr.id, "APPROVE", "Reviewed and logged for safety advisory")}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => takeAction("safety_report", sr.id, "REJECT", "Unable to corroborate")}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Publish Local Alert */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Issue Moderated Local Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={publishAlert} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <select className="h-9 rounded-lg border border-input bg-background px-2 text-xs" value={alertDivision} onChange={(e) => setAlertDivision(e.target.value)}>
                  {BANGLADESH_DIVISIONS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </select>
                <select className="h-9 rounded-lg border border-input bg-background px-2 text-xs" value={alertDistrict} onChange={(e) => setAlertDistrict(e.target.value)}>
                  {ALL_DISTRICTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </select>
                <select className="h-9 rounded-lg border border-input bg-background px-2 text-xs" value={alertSeverity} onChange={(e) => setAlertSeverity(e.target.value as "YELLOW" | "RED")}>
                  <option value="YELLOW">Yellow Advisory</option>
                  <option value="RED">Red Concern</option>
                </select>
              </div>
              <Input required value={alertTitle} onChange={(e) => setAlertTitle(e.target.value)} placeholder="Alert headline" />
              <Input required value={alertSummary} onChange={(e) => setAlertSummary(e.target.value)} placeholder="Concise summary for visitors" />
              <Button type="submit" size="sm">Publish Alert</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Sensitive Reports (Only visible to SENSITIVE_REPORT_HANDLER / SUPER_ADMIN) */}
      {data.sensitiveReports?.length > 0 && (
        <Card className="border-amber-500/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-amber-400">
              <Lock className="h-4 w-4" />
              Sensitive Report Handler Queue (Access Logged)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.sensitiveReports.map((sr: any) => (
              <div key={sr.id} className="rounded-lg border border-border p-3 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="font-mono font-semibold text-cyan-400">{sr.referenceCode}</span>
                  <Badge variant="outline">{sr.status}</Badge>
                </div>
                <p className="font-semibold text-sm">{sr.subject} ({sr.category})</p>
                <p className="text-muted-foreground">{sr.description}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => takeAction("sensitive_report", sr.id, "UNDER_INVESTIGATION", "Assigned to handler review")}>
                    Mark Investigating
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => takeAction("sensitive_report", sr.id, "CLOSED", "Review completed")}>
                    Close Case
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent Moderation Audit Log */}
      <Card>
        <CardHeader><CardTitle className="text-base">Moderation Audit Log</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {data.recentActions.map((act: any) => (
            <div key={act.id} className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
              <div>
                <span className="font-semibold">{act.actionType}</span> · {act.targetType} ({act.targetId})
                <p className="text-muted-foreground">{act.reason}</p>
              </div>
              <span className="text-muted-foreground">{formatRelativeDate(act.createdAt)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
