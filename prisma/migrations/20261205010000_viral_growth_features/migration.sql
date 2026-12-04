-- Add poll sharing and discussion fields
ALTER TABLE "polls" ADD COLUMN "allowMultiple" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "district" TEXT,
ADD COLUMN "slug" TEXT,
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE TABLE "poll_comments" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "poll_comments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quizzes" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quizzes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_questions" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_answers" (
    "id" TEXT NOT NULL,
    "questionId" TEXT NOT NOT NULL,
    "label" TEXT NOT NULL,
    "scoreKey" TEXT NOT NULL,
    "scoreValue" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "quiz_answers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_result_types" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "strengths" JSONB NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "quiz_result_types_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_scoring_rules" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "scoreKey" TEXT NOT NULL,
    "resultKey" TEXT NOT NULL,
    "minScore" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL,
    CONSTRAINT "quiz_scoring_rules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quiz_attempts" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "profileId" TEXT,
    "resultId" TEXT NOT NULL,
    "answerData" TEXT NOT NULL,
    "referralCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "district_challenges" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "district_challenges_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "district_challenge_questions" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "districtName" TEXT NOT NULL,
    "divisionName" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    CONSTRAINT "district_challenge_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "district_challenge_attempts" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "profileId" TEXT,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "totalAttempts" INTEGER NOT NULL,
    "responseTimeMs" INTEGER NOT NULL,
    "referralCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "district_challenge_attempts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "district_exploration_progress" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "districtName" TEXT NOT NULL,
    "identifiedCorrectly" BOOLEAN NOT NULL DEFAULT false,
    "visitedVoluntarily" BOOLEAN NOT NULL DEFAULT false,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "district_exploration_progress_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "viral_share_events" (
    "id" TEXT NOT NULL,
    "profileId" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "referralCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "viral_share_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "challenge_referrals" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "profileId" TEXT,
    "opens" INTEGER NOT NULL DEFAULT 0,
    "joins" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "challenge_referrals_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "poll_comments_pollId_createdAt_idx" ON "poll_comments"("pollId", "createdAt");
CREATE UNIQUE INDEX "quizzes_slug_key" ON "quizzes"("slug");
CREATE INDEX "quizzes_category_isActive_idx" ON "quizzes"("category", "isActive");
CREATE UNIQUE INDEX "quiz_questions_quizId_sortOrder_key" ON "quiz_questions"("quizId", "sortOrder");
CREATE UNIQUE INDEX "quiz_result_types_quizId_key_key" ON "quiz_result_types"("quizId", "key");
CREATE INDEX "quiz_scoring_rules_quizId_scoreKey_minScore_maxScore_idx" ON "quiz_scoring_rules"("quizId", "scoreKey", "minScore", "maxScore");
CREATE INDEX "quiz_attempts_quizId_createdAt_idx" ON "quiz_attempts"("quizId", "createdAt");
CREATE UNIQUE INDEX "district_challenges_slug_key" ON "district_challenges"("slug");
CREATE UNIQUE INDEX "district_challenge_questions_challengeId_sortOrder_key" ON "district_challenge_questions"("challengeId", "sortOrder");
CREATE INDEX "district_challenge_attempts_challengeId_createdAt_idx" ON "district_challenge_attempts"("challengeId", "createdAt");
CREATE INDEX "district_exploration_progress_profileId_identifiedCorrectly_idx" ON "district_exploration_progress"("profileId", "identifiedCorrectly");
CREATE UNIQUE INDEX "district_exploration_progress_profileId_districtName_key" ON "district_exploration_progress"("profileId", "districtName");
CREATE INDEX "viral_share_events_entityType_entityId_createdAt_idx" ON "viral_share_events"("entityType", "entityId", "createdAt");
CREATE UNIQUE INDEX "challenge_referrals_code_key" ON "challenge_referrals"("code");
CREATE INDEX "challenge_referrals_entityType_entityId_idx" ON "challenge_referrals"("entityType", "entityId");
CREATE UNIQUE INDEX "polls_slug_key" ON "polls"("slug");

ALTER TABLE "poll_comments" ADD CONSTRAINT "poll_comments_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "polls"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "poll_comments" ADD CONSTRAINT "poll_comments_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_answers" ADD CONSTRAINT "quiz_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "quiz_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_result_types" ADD CONSTRAINT "quiz_result_types_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_scoring_rules" ADD CONSTRAINT "quiz_scoring_rules_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "quiz_result_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "district_challenge_questions" ADD CONSTRAINT "district_challenge_questions_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "district_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "district_challenge_attempts" ADD CONSTRAINT "district_challenge_attempts_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "district_challenges"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "district_challenge_attempts" ADD CONSTRAINT "district_challenge_attempts_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "district_exploration_progress" ADD CONSTRAINT "district_exploration_progress_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "viral_share_events" ADD CONSTRAINT "viral_share_events_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "challenge_referrals" ADD CONSTRAINT "challenge_referrals_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "anonymous_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
