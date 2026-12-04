import type { PlaceMainCategory } from "@prisma/client";

export interface CategoryConfig {
  key: PlaceMainCategory;
  label: string;
  labelBn: string;
  color: string;
  subcategories: string[];
}

export const PLACE_CATEGORIES: CategoryConfig[] = [
  {
    key: "FOOD_AND_RESTAURANTS",
    label: "Food & Restaurants",
    labelBn: "খাবার ও রেস্তোরাঁ",
    color: "#F97316",
    subcategories: ["Restaurants", "Cafes", "Street Food", "Bakeries", "Traditional Sweets", "Local Cuisine"]
  },
  {
    key: "TOURISM_AND_TRAVEL",
    label: "Tourism & Travel",
    labelBn: "ভ্রমণ ও পর্যটন",
    color: "#10B981",
    subcategories: ["Beaches", "Mountains", "Resorts", "Waterfalls", "Historical Sites", "Natural Attractions"]
  },
  {
    key: "HANGOUTS_AND_LIFESTYLE",
    label: "Hangouts & Lifestyle",
    labelBn: "আড্ডা ও লাইফস্টাইল",
    color: "#8B5CF6",
    subcategories: ["Rooftops", "Parks", "Date Spots", "Photography Locations", "Leisure Destinations"]
  },
  {
    key: "EDUCATION_AND_STUDY",
    label: "Education & Study",
    labelBn: "শিক্ষা ও পড়াশোনা",
    color: "#3B82F6",
    subcategories: ["Universities", "Libraries", "Study Spaces", "Coaching Centers", "Educational Facilities"]
  },
  {
    key: "SHOPPING",
    label: "Shopping",
    labelBn: "শপিং ও বাজার",
    color: "#EC4899",
    subcategories: ["Shopping Malls", "Local Markets", "Clothing Stores", "Electronics", "Handicrafts"]
  },
  {
    key: "SPORTS_AND_RECREATION",
    label: "Sports & Recreation",
    labelBn: "খেলাধুলা ও বিনোদন",
    color: "#06B6D4",
    subcategories: ["Gyms", "Playgrounds", "Sports Facilities", "Recreation Centers"]
  },
  {
    key: "HEALTH_AND_SERVICES",
    label: "Health & Services",
    labelBn: "স্বাস্থ্য ও জরুরি সেবা",
    color: "#EF4444",
    subcategories: ["Hospitals", "Clinics", "Pharmacies", "Emergency Services", "Public Services"]
  },
  {
    key: "LOCAL_HIDDEN_GEMS",
    label: "Local Hidden Gems",
    labelBn: "অজানা দারুণ স্থান",
    color: "#F59E0B",
    subcategories: ["Less-Known Destinations", "Unique Local Experiences", "Community-Discovered Locations"]
  }
];

export const MOOD_FILTERS = [
  { key: "date", label: "Date", labelBn: "ডেট" },
  { key: "family", label: "Family", labelBn: "পরিবার" },
  { key: "solo", label: "Solo", labelBn: "একাকী" },
  { key: "adventure", label: "Adventure", labelBn: "অ্যাডভেঞ্চার" },
  { key: "relaxation", label: "Relaxation", labelBn: "বিশ্রাম" },
  { key: "photography", label: "Photography", labelBn: "ফটোগ্রাফি" },
  { key: "food-exploration", label: "Food Exploration", labelBn: "খাবার অন্বেষণ" }
];

export const BUDGET_PRESETS = [
  { amount: 100, label: "৳100 or less" },
  { amount: 300, label: "৳300 or less" },
  { amount: 500, label: "৳500 or less" },
  { amount: 1000, label: "৳1,000 or less" }
];

export function getCategoryLabel(key: PlaceMainCategory, locale: "en" | "bn" = "en"): string {
  const found = PLACE_CATEGORIES.find((c) => c.key === key);
  if (!found) return key;
  return locale === "bn" ? found.labelBn : found.label;
}

export function getCategoryColor(key: PlaceMainCategory): string {
  return PLACE_CATEGORIES.find((c) => c.key === key)?.color ?? "#06B6D4";
}
