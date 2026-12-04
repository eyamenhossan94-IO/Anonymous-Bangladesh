"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  MapPin,
  ShieldCheck,
  Award,
  MessageSquare,
  Lock,
  Compass,
  ArrowRight,
  CheckCircle2,
  EyeOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-providers";

export default function LandingPage() {
  const { t } = useApp();

  return (
    <div className="relative overflow-hidden">
      {/* Background radial glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_top,_rgba(6,182,212,0.16),_transparent_68%)]" />

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <Badge variant="cyan" className="px-3 py-1 text-xs">
              64 Districts · Pseudonymous Community · Open Discovery
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
              {t.tagline}
            </h1>

            <p className="max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              Anonymous Bangladesh brings together local place discovery, time-of-day safety notes,
              and honest public discussion across all eight divisions. Share what a place is really
              like under a pseudonymous handle—without tying your personal email or phone to your
              public posts.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/discover">
                <Button size="lg" className="gap-2">
                  <Compass className="h-5 w-5" />
                  {t.actions.exploreMap}
                </Button>
              </Link>
              <Link href="/safe-bangladesh">
                <Button size="lg" variant="outline" className="gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  {t.actions.safetyGuide}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="lg" variant="ghost" className="gap-1.5">
                  {t.actions.getStarted}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border/70 max-w-lg">
              <div>
                <p className="text-2xl font-bold text-cyan-400">8 / 64</p>
                <p className="text-xs text-muted-foreground">Divisions & Districts</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-400">4 Labels</p>
                <p className="text-xs text-muted-foreground">Transparent Safety Tiers</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-400">0 Paid</p>
                <p className="text-xs text-muted-foreground">Rankings Never For Sale</p>
              </div>
            </div>
          </motion.div>

          {/* Interactive Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <Card className="border-cyan-500/25 bg-card/90 backdrop-blur shadow-2xl shadow-cyan-950/30">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                      Live Discovery Snapshot
                    </p>
                    <h2 className="text-lg font-bold mt-0.5">Dhaka · Dhanmondi Lake</h2>
                  </div>
                  <Badge variant="green">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Positive Feedback
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-muted/40 p-3">
                    <p className="text-muted-foreground">Morning & Afternoon</p>
                    <p className="mt-1 font-semibold text-emerald-400">Well-lit · Populated</p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/40 p-3">
                    <p className="text-muted-foreground">Nighttime</p>
                    <p className="mt-1 font-semibold text-amber-400">Mixed · Stick to main path</p>
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-background/70 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cyan-400">@SilentReviewer_18</span>
                    <span className="text-muted-foreground">Visit Confirmed · +10 BRS</span>
                  </div>
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    &ldquo;Great evening breeze near Rabindra Sarobar. Streetlights work well until
                    9:30 PM, though inner walkways get quieter late at night.&rdquo;
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Ranked first because this review includes a confirmed visit and helpful votes.
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1.5">
                    <EyeOff className="h-3.5 w-3.5 text-cyan-400" />
                    Private email never linked publicly
                  </span>
                  <Link href="/discover" className="text-cyan-400 font-medium hover:underline">
                    Open Map →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl font-bold sm:text-3xl">Built around trust, not clickbait</h2>
          <p className="mt-2 text-muted-foreground">
            Most platforms bury honest warnings under paid ads or let spam drown out local advice.
            Here is how Anonymous Bangladesh keeps contributions accountable without exposing who you are.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card/70">
            <CardContent className="p-6 space-y-3">
              <MapPin className="h-7 w-7 text-cyan-400" />
              <h3 className="font-semibold text-base">Discover Bangladesh</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Browse restaurants, study corners, waterfalls, and neighborhood gems across 8 divisions
                and 64 districts on an interactive cluster map.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/70">
            <CardContent className="p-6 space-y-3">
              <ShieldCheck className="h-7 w-7 text-emerald-400" />
              <h3 className="font-semibold text-base">Safe Bangladesh</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Read time-of-day visitor reports on lighting, transport access, and crowd conditions
                before heading out—clearly labeled without false guarantees.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/70">
            <CardContent className="p-6 space-y-3">
              <Award className="h-7 w-7 text-amber-400" />
              <h3 className="font-semibold text-base">BRS & Trust Ranking</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Confirmed visits, detailed notes, and peer helpful votes lift credible reviews to the top.
                No business can buy higher ratings or better placement.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/70">
            <CardContent className="p-6 space-y-3">
              <MessageSquare className="h-7 w-7 text-blue-400" />
              <h3 className="font-semibold text-base">Voice & Communities</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Join campus groups, food clubs, or civic threads. Switch to one-time masked posts or
                use private Report & Expose when handling sensitive issues.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Privacy & Honesty Pledge */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <Card className="border-border bg-muted/30">
          <CardContent className="p-6 sm:p-8 grid gap-6 lg:grid-cols-2 lg:items-center">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <Lock className="h-4 w-4" />
                Privacy Architecture & Limitations
              </div>
              <h2 className="text-2xl font-bold">Pseudonymous by design, honest about limits</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your email, password hash (Argon2id), and security logs live separately from your public
                handle. Uploaded photos strip EXIF and GPS metadata automatically before storage. Still,
                no web service can promise absolute anonymity—please avoid posting identifying details
                about yourself or others, and review our lawful disclosure guidelines before submitting
                sensitive reports.
              </p>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                "Strict separation between private login records and public handles",
                "EXIF / GPS camera metadata removed automatically on upload",
                "Sensitive reports restricted exclusively to authorized handlers",
                "Export your profile data or request account deletion anytime"
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
