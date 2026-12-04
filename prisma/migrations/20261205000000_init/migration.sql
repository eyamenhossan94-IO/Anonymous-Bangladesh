-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateEnum
CREATE TYPE "SystemRole" AS ENUM ('MEMBER', 'CONTENT_MODERATOR', 'PLACE_REVIEWER', 'SAFETY_MODERATOR', 'SENSITIVE_REPORT_HANDLER', 'ADMIN', 'SUPER_ADMIN');
CREATE TYPE "AccountStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'BANNED', 'DELETION_REQUESTED');
CREATE TYPE "MemberLevel" AS ENUM ('NEW_EXPLORER', 'ACTIVE_MEMBER', 'COMMUNITY_CONTRIBUTOR', 'TRUSTED_CONTRIBUTOR', 'EXPERT_CONTRIBUTOR', 'COMMUNITY_AMBASSADOR');
CREATE TYPE "PlaceMainCategory" AS ENUM ('FOOD_AND_RESTAURANTS', 'TOURISM_AND_TRAVEL', 'HANGOUTS_AND_LIFESTYLE', 'EDUCATION_AND_STUDY', 'SHOPPING', 'SPORTS_AND_RECREATION', 'HEALTH_AND_SERVICES', 'LOCAL_HIDDEN_GEMS');
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_INFO');
CREATE TYPE "SafetyLabel" AS ENUM ('GREEN', 'YELLOW', 'RED', 'GREY');
CREATE TYPE "TimeOfDay" AS ENUM ('MORNING', 'AFTERNOON', 'EVENING', 'NIGHTTIME');
CREATE TYPE "SafetyConcernCategory" AS ENUM ('POOR_LIGHTING', 'HARASSMENT', 'THEFT_CONCERNS', 'UNSAFE_ENTRANCES', 'TRANSPORT_DIFFICULTIES', 'UNMAINTAINED_FACILITIES', 'SUSPICIOUS_CONDITIONS', 'OTHER');
CREATE TYPE "PostType" AS ENUM ('TEXT', 'RECOMMENDATION', 'QUESTION', 'EXPERIENCE', 'POLL', 'CONFESSION', 'VOICE_DISCUSSION', 'ALERT');
CREATE TYPE "ReputationEventType" AS ENUM ('ACCOUNT_VERIFICATION', 'PLACE_APPROVED', 'MEANINGFUL_REVIEW', 'HELPFUL_VOTE_RECEIVED', 'VERIFIED_PLACE_INFO', 'SAFETY_REVIEW_APPROVED', 'PLACE_UPDATE_APPROVED', 'HELPFUL_ANSWER', 'VISIT_CONFIRMED', 'FRAUD_REVERSAL', 'MODERATION_PENALTY');
CREATE TYPE "ReportTargetType" AS ENUM ('POST', 'COMMENT', 'PLACE', 'PLACE_REVIEW', 'SAFETY_REVIEW', 'PROFILE', 'MESSAGE');
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'ACTION_TAKEN', 'DISMISSED');
CREATE TYPE "SensitiveReportCategory" AS ENUM ('ONLINE_SCAM', 'FRAUD', 'HARASSMENT', 'CONSUMER_EXPLOITATION', 'INSTITUTIONAL_MISCONDUCT', 'PUBLIC_SAFETY', 'CORRUPTION_ALLEGATION');
CREATE TYPE "SensitiveReportStatus" AS ENUM ('SUBMITTED', 'ASSIGNED', 'UNDER_INVESTIGATION', 'INFO_REQUESTED', 'REFERRED', 'CLOSED');

-- CreateTable: users
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "passwordHash" TEXT,
    "phone" TEXT,
    "phoneVerifiedAt" TIMESTAMP(3),
    "googleId" TEXT,
    "role" "SystemRole" NOT NULL DEFAULT 'MEMBER',
    "status" "AccountStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorSecret" TEXT,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "acceptedTermsAt" TIMESTAMP(3),
    "deletionRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- CreateTable: user_sessions
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipHash" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "user_sessions_tokenHash_key" ON "user_sessions"("tokenHash");
CREATE INDEX "user_sessions_userId_idx" ON "user_sessions"("userId");
CREATE INDEX "user_sessions_expiresAt_idx" ON "user_sessions"("expiresAt");

