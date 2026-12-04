"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ALL_DISTRICTS } from "@/data/bangladesh-geo";
import { useApp } from "@/components/providers/app-providers";
import type { SafetyConcernCategory, TimeOfDay } from "@prisma/client";

export default function SafetyReportPage() {
  const { auth } = useApp();
  const [district, setDistrict] = useState("Dhaka");
  const [locationDesc, setLocationDesc] = useState("");
  const [category, setCategory] = useState<SafetyConcernCategory>("POOR_LIGHTING");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("EVENING");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/safety-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ district, locationDesc, category, timeOfDay, description })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit report.");
        return;
      }
      setSubmittedId(data.reportId);
    } finally {
      setSubmitting(false);
    }
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in to submit a safety concern</h1>
            <p className="text-sm text-muted-foreground">
              Reports go privately to Safety Moderators before any anonymized notice is published.
            </p>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-400" />
            Private Safety Concern Report
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Your report is never auto-published verbatim. Authorized safety moderators review details
            and protect your identity before issuing community advisories.
          </p>
        </CardHeader>
        <CardContent>
          {submittedId ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
              <p className="font-semibold">Report received ({submittedId})</p>
              <p className="text-sm text-muted-foreground">
                Thank you for helping keep visitors informed.
              </p>
              <Link href="/safe-bangladesh"><Button>Back to Safe Bangladesh</Button></Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">District *</label>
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
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Time of Day</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                  >
                    <option value="MORNING">Morning</option>
                    <option value="AFTERNOON">Afternoon</option>
                    <option value="EVENING">Evening</option>
                    <option value="NIGHTTIME">Nighttime</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Concern Category *</label>
                <select
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SafetyConcernCategory)}
                >
                  <option value="POOR_LIGHTING">Poor lighting</option>
                  <option value="HARASSMENT">Harassment</option>
                  <option value="THEFT_CONCERNS">Theft concerns</option>
                  <option value="UNSAFE_ENTRANCES">Unsafe entrances / exits</option>
                  <option value="TRANSPORT_DIFFICULTIES">Transport difficulties</option>
                  <option value="UNMAINTAINED_FACILITIES">Unmaintained facilities</option>
                  <option value="SUSPICIOUS_CONDITIONS">Suspicious conditions</option>
                  <option value="OTHER">Other visitor safety concern</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Location / Landmark *</label>
                <Input
                  required
                  value={locationDesc}
                  onChange={(e) => setLocationDesc(e.target.value)}
                  placeholder="e.g. West footbridge near Dhanmondi 27"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">What happened? *</label>
                <Textarea
                  required
                  minLength={15}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you observed without including private personal details of individuals."
                />
              </div>

              {error && <p className="text-sm text-rose-400">{error}</p>}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Privately"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
