import { describe, expect, it } from "vitest";
import { TRANSLATIONS } from "@/lib/i18n/translations";
import {
  AVATAR_PRESETS,
  getAvatarPreset,
  suggestAnonymousUsername
} from "@/lib/auth/avatars";
import { usernameRegex } from "@/lib/validation/schemas";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "object" && value !== null) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, fullKey));
    } else {
      expect(typeof value).toBe("string");
      expect(String(value).trim().length).toBeGreaterThan(0);
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe("Translations (EN / BN)", () => {
  it("keeps identical translation key structure across English and Bengali", () => {
    const enKeys = collectLeafKeys(TRANSLATIONS.en as unknown as Record<string, unknown>);
    const bnKeys = collectLeafKeys(TRANSLATIONS.bn as unknown as Record<string, unknown>);
    expect(enKeys).toEqual(bnKeys);
  });
});

describe("Anonymous Avatar Presets & Username Suggestions", () => {
  it("provides unique presets with fallback and valid suggested usernames", () => {
    const ids = new Set(AVATAR_PRESETS.map((a) => a.id));
    expect(ids.size).toBe(AVATAR_PRESETS.length);
    expect(getAvatarPreset("unknown-id")).toEqual(AVATAR_PRESETS[0]);
    expect(getAvatarPreset("avatar-tiger").id).toBe("avatar-tiger");

    for (let i = 0; i < 20; i++) {
      expect(suggestAnonymousUsername()).toMatch(usernameRegex);
    }
  });
});