-- CreateTable: verification_tokens
CREATE TABLE "verification_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "verification_tokens_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "verification_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "verification_tokens_tokenHash_key" ON "verification_tokens"("tokenHash");
CREATE INDEX "verification_tokens_userId_purpose_idx" ON "verification_tokens"("userId", "purpose");

-- CreateTable: user_security_events
CREATE TABLE "user_security_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "ipHash" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_security_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "user_security_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "user_security_events_userId_createdAt_idx" ON "user_security_events"("userId", "createdAt");

-- CreateTable: anonymous_profiles
CREATE TABLE "anonymous_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "avatarId" TEXT NOT NULL DEFAULT 'avatar-compass',
    "bio" VARCHAR(400),
    "homeDivision" TEXT,
    "homeDistrict" TEXT,
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reputationPoints" INTEGER NOT NULL DEFAULT 0,
    "trustScore" DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    "level" "MemberLevel" NOT NULL DEFAULT 'NEW_EXPLORER',
    "isVerifiedMember" BOOLEAN NOT NULL DEFAULT false,
    "lastUsernameChangeAt" TIMESTAMP(3),
    "allowIncomingMessages" BOOLEAN NOT NULL DEFAULT true,
    "allowAnonymousInbox" BOOLEAN NOT NULL DEFAULT true,
    "showSavedPublicly" BOOLEAN NOT NULL DEFAULT false,
    "preferredLocale" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "anonymous_profiles_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "anonymous_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "anonymous_profiles_userId_key" ON "anonymous_profiles"("userId");
CREATE UNIQUE INDEX "anonymous_profiles_username_key" ON "anonymous_profiles"("username");
CREATE INDEX "anonymous_profiles_reputationPoints_idx" ON "anonymous_profiles"("reputationPoints");
CREATE INDEX "anonymous_profiles_trustScore_idx" ON "anonymous_profiles"("trustScore");

