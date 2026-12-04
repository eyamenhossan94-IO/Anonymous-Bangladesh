"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers/app-providers";
import { formatRelativeDate } from "@/lib/utils";

export default function NotificationsPage() {
  const { auth } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setItems(data.notifications || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    await auth.refreshSession();
    await load();
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-3">
            <h1 className="text-xl font-bold">Sign in to check notifications</h1>
            <Link href="/login"><Button>Sign in</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-cyan-400" />
          <h1 className="text-2xl font-bold">Notifications</h1>
        </div>
        <Button size="sm" variant="outline" onClick={markAllRead}>
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading notifications...</p>
      ) : items.length === 0 ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">You are all caught up.</CardContent></Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className={n.isRead ? "opacity-75" : "border-cyan-500/35"}>
              <CardContent className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.body}</p>
                  {n.linkUrl && (
                    <Link href={n.linkUrl} className="text-xs text-primary hover:underline inline-block pt-1">
                      Open →
                    </Link>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {formatRelativeDate(n.createdAt)}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
