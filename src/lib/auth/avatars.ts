export interface AvatarPreset {
  id: string;
  label: string;
  emoji: string;
  bgClass: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "avatar-compass", label: "Explorer Compass", emoji: "🧭", bgClass: "from-cyan-500 to-blue-600" },
  { id: "avatar-tiger", label: "Sundarban Tiger", emoji: "🐅", bgClass: "from-amber-500 to-orange-600" },
  { id: "avatar-boat", label: "River Boat", emoji: "⛵", bgClass: "from-teal-500 to-emerald-600" },
  { id: "avatar-lantern", label: "Night Lantern", emoji: "🏮", bgClass: "from-rose-500 to-pink-600" },
  { id: "avatar-tea", label: "Sylhet Tea Leaf", emoji: "🍵", bgClass: "from-emerald-500 to-green-600" },
  { id: "avatar-owl", label: "Quiet Owl", emoji: "🦉", bgClass: "from-indigo-500 to-violet-600" },
  { id: "avatar-camera", label: "Lens Wanderer", emoji: "📷", bgClass: "from-sky-500 to-indigo-600" },
  { id: "avatar-mountain", label: "Bandarban Peak", emoji: "⛰️", bgClass: "from-slate-600 to-cyan-700" }
];

export function getAvatarPreset(id: string): AvatarPreset {
  return AVATAR_PRESETS.find((a) => a.id === id) ?? AVATAR_PRESETS[0];
}

const PREFIXES = [
  "HiddenExplorer",
  "SilentReviewer",
  "FoodHunter",
  "UnknownVoice",
  "BangladeshExplorer",
  "RiverWanderer",
  "DhakaObserver",
  "TeaTrailNomad"
];

export function suggestAnonymousUsername(): string {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${prefix}_${num}`;
}
