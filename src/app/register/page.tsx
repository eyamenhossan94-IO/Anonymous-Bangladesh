"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, CheckCircle2, Shield, ArrowRight, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AVATAR_PRESETS, suggestAnonymousUsername } from "@/lib/auth/avatars";
import { BANGLADESH_DIVISIONS, getDistrictsForDivision } from "@/data/bangladesh-geo";
import { useApp } from "@/components/providers/app-providers";

const INTEREST_OPTIONS = [
  "Street Food",
  "Cafes & Study Spots",
  "Safe Travel",
  "Hidden Gems",
  "University Life",
  "Tech & Careers",
  "Photography",
  "Civic Awareness"
];

export default function RegisterPage() {
  const router = useRouter();
  const { auth } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Private Credentials
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Step 2: Public Anonymous Identity
  const [username, setUsername] = useState(() => suggestAnonymousUsername());
  const [avatarId, setAvatarId] = useState(AVATAR_PRESETS[0].id);
  const [homeDivision, setHomeDivision] = useState("Dhaka");
  const [homeDistrict, setHomeDistrict] = useState("Dhaka");

  // Step 3: Interests, Guidelines & Verification
  const [interests, setInterests] = useState<string[]>(["Hidden Gems", "Safe Travel"]);
  const [acceptGuidelines, setAcceptGuidelines] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [devVerifyToken, setDevVerifyToken] = useState<string | null>(null);
  const [verifiedDone, setVerifiedDone] = useState(false);

  const districts = getDistrictsForDivision(homeDivision);

  function toggleInterest(item: string) {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item].slice(0, 8)
    );
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          username,
          avatarId,
          homeDivision,
          homeDistrict,
          interests,
          acceptGuidelines
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }

      await auth.refreshSession();
      if (data.devVerificationToken) {
        setDevVerifyToken(data.devVerificationToken);
      } else {
        router.push("/home");
      }
    } catch {
      setError("Network error while registering.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyNow() {
    if (!devVerifyToken) return;
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: devVerifyToken })
    });
    if (res.ok) {
      setVerifiedDone(true);
      await auth.refreshSession();
    }
  }

  if (devVerifyToken) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              Anonymous Handle Created
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your public handle <strong className="text-foreground">@{username}</strong> is ready.
              Confirm your email address to activate full contributor privileges and claim your +20 BRS
              verification points.
            </p>

            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs space-y-2">
              <p className="font-semibold text-cyan-400">
                Local Development Verification (SMTP not configured)
              </p>
              <p className="text-muted-foreground">
                In production this link is sent by email. For local testing you can complete verification
                directly below:
              </p>
              {!verifiedDone ? (
                <Button size="sm" onClick={handleVerifyNow}>
                  Verify Email & Claim +20 BRS Points
                </Button>
              ) : (
                <p className="text-emerald-400 font-semibold">
                  Email verified! +20 BRS points added to your profile.
                </p>
              )}
            </div>

            <Button className="w-full" onClick={() => router.push("/home")}>
              Enter Anonymous Bangladesh
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Step {step} of 3</span>
            <span>Private Account & Public Handle</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mb-3">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
          <CardTitle className="text-2xl">
            {step === 1 && "Create your private account"}
            {step === 2 && "Choose your anonymous identity"}
            {step === 3 && "Interests & community guidelines"}
          </CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleCreateAccount} className="space-y-5">
            {step === 1 && (
              <>
                <p className="text-sm text-muted-foreground">
                  Your email is used only for verification and account recovery. It is never displayed on
                  reviews, maps, or discussions.
                </p>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="reg-email">
                    Email address
                  </label>
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="reg-pass">
                    Password (min 8 chars, letters + numbers)
                  </label>
                  <Input
                    id="reg-pass"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                  />
                </div>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => {
                    if (!email || password.length < 8) {
                      setError("Enter a valid email and an 8+ character password.");
                      return;
                    }
                    setError("");
                    setStep(2);
                  }}
                >
                  Continue to Public Handle
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}

            {step === 2 && (
              <>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium" htmlFor="reg-user">
                    Anonymous username
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="reg-user"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="HiddenExplorer_27"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setUsername(suggestAnonymousUsername())}
                      title="Generate random handle"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Letters, numbers, and underscores only. Avoid using your real name.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Select an avatar</label>
                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatarId(preset.id)}
                        className={`flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs transition-all ${
                          avatarId === preset.id
                            ? "border-primary bg-primary/15 text-foreground"
                            : "border-border hover:bg-muted"
                        }`}
                      >
                        <span className="text-xl">{preset.emoji}</span>
                        <span className="truncate max-w-full text-[11px]">{preset.label.split(" ")[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Home Division</label>
                    <select
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      value={homeDivision}
                      onChange={(e) => {
                        const div = e.target.value;
                        setHomeDivision(div);
                        const nextList = getDistrictsForDivision(div);
                        setHomeDistrict(nextList[0]?.name || "");
                      }}
                    >
                      {BANGLADESH_DIVISIONS.map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Home District</label>
                    <select
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      value={homeDistrict}
                      onChange={(e) => setHomeDistrict(e.target.value)}
                    >
                      {districts.map((dist) => (
                        <option key={dist.name} value={dist.name}>
                          {dist.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={() => {
                      if (!/^[a-zA-Z0-9_]{3,28}$/.test(username)) {
                        setError("Username must be 3-28 letters, numbers, or underscores.");
                        return;
                      }
                      setError("");
                      setStep(3);
                    }}
                  >
                    Next: Interests & Guidelines
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">What would you like to explore?</label>
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_OPTIONS.map((item) => {
                      const active = interests.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleInterest(item)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-muted/40 p-4 text-xs text-muted-foreground space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Shield className="h-4 w-4 text-cyan-400" />
                    Privacy & Community Pledge
                  </div>
                  <p>
                    We isolate your private login details from your public pseudonym and strip EXIF/GPS
                    tags from uploaded images. However, no online platform guarantees absolute anonymity.
                    Do not post doxxing, harassment, threats, or unverified accusations.
                  </p>
                </div>

                <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptGuidelines}
                    onChange={(e) => setAcceptGuidelines(e.target.checked)}
                    className="mt-1 rounded border-border"
                  />
                  <span>
                    I understand the privacy limitations and agree to follow the Anonymous Bangladesh
                    community guidelines.
                  </span>
                </label>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button type="submit" className="flex-1" disabled={submitting || !acceptGuidelines}>
                    {submitting ? "Creating account..." : "Create Anonymous Account"}
                  </Button>
                </div>
              </>
            )}

            {error && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-400">
                {error}
              </p>
            )}
          </form>

          <div className="mt-5 border-t border-border pt-4 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