-- CreateTable: user_blocks
CREATE TABLE "user_blocks" (
    "id" TEXT NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "user_blocks_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_blocks_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "user_blocks_blockerId_blockedId_key" ON "user_blocks"("blockerId", "blockedId");

-- CreateTable: places (with PostGIS Point)
CREATE TABLE "places" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameBn" TEXT,
    "mainCategory" "PlaceMainCategory" NOT NULL,
    "subCategory" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "upazila" TEXT,
    "neighborhood" TEXT,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "geoPoint" geography(Point, 4326),
    "description" TEXT NOT NULL,
    "priceRange" TEXT NOT NULL DEFAULT 'MODERATE',
    "approxBudgetBdt" INTEGER,
    "openingHours" TEXT,
    "contactInfo" TEXT,
    "bestVisitingTime" TEXT,
    "helpfulTips" TEXT,
    "moodTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isHiddenGem" BOOLEAN NOT NULL DEFAULT false,
    "isSponsored" BOOLEAN NOT NULL DEFAULT false,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "averageRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "visitCount" INTEGER NOT NULL DEFAULT 0,
    "safetyLabel" "SafetyLabel" NOT NULL DEFAULT 'GREY',
    "safetyReviewCount" INTEGER NOT NULL DEFAULT 0,
    "submitterId" TEXT NOT NULL,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "places_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "places_submitterId_fkey" FOREIGN KEY ("submitterId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "places_slug_key" ON "places"("slug");
CREATE INDEX "places_division_district_idx" ON "places"("division", "district");
CREATE INDEX "places_mainCategory_status_idx" ON "places"("mainCategory", "status");
CREATE INDEX "places_safetyLabel_idx" ON "places"("safetyLabel");
CREATE INDEX "places_averageRating_idx" ON "places"("averageRating");
CREATE INDEX "places_geoPoint_gist_idx" ON "places" USING GIST ("geoPoint");

-- Keep geoPoint synchronized with latitude/longitude on insert/update
CREATE OR REPLACE FUNCTION sync_place_geopoint() RETURNS trigger AS $$
BEGIN
  NEW."geoPoint" := ST_SetSRID(ST_MakePoint(NEW."longitude", NEW."latitude"), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_place_geopoint
BEFORE INSERT OR UPDATE OF "latitude", "longitude" ON "places"
FOR EACH ROW EXECUTE FUNCTION sync_place_geopoint();

-- CreateTable: place_media
CREATE TABLE "place_media" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'IMAGE',
    "caption" TEXT,
    "exifStripped" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "place_media_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "place_media_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "place_media_placeId_idx" ON "place_media"("placeId");

-- CreateTable: place_reviews
CREATE TABLE "place_reviews" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "overallRating" INTEGER NOT NULL,
    "foodQualityRating" INTEGER,
    "serviceRating" INTEGER,
    "environmentRating" INTEGER,
    "cleanlinessRating" INTEGER,
    "valueRating" INTEGER,
    "accessibilityRating" INTEGER,
    "title" TEXT,
    "body" TEXT NOT NULL,
    "visitConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "helpfulCount" INTEGER NOT NULL DEFAULT 0,
    "rankingScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "rankingReason" TEXT,
    "businessResponse" TEXT,
    "businessRespondedAt" TIMESTAMP(3),
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "isApproved" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "place_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "place_reviews_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "place_reviews_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "place_reviews_placeId_authorId_key" ON "place_reviews"("placeId", "authorId");
CREATE INDEX "place_reviews_placeId_rankingScore_idx" ON "place_reviews"("placeId", "rankingScore");
CREATE INDEX "place_reviews_authorId_idx" ON "place_reviews"("authorId");

-- CreateTable: place_review_votes
CREATE TABLE "place_review_votes" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "isHelpful" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "place_review_votes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "place_review_votes_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "place_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "place_review_votes_voterId_fkey" FOREIGN KEY ("voterId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "place_review_votes_reviewId_voterId_key" ON "place_review_votes"("reviewId", "voterId");

-- CreateTable: visit_confirmations
CREATE TABLE "visit_confirmations" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "visit_confirmations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "visit_confirmations_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "visit_confirmations_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "visit_confirmations_placeId_profileId_key" ON "visit_confirmations"("placeId", "profileId");

-- CreateTable: place_updates
CREATE TABLE "place_updates" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "place_updates_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "place_updates_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "place_updates_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "place_updates_placeId_idx" ON "place_updates"("placeId");

-- CreateTable: safety_reviews
CREATE TABLE "safety_reviews" (
    "id" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "timeOfDay" "TimeOfDay" NOT NULL,
    "overallSentiment" "SafetyLabel" NOT NULL,
    "securityPresence" INTEGER NOT NULL,
    "cctvArrangement" INTEGER,
    "lightingCondition" INTEGER NOT NULL,
    "crowdCondition" INTEGER NOT NULL,
    "cleanliness" INTEGER,
    "entranceExitClarity" INTEGER,
    "transportAvailability" INTEGER NOT NULL,
    "emergencySupport" INTEGER,
    "accessibilityScore" INTEGER,
    "familyFriendly" BOOLEAN NOT NULL DEFAULT false,
    "soloFriendly" BOOLEAN NOT NULL DEFAULT false,
    "wellLit" BOOLEAN NOT NULL DEFAULT false,
    "securityPersonnel" BOOLEAN NOT NULL DEFAULT false,
    "wheelchairAccessible" BOOLEAN NOT NULL DEFAULT false,
    "childFriendly" BOOLEAN NOT NULL DEFAULT false,
    "populatedArea" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'APPROVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "safety_reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "safety_reviews_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "safety_reviews_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "safety_reviews_placeId_timeOfDay_idx" ON "safety_reviews"("placeId", "timeOfDay");
CREATE INDEX "safety_reviews_status_idx" ON "safety_reviews"("status");

-- CreateTable: safety_reports
CREATE TABLE "safety_reports" (
    "id" TEXT NOT NULL,
    "placeId" TEXT,
    "district" TEXT NOT NULL,
    "locationDesc" TEXT NOT NULL,
    "category" "SafetyConcernCategory" NOT NULL,
    "timeOfDay" "TimeOfDay",
    "description" TEXT NOT NULL,
    "evidenceUrl" TEXT,
    "reporterId" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "publicNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "safety_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "safety_reports_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "safety_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "safety_reports_status_district_idx" ON "safety_reports"("status", "district");

-- CreateTable: safety_alerts
CREATE TABLE "safety_alerts" (
    "id" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "severity" "SafetyLabel" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "safety_alerts_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "safety_alerts_district_isActive_idx" ON "safety_alerts"("district", "isActive");

-- CreateTable: reputation_events
CREATE TABLE "reputation_events" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "eventType" "ReputationEventType" NOT NULL,
    "pointsDelta" INTEGER NOT NULL,
    "trustDelta" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sourceType" TEXT,
    "sourceId" TEXT,
    "reason" TEXT NOT NULL,
    "isReversed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reputation_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reputation_events_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "reputation_events_profileId_createdAt_idx" ON "reputation_events"("profileId", "createdAt");
CREATE INDEX "reputation_events_sourceType_sourceId_idx" ON "reputation_events"("sourceType", "sourceId");

-- CreateTable: badge_definitions & member_badges
CREATE TABLE "badge_definitions" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameBn" TEXT,
    "description" TEXT NOT NULL,
    "iconName" TEXT NOT NULL,
    "criteriaKey" TEXT NOT NULL,
    "threshold" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "badge_definitions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "badge_definitions_slug_key" ON "badge_definitions"("slug");

CREATE TABLE "member_badges" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "member_badges_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "member_badges_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "member_badges_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "badge_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "member_badges_profileId_badgeId_key" ON "member_badges"("profileId", "badgeId");

-- CreateTable: communities & community_members
CREATE TABLE "communities" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameBn" TEXT,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "division" TEXT,
    "rules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "memberCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "communities_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "communities_slug_key" ON "communities"("slug");

CREATE TABLE "community_members" (
    "id" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "community_members_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "community_members_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "community_members_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "community_members_communityId_profileId_key" ON "community_members"("communityId", "profileId");

-- CreateTable: posts, post_media, post_comments, post_reactions, post_bookmarks, polls
CREATE TABLE "posts" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "communityId" TEXT,
    "placeId" TEXT,
    "postType" "PostType" NOT NULL DEFAULT 'TEXT',
    "topic" TEXT,
    "confessionZone" TEXT,
    "title" TEXT,
    "content" TEXT NOT NULL,
    "isOneTimeAnon" BOOLEAN NOT NULL DEFAULT false,
    "anonAlias" TEXT,
    "isWhisper" BOOLEAN NOT NULL DEFAULT false,
    "whisperExpiresAt" TIMESTAMP(3),
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "commentCount" INTEGER NOT NULL DEFAULT 0,
    "repostCount" INTEGER NOT NULL DEFAULT 0,
    "isRemoved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "posts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "posts_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "posts_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "posts_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "posts_postType_createdAt_idx" ON "posts"("postType", "createdAt");
CREATE INDEX "posts_communityId_createdAt_idx" ON "posts"("communityId", "createdAt");
CREATE INDEX "posts_topic_idx" ON "posts"("topic");

CREATE TABLE "post_media" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'IMAGE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_media_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_media_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "post_comments" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "parentId" TEXT,
    "content" TEXT NOT NULL,
    "isOneTimeAnon" BOOLEAN NOT NULL DEFAULT false,
    "anonAlias" TEXT,
    "isHelpful" BOOLEAN NOT NULL DEFAULT false,
    "helpfulVotes" INTEGER NOT NULL DEFAULT 0,
    "isRemoved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_comments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_comments_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "post_comments_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "post_comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "post_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "post_comments_postId_createdAt_idx" ON "post_comments"("postId", "createdAt");

CREATE TABLE "post_reactions" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'LIKE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_reactions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_reactions_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "post_reactions_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "post_reactions_postId_profileId_type_key" ON "post_reactions"("postId", "profileId", "type");

CREATE TABLE "post_bookmarks" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_bookmarks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_bookmarks_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "post_bookmarks_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "post_bookmarks_postId_profileId_key" ON "post_bookmarks"("postId", "profileId");

CREATE TABLE "polls" (
    "id" TEXT NOT NULL,
    "postId" TEXT,
    "question" TEXT NOT NULL,
    "division" TEXT,
    "category" TEXT,
    "isPulse" BOOLEAN NOT NULL DEFAULT false,
    "closesAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "polls_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "polls_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "polls_postId_key" ON "polls"("postId");

CREATE TABLE "poll_options" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "voteCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "poll_options_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "poll_options_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "poll_votes" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "poll_votes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "poll_votes_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "poll_votes_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "poll_options"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "poll_votes_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "poll_votes_pollId_profileId_key" ON "poll_votes"("pollId", "profileId");

-- CreateTable: saved_places, collections, collection_items, visited_districts, trip_itineraries, trip_stops
CREATE TABLE "saved_places" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_places_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saved_places_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "saved_places_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "saved_places_profileId_placeId_key" ON "saved_places"("profileId", "placeId");

CREATE TABLE "collections" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "collections_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "collections_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "collections_profileId_idx" ON "collections"("profileId");

CREATE TABLE "collection_items" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "note" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "collection_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "collection_items_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "collection_items_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "collection_items_collectionId_placeId_key" ON "collection_items"("collectionId", "placeId");

CREATE TABLE "visited_districts" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "visited_districts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "visited_districts_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "visited_districts_profileId_district_key" ON "visited_districts"("profileId", "district");

CREATE TABLE "trip_itineraries" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "budgetBdt" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "trip_itineraries_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_itineraries_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "trip_stops" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "stopOrder" INTEGER NOT NULL,
    "note" TEXT,
    CONSTRAINT "trip_stops_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "trip_stops_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "trip_itineraries"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "trip_stops_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "places"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "trip_stops_itineraryId_stopOrder_idx" ON "trip_stops"("itineraryId", "stopOrder");

-- CreateTable: notifications, conversations, messages
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "linkUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "notifications_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "notifications_profileId_isRead_createdAt_idx" ON "notifications"("profileId", "isRead", "createdAt");

CREATE TABLE "conversations" (
    "id" TEXT NOT NULL,
    "participantA" TEXT NOT NULL,
    "participantB" TEXT NOT NULL,
    "isAccepted" BOOLEAN NOT NULL DEFAULT false,
    "isAnonymousQ" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "conversations_participantA_fkey" FOREIGN KEY ("participantA") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "conversations_participantB_fkey" FOREIGN KEY ("participantB") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "conversations_participantA_participantB_key" ON "conversations"("participantA", "participantB");

CREATE TABLE "messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "messages_conversationId_createdAt_idx" ON "messages"("conversationId", "createdAt");

-- CreateTable: moderation, audit, sensitive reports
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetType" "ReportTargetType" NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "reports_status_targetType_idx" ON "reports"("status", "targetType");

CREATE TABLE "moderation_actions" (
    "id" TEXT NOT NULL,
    "moderatorId" TEXT NOT NULL,
    "actionType" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "moderation_actions_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "moderation_actions_targetType_targetId_idx" ON "moderation_actions"("targetType", "targetId");
CREATE INDEX "moderation_actions_createdAt_idx" ON "moderation_actions"("createdAt");

CREATE TABLE "moderation_appeals" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "actionId" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "decision" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "moderation_appeals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "moderation_appeals_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorRole" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_action_createdAt_idx" ON "audit_logs"("action", "createdAt");

CREATE TABLE "sensitive_reports" (
    "id" TEXT NOT NULL,
    "referenceCode" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "category" "SensitiveReportCategory" NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "district" TEXT,
    "evidenceUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "SensitiveReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "handlerNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "sensitive_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "sensitive_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "anonymous_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "sensitive_reports_referenceCode_key" ON "sensitive_reports"("referenceCode");
CREATE INDEX "sensitive_reports_status_idx" ON "sensitive_reports"("status");

CREATE TABLE "report_access_logs" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "viewerId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "report_access_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "report_access_logs_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "sensitive_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "report_access_logs_viewerId_fkey" FOREIGN KEY ("viewerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "report_access_logs_reportId_createdAt_idx" ON "report_access_logs"("reportId", "createdAt");
