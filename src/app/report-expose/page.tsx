"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Lock, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ALL_DISTRICTS } from "@/data/bangladesh-geo";
import { useApp } from "@/components/providers/app-providers";
import type { SensitiveReportCategory } from "@prisma/client";

export default function ReportExposePage() {
  const { auth } = useApp();
  const [category, setCategory] = useState<SensitiveReportCategory>("ONLINE_SCAM");
  const [subject, setSubject] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);
  const [myReports, setMyReports] = useState<any[]>([]);
  const [error, setError] = useState("");

  async function loadMyReports() {
    const res = await fetch("/api/reports");
    if (res.ok) {
      const data = await res.json();
      setMyReports(data.reports || []);
    }
  }

  useEffect(() => {
    loadMyReports();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "sensitive",
          category,
          subject,
          district,
          description
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not log report.");
        return;
      }
      setReferenceCode(data.referenceCode);
      setSubject("");
      setDescription("");
      await loadMyReports();
    } finally {
      setSubmitting(false);
    }
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in to submit a private report</h1>
            <p className="text-sm text-muted-foreground">
              Reports submitted here are strictly isolated from ordinary moderators and never
              auto-published.
            </p>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
          <Lock className="h-4 w-4" />
          Report & Expose — Responsible Reporting
        </div>
        <h1 className="text-2xl font-bold mt-1">Private Escalation Channel</h1>
        <p className="text-sm text-muted-foreground max-w-2xl mt-1">
          Submit reports of scams, fraud, consumer exploitation, or institutional misconduct privately.
          Allegations are never published automatically, and doxxing is strictly prohibited.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader><CardTitle className="text-base">Submit Private Report</CardTitle></CardHeader>
          <CardContent>
            {referenceCode && (
              <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm space-y-1">
                <div className="flex items-center gap-2 font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Report Logged Privately
                </div>
                <p className="text-xs text-muted-foreground">
                  Save your reference code: <strong className="text-foreground">{referenceCode}</strong>
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Category *</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SensitiveReportCategory)}
                  >
                    <option value="ONLINE_SCAM">Online Scam</option>
                    <option value="FRAUD">Financial Fraud</option>
                    <option value="HARASSMENT">Harassment</option>
                    <option value="CONSUMER_EXPLOITATION">Consumer Exploitation</option>
                    <option value="INSTITUTIONAL_MISCONDUCT">Institutional Misconduct</option>
                    <option value="PUBLIC_SAFETY">Public Safety Concern</option>
                    <option value="CORRUPTION_ALLEGATION">Corruption Allegation</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">District (Optional)</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                  >
                    {ALL_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Subject *</label>
                <Input
                  required
                  minLength={5}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief, factual summary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Detailed Narrative & Facts *</label>
                <Textarea
                  required
                  minLength={25}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide dates, verifiable facts, and context. Do not post private home addresses or personal phone numbers."
                />
              </div>

              {error && <p className="text-sm text-rose-400">{error}</p>}
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Privately to Report Handlers"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader><CardTitle className="text-base">Your Submitted Reports</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {myReports.length === 0 ? (
              <p className="text-xs text-muted-foreground">No private reports filed under this account.</p>
            ) : (
              myReports.map((r) => (
                <div key={r.id} className="rounded-lg border border-border p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-cyan-400">{r.referenceCode}</span>
                    <Badge variant="outline">{r.status}</Badge>
                  </div>
                  <p className="font-medium text-sm">{r.subject}</p>
                  {r.handlerNote && (
                    <p className="text-muted-foreground">Handler Update: {r.handlerNote}</p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
