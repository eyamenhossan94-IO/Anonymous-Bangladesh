import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/security/password";
import { DEFAULT_BADGE_DEFINITIONS, calculateMemberLevel } from "../src/lib/reputation/engine";
import { computeTrustRanking } from "../src/lib/ranking/trust-rank";
import { aggregateSafetyReviews } from "../src/lib/safety/aggregator";
import { ALL_DISTRICTS } from "../src/data/bangladesh-geo";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Anonymous Bangladesh database...");

  // 1. Badge Definitions
  for (const def of DEFAULT_BADGE_DEFINITIONS) {
    await prisma.badgeDefinition.upsert({
      where: { slug: def.slug },
      create: def,
      update: def
    });
  }

  // 2. Demo Members & Staff Roles
  const demoUsers = [
    {
      email: "admin@anonymousbd.local",
      password: "AdminPass123!",
      role: "SUPER_ADMIN" as const,
      username: "BangladeshExplorer_31",
      avatarId: "avatar-compass",
      bio: "Mapping quiet corners and checking trail access across the country.",
      division: "Dhaka",
      district: "Dhaka",
      points: 1620,
      trust: 88.5
    },
    {
      email: "reviewer@anonymousbd.local",
      password: "MemberPass123!",
      role: "PLACE_REVIEWER" as const,
      username: "SilentReviewer_18",
      avatarId: "avatar-owl",
      bio: "Evening tea spots, campus study corners, and late-night transit notes.",
      division: "Dhaka",
      district: "Dhaka",
      points: 780,
      trust: 84.0
    },
    {
      email: "foodhunter@anonymousbd.local",
      password: "MemberPass123!",
      role: "MEMBER" as const,
      username: "FoodHunter_92",
      avatarId: "avatar-tea",
      bio: "Old Dhaka biryani stalls, Sylhet seven-layer tea, and Chattogram mezban.",
      division: "Chattogram",
      district: "Chattogram",
      points: 340,
      trust: 76.5
    },
    {
      email: "hidden@anonymousbd.local",
      password: "MemberPass123!",
      role: "SAFETY_MODERATOR" as const,
      username: "HiddenExplorer_27",
      avatarId: "avatar-mountain",
      bio: "Checking lighting and transport conditions in hill districts.",
      division: "Sylhet",
      district: "Sylhet",
      points: 510,
      trust: 81.2
    }
  ];

  const profiles: Record<string, string> = {};

  for (const u of demoUsers) {
    const existing = await prisma.user.findUnique({
      where: { email: u.email },
      include: { profile: true }
    });
    if (existing?.profile) {
      profiles[u.username] = existing.profile.id;
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email: u.email,
        emailVerifiedAt: new Date(),
        passwordHash: hashPassword(u.password),
        role: u.role,
        status: "ACTIVE",
        acceptedTermsAt: new Date()
      }
    });

    const profile = await prisma.anonymousProfile.create({
      data: {
        userId: user.id,
        username: u.username,
        avatarId: u.avatarId,
        bio: u.bio,
        homeDivision: u.division,
        homeDistrict: u.district,
        interests: ["Hidden Gems", "Safe Travel", "Street Food"],
        reputationPoints: u.points,
        trustScore: u.trust,
        level: calculateMemberLevel(u.points),
        isVerifiedMember: true
      }
    });

    profiles[u.username] = profile.id;
  }

  // 3. Verified Places Across Bangladesh (real coordinates)
  const seedPlaces = [
    {
      slug: "rabindra-sarobar-dhanmondi-dhaka",
      name: "Rabindra Sarobar",
      nameBn: "রবীন্দ্র সরোবর",
      mainCategory: "HANGOUTS_AND_LIFESTYLE" as const,
      subCategory: "Parks",
      division: "Dhaka",
      district: "Dhaka",
      upazila: "Dhanmondi",
      address: "Dhanmondi Lake Road 8/A, Dhaka 1209",
      latitude: 23.7461,
      longitude: 90.3765,
      description:
        "Lakeside amphitheater and walking stretch popular with university students, families, and evening tea regulars. Busy near sunset, calmer after 9:30 PM.",
      priceRange: "BUDGET",
      approxBudgetBdt: 120,
      bestVisitingTime: "4:30 PM - 8:30 PM",
      helpfulTips: "Enter from Road 8/A side if coming by rickshaw; parking gets tight on Fridays.",
      moodTags: ["relaxation", "solo", "date", "photography"],
      isHiddenGem: false,
      submitter: "SilentReviewer_18"
    },
    {
      slug: "ratargul-swamp-forest-sylhet",
      name: "Ratargul Swamp Forest",
      nameBn: "রাতারগুল জলারবন",
      mainCategory: "TOURISM_AND_TRAVEL" as const,
      subCategory: "Natural Attractions",
      division: "Sylhet",
      district: "Sylhet",
      upazila: "Gowainghat",
      address: "Fatehpur Union, Gowainghat, Sylhet",
      latitude: 25.0135,
      longitude: 91.9265,
      description:
        "Freshwater swamp forest best explored by country boat during monsoon and post-monsoon months. Boat rates are posted near the ghat.",
      priceRange: "MODERATE",
      approxBudgetBdt: 850,
      bestVisitingTime: "7:30 AM - 11:30 AM",
      helpfulTips: "Carry mosquito repellent and agree on the boat fee at the ticket counter first.",
      moodTags: ["adventure", "photography", "family"],
      isHiddenGem: false,
      submitter: "HiddenExplorer_27"
    },
    {
      slug: "patenga-sea-beach-chattogram",
      name: "Patenga Sea Beach",
      nameBn: "পতেঙ্গা সমুদ্র সৈকত",
      mainCategory: "TOURISM_AND_TRAVEL" as const,
      subCategory: "Beaches",
      division: "Chattogram",
      district: "Chattogram",
      upazila: "Patenga",
      address: "Patenga Marine Drive, Chattogram",
      latitude: 22.2355,
      longitude: 91.7913,
      description:
        "Wide concrete embankment and shoreline overlooking the Bay of Bengal and Karnaphuli river mouth. Packed on weekends with street food carts.",
      priceRange: "BUDGET",
      approxBudgetBdt: 250,
      bestVisitingTime: "Late Afternoon",
      helpfulTips: "Keep belongings close in dense weekend crowds; return before late night.",
      moodTags: ["family", "food-exploration", "photography"],
      isHiddenGem: false,
      submitter: "FoodHunter_92"
    },
    {
      slug: "tanguar-haor-sunamganj",
      name: "Tanguar Haor",
      nameBn: "টাঙ্গুয়ার হাওর",
      mainCategory: "TOURISM_AND_TRAVEL" as const,
      subCategory: "Natural Attractions",
      division: "Sylhet",
      district: "Sunamganj",
      upazila: "Tahirpur",
      address: "Tahirpur Upazila, Sunamganj",
      latitude: 25.1489,
      longitude: 91.0762,
      description:
        "Expansive wetland ecosystem bordering the Meghalaya hills. Houseboats depart from Tahirpur and Tekerghat ghats.",
      priceRange: "MODERATE",
      approxBudgetBdt: 2500,
      bestVisitingTime: "June - October",
      helpfulTips: "Pick licensed boats with life jackets and confirm drinking water stock before departure.",
      moodTags: ["adventure", "photography", "relaxation"],
      isHiddenGem: false,
      submitter: "BangladeshExplorer_31"
    },
    {
      slug: "tsc-dhaka-university",
      name: "TSC & Curzon Hall Courtyard",
      nameBn: "টিএসসি ও কার্জন হল প্রাঙ্গণ",
      mainCategory: "EDUCATION_AND_STUDY" as const,
      subCategory: "Universities",
      division: "Dhaka",
      district: "Dhaka",
      upazila: "Shahbagh",
      address: "University of Dhaka, Shahbagh, Dhaka 1000",
      latitude: 23.7298,
      longitude: 90.3958,
      description:
        "Historic campus hub with red-brick architecture at Curzon Hall, cheap tea stalls, book fairs, and lively student cultural circles.",
      priceRange: "BUDGET",
      approxBudgetBdt: 90,
      bestVisitingTime: "Morning & Late Afternoon",
      helpfulTips: "Quiet photography works best around 7:30 AM before campus traffic builds.",
      moodTags: ["solo", "photography", "food-exploration"],
      isHiddenGem: false,
      submitter: "SilentReviewer_18"
    },
    {
      slug: "padma-garden-rajshahi",
      name: "Padma Riverbank Promenade (T-Groin)",
      nameBn: "পদ্মা পাড় টি-বাঁধ",
      mainCategory: "HANGOUTS_AND_LIFESTYLE" as const,
      subCategory: "Parks",
      division: "Rajshahi",
      district: "Rajshahi",
      upazila: "Boalia",
      address: "Dargapara, Padma Riverbank, Rajshahi",
      latitude: 24.3622,
      longitude: 88.5919,
      description:
        "Breezy river promenade known for clean walkways, sunset boat rides, and street snacks along the Padma.",
      priceRange: "BUDGET",
      approxBudgetBdt: 150,
      bestVisitingTime: "4:00 PM - 7:30 PM",
      helpfulTips: "Walk west toward Lalon Shah Park for quieter seating.",
      moodTags: ["relaxation", "date", "family"],
      isHiddenGem: true,
      submitter: "BangladeshExplorer_31"
    },
    {
      slug: "sixty-dome-mosque-bagerhat",
      name: "Sixty Dome Mosque (Shat Gombuj)",
      nameBn: "ষাট গম্বুজ মসজিদ",
      mainCategory: "TOURISM_AND_TRAVEL" as const,
      subCategory: "Historical Sites",
      division: "Khulna",
      district: "Bagerhat",
      upazila: "Bagerhat Sadar",
      address: "Shat Gombuj Road, Bagerhat",
      latitude: 22.6744,
      longitude: 89.7419,
      description:
        "15th-century Sultanate architectural landmark and UNESCO World Heritage site surrounded by calm ponds and museum grounds.",
      priceRange: "BUDGET",
      approxBudgetBdt: 200,
      bestVisitingTime: "9:00 AM - 12:00 PM",
      helpfulTips: "Museum closes mid-afternoon on certain days; check gate timing first.",
      moodTags: ["family", "photography", "solo"],
      isHiddenGem: false,
      submitter: "BangladeshExplorer_31"
    },
    {
      slug: "kuakata-zero-point-patuakhali",
      name: "Kuakata Beach Zero Point",
      nameBn: "কুয়াকাটা সমুদ্র সৈকত",
      mainCategory: "TOURISM_AND_TRAVEL" as const,
      subCategory: "Beaches",
      division: "Barishal",
      district: "Patuakhali",
      upazila: "Kuakata",
      address: "Kuakata Pourashava, Kalapara, Patuakhali",
      latitude: 21.8162,
      longitude: 90.1213,
      description:
        "Rare coastal stretch where visitors can catch both sunrise and sunset over the water, with bicycle rentals along the firm sand.",
      priceRange: "MODERATE",
      approxBudgetBdt: 900,
      bestVisitingTime: "Sunrise & Sunset",
      helpfulTips: "Hire local motorcycles only with agreed return fare before heading toward Fatrar Char.",
      moodTags: ["adventure", "family", "relaxation"],
      isHiddenGem: false,
      submitter: "HiddenExplorer_27"
    },
    {
      slug: "tajhat-palace-rangpur",
      name: "Tajhat Palace & Museum",
      nameBn: "তাজহাট জমিদার বাড়ি",
      mainCategory: "LOCAL_HIDDEN_GEMS" as const,
      subCategory: "Less-Known Destinations",
      division: "Rangpur",
      district: "Rangpur",
      upazila: "Rangpur Sadar",
      address: "Tajhat, Rangpur Sadar",
      latitude: 25.7243,
      longitude: 89.2804,
      description:
        "Early 20th-century palace surrounded by manicured lawns and historical artifacts from northern Bengal.",
      priceRange: "BUDGET",
      approxBudgetBdt: 100,
      bestVisitingTime: "10:00 AM - 4:00 PM",
      helpfulTips: "Closed on Sundays; weekdays are quiet and peaceful.",
      moodTags: ["photography", "solo", "family"],
      isHiddenGem: true,
      submitter: "SilentReviewer_18"
    },
    {
      slug: "joynul-abedin-park-mymensingh",
      name: "Zainul Abedin Park & Brahmaputra Bank",
      nameBn: "জয়নুল আবেদিন উদ্যান",
      mainCategory: "HANGOUTS_AND_LIFESTYLE" as const,
      subCategory: "Parks",
      division: "Mymensingh",
      district: "Mymensingh",
      upazila: "Mymensingh Sadar",
      address: "Shaheb Quarter, Old Brahmaputra Bank, Mymensingh",
      latitude: 24.7568,
      longitude: 90.4052,
      description:
        "Riverside park adjacent to the Shilpacharya Zainul Abedin Sangrahashala art museum, popular for quiet afternoon walks.",
      priceRange: "BUDGET",
      approxBudgetBdt: 100,
      bestVisitingTime: "3:30 PM - 6:30 PM",
      helpfulTips: "Combine a museum visit with a short boat crossing on the Brahmaputra.",
      moodTags: ["relaxation", "family", "solo"],
      isHiddenGem: true,
      submitter: "FoodHunter_92"
    }
  ];

  const placeMap: Record<string, string> = {};

  for (const p of seedPlaces) {
    const existing = await prisma.place.findUnique({ where: { slug: p.slug } });
    if (existing) {
      placeMap[p.slug] = existing.id;
      continue;
    }

    const created = await prisma.place.create({
      data: {
        slug: p.slug,
        name: p.name,
        nameBn: p.nameBn,
        mainCategory: p.mainCategory,
        subCategory: p.subCategory,
        division: p.division,
        district: p.district,
        upazila: p.upazila,
        address: p.address,
        latitude: p.latitude,
        longitude: p.longitude,
        description: p.description,
        priceRange: p.priceRange,
        approxBudgetBdt: p.approxBudgetBdt,
        bestVisitingTime: p.bestVisitingTime,
        helpfulTips: p.helpfulTips,
        moodTags: p.moodTags,
        isHiddenGem: p.isHiddenGem,
        status: "APPROVED",
        approvedAt: new Date(),
        submitterId: profiles[p.submitter]
      }
    });
    placeMap[p.slug] = created.id;
  }

  // 4. Seed Reviews & Safety Reviews for Rabindra Sarobar & Ratargul
  const sarobarId = placeMap["rabindra-sarobar-dhanmondi-dhaka"];
  if (sarobarId) {
    const existingReviews = await prisma.placeReview.count({ where: { placeId: sarobarId } });
    if (existingReviews === 0) {
      const rank1 = computeTrustRanking({
        authorTrustScore: 84,
        helpfulVotes: 9,
        visitConfirmed: true,
        reviewLengthChars: 175,
        hasDimensionalRatings: true,
        createdAt: new Date(Date.now() - 3 * 86400000)
      });

      await prisma.placeReview.create({
        data: {
          placeId: sarobarId,
          authorId: profiles["SilentReviewer_18"],
          overallRating: 4,
          serviceRating: 4,
          environmentRating: 5,
          valueRating: 5,
          title: "Calmest on weekday mornings, lively before dusk",
          body: "Easy spot to unwind after work without spending much. The tea stalls near Road 8/A stay busy until about 9 PM, though side paths darker after 10 PM feel less comfortable.",
          visitConfirmed: true,
          helpfulCount: 9,
          rankingScore: rank1.score,
          rankingReason: rank1.explanation
        }
      });

      await prisma.safetyReview.createMany({
        data: [
          {
            placeId: sarobarId,
            authorId: profiles["SilentReviewer_18"],
            timeOfDay: "EVENING",
            overallSentiment: "GREEN",
            securityPresence: 4,
            lightingCondition: 4,
            crowdCondition: 5,
            transportAvailability: 5,
            familyFriendly: true,
            soloFriendly: true,
            wellLit: true,
            populatedArea: true,
            notes: "Main promenade lights were working and rickshaws are right outside Road 8/A.",
            status: "APPROVED"
          },
          {
            placeId: sarobarId,
            authorId: profiles["FoodHunter_92"],
            timeOfDay: "NIGHTTIME",
            overallSentiment: "YELLOW",
            securityPresence: 3,
            lightingCondition: 2,
            crowdCondition: 2,
            transportAvailability: 4,
            wellLit: false,
            populatedArea: false,
            notes: "Stick to the main paved side after 9:30 PM; inner benches get dim quickly.",
            status: "APPROVED"
          }
        ]
      });

      const safetyRows = await prisma.safetyReview.findMany({ where: { placeId: sarobarId } });
      const summary = aggregateSafetyReviews(safetyRows);
      await prisma.place.update({
        where: { id: sarobarId },
        data: {
          averageRating: 4.0,
          reviewCount: 1,
          visitCount: 1,
          safetyLabel: summary.overallLabel,
          safetyReviewCount: summary.totalReviews
        }
      });
    }
  }

  // 5. Communities
  const communitiesSeed = [
    {
      slug: "dhaka-community",
      name: "Dhaka Community",
      nameBn: "ঢাকা কমিউনিটি",
      description: "Metro transit updates, neighborhood food finds, and local Dhaka discussions.",
      category: "City",
      division: "Dhaka",
      rules: ["No doxxing or private photos", "Keep alerts factual with time and area"]
    },
    {
      slug: "cse-bangladesh",
      name: "CSE Bangladesh",
      nameBn: "সিএসই বাংলাদেশ",
      description: "Software engineering, university projects, internships, and tech career Q&A.",
      category: "Tech & Study",
      division: null,
      rules: ["Be constructive in code/career critiques", "No spam job links"]
    },
    {
      slug: "food-lovers-bd",
      name: "Food Lovers BD",
      nameBn: "ফুড লাভার্স বিডি",
      description: "Honest street food and restaurant reviews—zero paid promo allowed.",
      category: "Food",
      division: null,
      rules: ["Disclose prices honestly", "No undisclosed promotions"]
    },
    {
      slug: "hidden-gems-bd",
      name: "Hidden Gems BD",
      nameBn: "অজানা বাংলাদেশ",
      description: "Lesser-known trails, quiet riverbanks, and offbeat weekend destinations.",
      category: "Travel",
      division: null,
      rules: ["Protect fragile habitats", "Include realistic transport costs"]
    }
  ];

  for (const c of communitiesSeed) {
    await prisma.community.upsert({
      where: { slug: c.slug },
      create: c,
      update: c
    });
  }

  // 6. Seed Safety Alerts
  const alertCount = await prisma.safetyAlert.count();
  if (alertCount === 0) {
    await prisma.safetyAlert.createMany({
      data: [
        {
          division: "Dhaka",
          district: "Dhaka",
          title: "Dim street lighting reported on Hatirjheel south walkway",
          summary: "Evening visitors reported three non-functioning lamp posts near the south bridge loop; stick to well-lit main road crossings after 9 PM.",
          severity: "YELLOW"
        },
        {
          division: "Chattogram",
          district: "Bandarban",
          title: "Slippery hill trails after afternoon showers",
          summary: "Check local upazila weather updates before booking chander gari trips toward Boga Lake or Keokradong.",
          severity: "YELLOW"
        }
      ]
    });
  }

  // 7. Seed Bangladesh Pulse Polls & Voice Discussions
  const pollCount = await prisma.poll.count();
  if (pollCount === 0) {
    await prisma.poll.create({
      data: {
        question: "Which factor matters most to you when picking an evening hangout spot in your city?",
        category: "Urban Safety",
        isPulse: true,
        options: {
          create: [
            { label: "Well-lit surroundings & active crowd", voteCount: 42 },
            { label: "Easy late-evening public transport", voteCount: 31 },
            { label: "Affordable budget (under ৳300)", voteCount: 27 }
          ]
        }
      }
    });

    await prisma.poll.create({
      data: {
        question: "How reliable do you find Metro Rail & feeder bus connections around Dhaka right now?",
        division: "Dhaka",
        category: "Transportation",
        isPulse: true,
        options: {
          create: [
            { label: "Very reliable for daily commute", voteCount: 38 },
            { label: "Good, but feeder rickshaw fares vary", voteCount: 49 },
            { label: "Needs better last-mile coverage", voteCount: 19 }
          ]
        }
      }
    });
  }

  // 7A. Seed the personality quiz and 64-district challenge
  const quizCount = await prisma.quiz.count();
  if (quizCount === 0) {
    const quiz = await prisma.quiz.create({
      data: {
        slug: "who-are-you-anonymously",
        title: "Who Are You, Anonymously?",
        description: "Discover the side of you nobody sees.",
        category: "Personality",
        questions: {
          create: [
            {
              prompt: "What do you usually do when you are alone?",
              sortOrder: 1,
              answers: {
                create: [
                  { label: "Observe, read, or plan quietly", scoreKey: "observer", scoreValue: 3 },
                  { label: "Create something new", scoreKey: "dreamer", scoreValue: 3 },
                  { label: "Call a friend or meet someone", scoreKey: "social", scoreValue: 3 },
                  { label: "Go somewhere unexpected", scoreKey: "explorer", scoreValue: 3 }
                ]
              }
            },
            {
              prompt: "Do you prefer a crowded place or a quiet environment?",
              sortOrder: 2,
              answers: {
                create: [
                  { label: "A lively crowd", scoreKey: "social", scoreValue: 3 },
                  { label: "A peaceful corner", scoreKey: "observer", scoreValue: 3 },
                  { label: "It depends on the day", scoreKey: "independent", scoreValue: 2 },
                  { label: "An exciting new place", scoreKey: "explorer", scoreValue: 3 }
                ]
              }
            },
            {
              prompt: "When something hurts you, what do you do?",
              sortOrder: 3,
              answers: {
                create: [
                  { label: "Think deeply before responding", scoreKey: "observer", scoreValue: 3 },
                  { label: "Express exactly how I feel", scoreKey: "voice", scoreValue: 3 },
                  { label: "Protect my peace and move forward", scoreKey: "independent", scoreValue: 3 },
                  { label: "Talk it through with someone loyal", scoreKey: "loyal", scoreValue: 3 }
                ]
              }
            },
            {
              prompt: "Do you prefer planning everything or being spontaneous?",
              sortOrder: 4,
              answers: {
                create: [
                  { label: "Plan every detail", scoreKey: "builder", scoreValue: 3 },
                  { label: "Stay spontaneous", scoreKey: "explorer", scoreValue: 3 },
                  { label: "Plan the big things only", scoreKey: "dreamer", scoreValue: 2 },
                  { label: "Choose based on the moment", scoreKey: "independent", scoreValue: 2 }
                ]
              }
            }
          ]
        },
        results: {
          create: [
            { key: "observer", title: "The Silent Observer", description: "You notice everything and reveal very little.", strengths: ["Insightful", "Patient", "Self-aware"], sortOrder: 1 },
            { key: "dreamer", title: "The Secret Dreamer", description: "You carry vivid ambitions behind a calm exterior.", strengths: ["Creative", "Curious", "Hopeful"], sortOrder: 2 },
            { key: "explorer", title: "The Fearless Explorer", description: "New places, ideas, and possibilities energize you.", strengths: ["Adventurous", "Flexible", "Bold"], sortOrder: 3 },
            { key: "social", title: "The Social Butterfly", description: "People, conversation, and shared energy bring out your best.", strengths: ["Warm", "Expressive", "Engaging"], sortOrder: 4 },
            { key: "loyal", title: "The Loyal Friend", description: "You keep promises and protect the people who matter.", strengths: ["Reliable", "Empathetic", "Steady"], sortOrder: 5 },
            { key: "independent", title: "The Independent Soul", description: "You choose your own path and trust your inner compass.", strengths: ["Resourceful", "Authentic", "Resilient"], sortOrder: 6 },
            { key: "builder", title: "The Future Builder", description: "You turn long-term ideas into practical action.", strengths: ["Focused", "Strategic", "Dependable"], sortOrder: 7 },
            { key: "voice", title: "The Unfiltered Voice", description: "You speak honestly and want your feelings to be understood.", strengths: ["Candid", "Expressive", "Brave"], sortOrder: 8 }
          ]
        }
      }
    });

    await prisma.quizScoringRule.createMany({
      data: [
        { quizId: quiz.id, scoreKey: "observer", resultKey: "observer", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "dreamer", resultKey: "dreamer", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "explorer", resultKey: "explorer", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "social", resultKey: "social", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "loyal", resultKey: "loyal", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "independent", resultKey: "independent", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "builder", resultKey: "builder", minScore: 3, maxScore: 999 },
        { quizId: quiz.id, scoreKey: "voice", resultKey: "voice", minScore: 3, maxScore: 999 }
      ]
    });
  }

  const challengeCount = await prisma.districtChallenge.count();
  if (challengeCount === 0) {
    await prisma.districtChallenge.create({
      data: {
        slug: "64-district-challenge",
        title: "Explore Bangladesh — 64 District Challenge",
        description: "How much of Bangladesh do you really know?",
        mode: "FIND_THE_DISTRICT",
        questions: {
          create: ALL_DISTRICTS.map((district, index) => ({
            prompt: `Find ${district.name} on the map.`,
            districtName: district.name,
            divisionName: district.division,
            latitude: district.lat,
            longitude: district.lng,
            sortOrder: index + 1
          }))
        }
      }
    });
  }

  const postCount = await prisma.post.count();
  if (postCount === 0) {
    await prisma.post.createMany({
      data: [
        {
          authorId: profiles["SilentReviewer_18"],
          postType: "VOICE_DISCUSSION",
          topic: "Transportation",
          title: "Sharing realistic CNG & bus fares around Farmgate to Dhanmondi",
          content:
            "A lot of first-year students overpay during rush hours because drivers quote arbitrary flat rates. Let us keep a practical thread of normal bus routes and fair shared fares.",
          likeCount: 14
        },
        {
          authorId: profiles["FoodHunter_92"],
          postType: "CONFESSION",
          confessionZone: "Career Struggles",
          title: "Switching from hardware support to backend engineering at 26",
          content:
            "Everyone around me kept saying it was too late to start over, so I kept quiet for eight months while building small PostgreSQL and TypeScript projects after work. Finally cleared an interview last week.",
          isOneTimeAnon: true,
          anonAlias: "AnonVoice_412",
          likeCount: 22
        }
      ]
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
