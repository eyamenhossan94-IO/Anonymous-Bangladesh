import { z } from "zod";
import {
  PlaceMainCategory,
  PostType,
  SafetyConcernCategory,
  SafetyLabel,
  SensitiveReportCategory,
  TimeOfDay
} from "@prisma/client";
import { isWithinBangladeshBounds } from "@/data/bangladesh-geo";

export const usernameRegex = /^[a-zA-Z0-9_]{3,28}$/;

export const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address.").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100)
    .regex(/[A-Za-z]/, "Password needs at least one letter.")
    .regex(/[0-9]/, "Password needs at least one number."),
  username: z
    .string()
    .regex(usernameRegex, "Username must be 3-28 characters (letters, numbers, underscore only)."),
  avatarId: z.string().min(2).max(40).default("avatar-compass"),
  homeDivision: z.string().max(40).optional(),
  homeDistrict: z.string().max(40).optional(),
  interests: z.array(z.string().max(40)).max(12).default([]),
  acceptGuidelines: z.literal(true, {
    errorMap: () => ({ message: "You must accept the community guidelines and privacy notice." })
  })
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const updateProfileSchema = z.object({
  username: z.string().regex(usernameRegex).optional(),
  avatarId: z.string().min(2).max(40).optional(),
  bio: z.string().max(400).nullable().optional(),
  homeDivision: z.string().max(40).nullable().optional(),
  homeDistrict: z.string().max(40).nullable().optional(),
  interests: z.array(z.string().max(40)).max(12).optional(),
  allowIncomingMessages: z.boolean().optional(),
  allowAnonymousInbox: z.boolean().optional(),
  showSavedPublicly: z.boolean().optional(),
  preferredLocale: z.enum(["en", "bn"]).optional()
});

export const createPlaceSchema = z
  .object({
    name: z.string().min(2).max(120),
    nameBn: z.string().max(120).optional(),
    mainCategory: z.nativeEnum(PlaceMainCategory),
    subCategory: z.string().min(2).max(60),
    division: z.string().min(2).max(40),
    district: z.string().min(2).max(40),
    upazila: z.string().max(60).optional(),
    neighborhood: z.string().max(80).optional(),
    address: z.string().min(4).max(240),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    description: z.string().min(20, "Add at least 20 characters describing this place.").max(2500),
    priceRange: z.enum(["BUDGET", "MODERATE", "PREMIUM"]).default("MODERATE"),
    approxBudgetBdt: z.number().int().min(0).max(500000).optional(),
    openingHours: z.string().max(120).optional(),
    contactInfo: z.string().max(120).optional(),
    bestVisitingTime: z.string().max(100).optional(),
    helpfulTips: z.string().max(600).optional(),
    moodTags: z.array(z.string().max(30)).max(8).default([]),
    isHiddenGem: z.boolean().default(false),
    photoUrls: z.array(z.string().max(500)).max(6).default([])
  })
  .refine((data) => isWithinBangladeshBounds(data.latitude, data.longitude), {
    message: "Selected map coordinates fall outside Bangladesh boundaries.",
    path: ["latitude"]
  });

export const createReviewSchema = z.object({
  placeId: z.string().min(4),
  overallRating: z.number().int().min(1).max(5),
  foodQualityRating: z.number().int().min(1).max(5).optional(),
  serviceRating: z.number().int().min(1).max(5).optional(),
  environmentRating: z.number().int().min(1).max(5).optional(),
  cleanlinessRating: z.number().int().min(1).max(5).optional(),
  valueRating: z.number().int().min(1).max(5).optional(),
  accessibilityRating: z.number().int().min(1).max(5).optional(),
  title: z.string().max(120).optional(),
  body: z.string().min(15, "Share at least 15 characters about your experience.").max(3000),
  confirmVisit: z.boolean().default(false)
});

export const createSafetyReviewSchema = z.object({
  placeId: z.string().min(4),
  timeOfDay: z.nativeEnum(TimeOfDay),
  overallSentiment: z.enum([SafetyLabel.GREEN, SafetyLabel.YELLOW, SafetyLabel.RED]),
  securityPresence: z.number().int().min(1).max(5),
  cctvArrangement: z.number().int().min(1).max(5).optional(),
  lightingCondition: z.number().int().min(1).max(5),
  crowdCondition: z.number().int().min(1).max(5),
  cleanliness: z.number().int().min(1).max(5).optional(),
  entranceExitClarity: z.number().int().min(1).max(5).optional(),
  transportAvailability: z.number().int().min(1).max(5),
  emergencySupport: z.number().int().min(1).max(5).optional(),
  accessibilityScore: z.number().int().min(1).max(5).optional(),
  familyFriendly: z.boolean().default(false),
  soloFriendly: z.boolean().default(false),
  wellLit: z.boolean().default(false),
  securityPersonnel: z.boolean().default(false),
  wheelchairAccessible: z.boolean().default(false),
  childFriendly: z.boolean().default(false),
  populatedArea: z.boolean().default(false),
  notes: z.string().min(10).max(1500)
});

export const createSafetyReportSchema = z.object({
  placeId: z.string().optional(),
  district: z.string().min(2).max(40),
  locationDesc: z.string().min(4).max(200),
  category: z.nativeEnum(SafetyConcernCategory),
  timeOfDay: z.nativeEnum(TimeOfDay).optional(),
  description: z.string().min(15).max(2000),
  evidenceUrl: z.string().max(500).optional()
});

export const createPostSchema = z.object({
  postType: z.nativeEnum(PostType).default("TEXT"),
  communityId: z.string().optional(),
  placeId: z.string().optional(),
  topic: z.string().max(60).optional(),
  confessionZone: z.string().max(50).optional(),
  title: z.string().max(160).optional(),
  content: z.string().min(3).max(4000),
  isOneTimeAnon: z.boolean().default(false),
  isWhisper: z.boolean().default(false),
  whisperHours: z.number().int().min(1).max(168).optional(),
  pollQuestion: z.string().max(240).optional(),
  pollOptions: z.array(z.string().min(1).max(100)).min(2).max(6).optional()
});

export const createCommentSchema = z.object({
  postId: z.string().min(4),
  parentId: z.string().optional(),
  content: z.string().min(1).max(2000),
  isOneTimeAnon: z.boolean().default(false)
});

export const createSensitiveReportSchema = z.object({
  category: z.nativeEnum(SensitiveReportCategory),
  subject: z.string().min(5).max(160),
  description: z.string().min(25).max(5000),
  district: z.string().max(40).optional(),
  evidenceUrls: z.array(z.string().max(500)).max(5).default([])
});

export const moderationDecisionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "REMOVE", "WARN", "SUSPEND", "DISMISS"]),
  reason: z.string().min(4).max(500)
});
