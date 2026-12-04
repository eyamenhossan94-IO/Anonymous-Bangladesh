export type AppLocale = "en" | "bn";

export const TRANSLATIONS = {
  en: {
    brand: "ANONYMOUS BANGLADESH",
    tagline: "Your Voice. Your Place. Your Bangladesh.",
    subTagline: "Discover. Share. Connect. Stay Informed.",
    nav: {
      home: "Home",
      discover: "Discover Bangladesh",
      safe: "Safe Bangladesh",
      feed: "Community Feed",
      communities: "Communities",
      voice: "Voice of Bangladesh",
      pulse: "Bangladesh Pulse",
      notifications: "Notifications",
      messages: "Messages",
      collections: "Saved Collections",
      profile: "My Profile",
      admin: "Moderation",
      reportExpose: "Report & Expose"
    },
    searchPlaceholder: "Search places, districts, reviews, topics...",
    actions: {
      signIn: "Sign in",
      getStarted: "Create Anonymous ID",
      addPlace: "Add a Place",
      exploreMap: "Explore Map",
      safetyGuide: "Safe Bangladesh",
      save: "Save",
      saved: "Saved",
      helpful: "Helpful",
      confirmVisit: "Confirm Visit",
      submit: "Submit",
      signOut: "Sign out"
    },
    safety: {
      title: "Safe Bangladesh",
      subtitle: "Know Before You Go.",
      disclaimer:
        "Safety labels summarize community-submitted experiences over time. They are not guarantees of personal safety.",
      GREEN: "Positive Community Feedback",
      YELLOW: "Mixed Experiences",
      RED: "Reported Concerns",
      GREY: "Insufficient Information"
    }
  },
  bn: {
    brand: "অ্যানোনিমাস বাংলাদেশ",
    tagline: "আপনার কণ্ঠ। আপনার জায়গা। আপনার বাংলাদেশ।",
    subTagline: "খুঁজুন। শেয়ার করুন। যুক্ত থাকুন। সচেতন থাকুন।",
    nav: {
      home: "হোম",
      discover: "বাংলাদেশ খুঁজুন",
      safe: "নিরাপদ বাংলাদেশ",
      feed: "কমিউনিটি ফিড",
      communities: "কমিউনিটি",
      voice: "বাংলার কণ্ঠ",
      pulse: "বাংলাদেশ পালস",
      notifications: "নোটিফিকেশন",
      messages: "বার্তা",
      collections: "সংরক্ষিত তালিকা",
      profile: "আমার প্রোফাইল",
      admin: "মডারেশন",
      reportExpose: "গোপন রিপোর্ট"
    },
    searchPlaceholder: "স্থান, জেলা, রিভিউ বা বিষয় খুঁজুন...",
    actions: {
      signIn: "লগইন",
      getStarted: "অ্যাকাউন্ট খুলুন",
      addPlace: "নতুন স্থান যোগ করুন",
      exploreMap: "ম্যাপ দেখুন",
      safetyGuide: "নিরাপদ বাংলাদেশ",
      save: "সংরক্ষণ",
      saved: "সংরক্ষিত",
      helpful: "সহায়ক",
      confirmVisit: "ভিজিট নিশ্চিত করুন",
      submit: "জমা দিন",
      signOut: "লগআউট"
    },
    safety: {
      title: "নিরাপদ বাংলাদেশ",
      subtitle: "যাওয়ার আগেই জেনে নিন।",
      disclaimer:
        "এই তথ্যগুলো ব্যবহারকারীদের শেয়ার করা অভিজ্ঞতার সারসংক্ষেপ, কোনো স্থানের নিরাপত্তার শতভাগ নিশ্চয়তা নয়।",
      GREEN: "ইতিবাচক কমিউনিটি মতামত",
      YELLOW: "মিশ্র অভিজ্ঞতা",
      RED: "উদ্বেগজনক তথ্য রয়েছে",
      GREY: "পর্যাপ্ত তথ্য নেই"
    }
  }
} as const;
