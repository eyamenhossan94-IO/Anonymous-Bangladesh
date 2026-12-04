"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Facebook, MapPinned, RefreshCcw, Share2, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ALL_DISTRICTS } from "@/data/bangladesh-geo";

type Challenge = {
  id: string;
  slug: string;
  title: string;
  description: string;
  questions: Array<{ id: string; prompt: string; divisionName: string; sortOrder: number }>;
};

export default function DistrictChallengePage() {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [answers, setAnswers] = useState<Array<{ questionId: string; districtName: string }>>([]);
  const [score, setScore] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [referralCode, setReferralCode] = useState("");

  useEffect(() => {
    fetch("/api/challenges?slug=64-district-challenge")
      .then((r) => r.json())
      .then((data) => setChallenge(data.challenge || null));
  }, []);

  const targetDistrict = useMemo(() => {
    if (!challenge) return null;
    return ALL_DISTRICTS.find((d) => challenge.questions[step]?.prompt.includes(d.name)) || null;
  }, [challenge, step]);

  function chooseDistrict(districtName: string) {
    if (!challenge || !targetDistrict || feedback) return;
    setSelected(districtName);
    const correct = districtName === targetDistrict.name;
    setFeedback(correct
      ? `Correct — ${targetDistrict.name} is in ${targetDistrict.division}.`
      : `Not quite — ${targetDistrict.name} was the target. You selected ${districtName}.`);
  }

  async function nextQuestion() {
    if (!challenge || !targetDistrict || !selected) return;
    const nextAnswers = [...answers, { questionId: challenge.questions[step].id, districtName: selected }];
    setAnswers(nextAnswers);
    if (step < challenge.questions.length - 1) {
      setStep(step + 1);
      setSelected(null);
      setFeedback("");
      return;
    }
    const res = await fetch("/api/challenges/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challengeId: challenge.id,
        answers: nextAnswers,
        responseTimeMs: Date.now() - startedAt,
        referralCode: referralCode || undefined
      })
    });
    const data = await res.json();
    if (res.ok) setScore(data.score);
  }

  async function trackShare(platform: string) {
    if (!challenge) return "";
    const res = await fetch("/api/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "challenge", entityId: challenge.id, platform })
    });
    const data = await res.json();
    if (data.referralCode) setReferralCode(data.referralCode);
    return data.referralCode || "";
  }

  function challengeUrl(code?: string) {
    return `${window.location.origin}/challenge${code ? `?ref=${code}` : ""}`;
  }

  async function facebookShare() {
    const code = await trackShare("facebook");
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(challengeUrl(code))}`, "_blank", "noopener,noreferrer");
  }

  async function copyLink() {
    const code = await trackShare("copy");
    await navigator.clipboard.writeText(challengeUrl(code));
  }

  async function nativeShare() {
    const code = await trackShare("native");
    if (navigator.share) {
      await navigator.share({
        title: "Explore Bangladesh — 64 District Challenge",
        text: score === null ? "How many districts can you find?" : `I identified ${score} districts. Can you beat my score?`,
        url: challengeUrl(code)
      });
    }
  }

  function reset() {
    setStep(0);
    setSelected(null);
    setFeedback("");
    setAnswers([]);
    setScore(null);
    setStartedAt(Date.now());
  }

  if (!challenge) return <div className="mx-auto max-w-6xl px-4 py-10 text-sm text-muted-foreground">Loading Bangladesh challenge...</div>;

  if (score !== null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Card className="border-cyan-500/30">
          <CardContent className="p-7 text-center sm:p-10">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" />
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-cyan-400">Challenge Complete</p>
            <h1 className="mt-2 text-4xl font-black">{score} / {challenge.questions.length}</h1>
            <p className="mt-3 text-sm text-muted-foreground">Districts identified correctly in this attempt.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button onClick={facebookShare} variant="outline"><Facebook className="h-4 w-4" /> Facebook</Button>
              <Button onClick={nativeShare} variant="outline"><Share2 className="h-4 w-4" /> Share</Button>
              <Button onClick={copyLink} variant="outline"><Copy className="h-4 w-4" /> Copy Link</Button>
              <Button onClick={reset} variant="outline"><RefreshCcw className="h-4 w-4" /> Play Again</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
            <MapPinned className="h-4 w-4" /> Bangladesh Challenge
          </p>
          <h1 className="mt-1 text-2xl font-bold">{challenge.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{challenge.description}</p>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>{step + 1} / {challenge.questions.length}</p>
          <p>{answers.length} answered</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <h2 className="text-xl font-semibold">{challenge.questions[step].prompt}</h2>
          {feedback && (
            <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${feedback.startsWith("Correct") ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-amber-500/30 bg-amber-500/10 text-amber-300"}`}>
              {feedback}
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {ALL_DISTRICTS.map((district) => (
              <button
                key={district.name}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => chooseDistrict(district.name)}
                className={`rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                  selected === district.name
                    ? feedback?.startsWith("Correct")
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                      : "border-rose-500 bg-rose-500/15 text-rose-300"
                    : "border-border hover:border-cyan-500/50 hover:bg-cyan-500/5"
                }`}
              >
                {district.name}
              </button>
            ))}
          </div>

          {feedback && (
            <div className="mt-5 flex justify-end">
              <Button onClick={nextQuestion}>
                {step < challenge.questions.length - 1 ? "Next District" : "Finish Challenge"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        District locations use the verified coordinate data in the platform. District boundary shapes require a separately licensed/verified GeoJSON dataset.
      </p>
    </div>
  );
}
