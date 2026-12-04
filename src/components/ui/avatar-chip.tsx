"use client";

import Link from "next/link";
import { getAvatarPreset } from "@/lib/auth/avatars";

export function AvatarChip({
  username,
  avatarId = "avatar-compass",
  level,
  clickable = true
}: {
  username: string;
  avatarId?: string;
  level?: string;
  clickable?: boolean;
}) {
  const preset = getAvatarPreset(avatarId);

  const inner = (
    <span className="inline-flex items-center gap-2">
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${preset.bgClass} text-sm shadow-sm`}
        aria-hidden="true"
      >
        {preset.emoji}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-medium text-foreground">{username}</span>
        {level && level !== "ANONYMOUS" && (
          <span className="text-[11px] text-muted-foreground">
            {level.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
          </span>
        )}
      </span>
    </span>
  );

  if (!clickable || level === "ANONYMOUS") {
    return inner;
  }

  return (
    <Link href={`/u/${encodeURIComponent(username)}`} className="hover:opacity-85 transition-opacity">
      {inner}
    </Link>
  );
}
