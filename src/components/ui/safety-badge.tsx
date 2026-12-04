"use client";

import { ShieldCheck, ShieldAlert, ShieldQuestion, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-providers";

export function SafetyBadge({
  label,
  compact = false
}: {
  label: "GREEN" | "YELLOW" | "RED" | "GREY";
  compact?: boolean;
}) {
  const { t } = useApp();

  if (label === "GREEN") {
    return (
      <Badge variant="green">
        <ShieldCheck className="h-3.5 w-3.5" />
        {compact ? "Positive" : t.safety.GREEN}
      </Badge>
    );
  }
  if (label === "YELLOW") {
    return (
      <Badge variant="yellow">
        <AlertTriangle className="h-3.5 w-3.5" />
        {compact ? "Mixed" : t.safety.YELLOW}
      </Badge>
    );
  }
  if (label === "RED") {
    return (
      <Badge variant="red">
        <ShieldAlert className="h-3.5 w-3.5" />
        {compact ? "Concerns" : t.safety.RED}
      </Badge>
    );
  }
  return (
    <Badge variant="outline">
      <ShieldQuestion className="h-3.5 w-3.5" />
      {compact ? "Insufficient Info" : t.safety.GREY}
    </Badge>
  );
}
