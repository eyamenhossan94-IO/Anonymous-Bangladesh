"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  MapPin,
  ShieldCheck,
  MessageSquare,
  Users,
  Megaphone,
  BarChart3,
  Bell,
  Mail,
  Bookmark,
  User,
  ShieldAlert,
  Lock,
  Search,
  Sun,
  Moon,
  Monitor,
  Globe,
  Plus,
  LogOut,
  Menu,
  X,
  Brain,
  MapPinned
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getAvatarPreset } from "@/lib/auth/avatars";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, locale, setLocale, t, auth } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLanding = pathname === "/";

  const navItems = [
    { href: "/home", label: t.nav.home, icon: Home },
    { href: "/discover", label: t.nav.discover, icon: MapPin },
    { href: "/safe-bangladesh", label: t.nav.safe, icon: ShieldCheck },
    { href: "/feed", label: t.nav.feed, icon: MessageSquare },
    { href: "/communities", label: t.nav.communities, icon: Users },
    { href: "/voice", label: t.nav.voice, icon: Megaphone },
    { href: "/pulse", label: t.nav.pulse, icon: BarChart3 },
    { href: "/personality", label: "Personality Tests", icon: Brain },
    { href: "/challenge", label: "Bangladesh Challenge", icon: MapPinned },
    {
      href: "/notifications",
      label: t.nav.notifications,
      icon: Bell,
      badge: auth.unreadNotifications > 0 ? auth.unreadNotifications : undefined
    },
    { href: "/messages", label: t.nav.messages, icon: Mail },
    { href: "/collections", label: t.nav.collections, icon: Bookmark },
    { href: "/profile", label: t.nav.profile, icon: User }
  ];

  const isStaff = auth.authenticated && auth.role !== "MEMBER";

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function cycleTheme() {
    if (theme === "dark") setTheme("light");
    else if (theme === "light") setTheme("system");
    else setTheme("dark");
  }

  if (isLanding) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold shadow-md shadow-cyan-500/20">
                AB
              </div>
              <div>
                <span className="block text-sm font-bold tracking-wider">{t.brand}</span>
                <span className="block text-[11px] text-muted-foreground">{t.tagline}</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
              <Link href="/discover" className="hover:text-foreground transition-colors">
                {t.nav.discover}
              </Link>
              <Link href="/safe-bangladesh" className="hover:text-foreground transition-colors">
                {t.nav.safe}
              </Link>
              <Link href="/feed" className="hover:text-foreground transition-colors">
                {t.nav.feed}
              </Link>
              <Link href="/voice" className="hover:text-foreground transition-colors">
                {t.nav.voice}
              </Link>
              <Link href="/pulse" className="hover:text-foreground transition-colors">
                {t.nav.pulse}
              </Link>
              <Link href="/personality" className="hover:text-foreground transition-colors">
                Personality Tests
              </Link>
              <Link href="/challenge" className="hover:text-foreground transition-colors">
                Bangladesh Challenge
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocale(locale === "en" ? "bn" : "en")}
                title="Switch Language"
              >
                <Globe className="h-4 w-4" />
                <span>{locale === "en" ? "বাংলা" : "EN"}</span>
              </Button>
              <Button variant="ghost" size="icon" onClick={cycleTheme} title={`Theme: ${theme}`}>
                {theme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : theme === "light" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Monitor className="h-4 w-4" />
                )}
              </Button>
              {auth.authenticated ? (
                <Link href="/home">
                  <Button size="sm">Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="outline" size="sm">
                      {t.actions.signIn}
                    </Button>
                  </Link>
                  <Link href="/register" className="hidden sm:inline-flex">
                    <Button size="sm">{t.actions.getStarted}</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card/60 backdrop-blur-sm">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-xs font-bold text-white">
              AB
            </div>
            <div className="leading-tight">
              <div className="text-xs font-bold tracking-wider">ANONYMOUS BD</div>
              <div className="text-[10px] text-muted-foreground">Know Before You Go</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-border space-y-1">
            <Link
              href="/report-expose"
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === "/report-expose"
                  ? "bg-amber-500/15 text-amber-400"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Lock className="h-4 w-4" />
              <span>{t.nav.reportExpose}</span>
            </Link>

            {isStaff && (
              <Link
                href="/admin"
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname.startsWith("/admin")
                    ? "bg-rose-500/15 text-rose-400"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <ShieldAlert className="h-4 w-4" />
                <span>{t.nav.admin}</span>
              </Link>
            )}
          </div>
        </nav>

        <div className="border-t border-border p-3">
          {auth.authenticated && auth.profile ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 p-2.5">
              <Link href="/profile" className="flex items-center gap-2 min-w-0">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${
                    getAvatarPreset(auth.profile.avatarId).bgClass
                  } text-sm`}
                >
                  {getAvatarPreset(auth.profile.avatarId).emoji}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{auth.profile.username}</p>
                  <p className="text-[11px] text-cyan-400">{auth.profile.reputationPoints} BRS pts</p>
                </div>
              </Link>
              <Button variant="ghost" size="icon" onClick={auth.logout} title={t.actions.signOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login">
                <Button variant="outline" size="sm" className="w-full">
                  {t.actions.signIn}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="w-full">
                  {t.actions.getStarted}
                </Button>
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Bar with Global Search */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 backdrop-blur-md px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="pl-9 h-9 bg-muted/50"
              aria-label="Global search"
            />
          </form>

          <div className="flex items-center gap-1.5">
            <Link href="/places/new" className="hidden sm:inline-flex">
              <Button size="sm" variant="outline" className="h-9">
                <Plus className="h-4 w-4" />
                <span>{t.actions.addPlace}</span>
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocale(locale === "en" ? "bn" : "en")}
              title="Toggle English / Bengali"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">{locale === "en" ? "বাংলা" : "EN"}</span>
            </Button>
            <Button variant="ghost" size="icon" onClick={cycleTheme} title={`Theme: ${theme}`}>
              {theme === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : theme === "light" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-border bg-card p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/report-expose"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <Lock className="h-4 w-4" />
              <span>{t.nav.reportExpose}</span>
            </Link>
            {isStaff && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-400 hover:bg-muted"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>{t.nav.admin}</span>
              </Link>
            )}
          </div>
        )}

        <main className="flex-1 pb-20 lg:pb-8">{children}</main>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-border bg-card/95 backdrop-blur-md h-16 px-2">
          {[
            { href: "/home", label: "Home", icon: Home },
            { href: "/discover", label: "Discover", icon: MapPin },
            { href: "/safe-bangladesh", label: "Safety", icon: ShieldCheck },
            { href: "/feed", label: "Feed", icon: MessageSquare },
            { href: "/profile", label: "Profile", icon: User }
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 text-[11px] font-medium px-2 py-1 rounded-md",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
