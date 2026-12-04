"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Brain, Copy, Download, Facebook, RefreshCcw, Share2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Quiz = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  questions: Array<{ id: string; prompt: string; sortOrder: number; answers: Array<{ id: string; label: string }> }>;
};

type Result = { key: string; title: string; description: string; strengths: string[] };

export default function PersonalityPage() {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [referralCode, setReferralCode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/quizzes?slug=who-are-you-anonymously")
      .then((r) => r.json())
      .then((data) => setQuiz(data.quiz || null));
  }, []);

  async function choose(answerId: string) {
    if (!quiz) return;
    const nextAnswers = { ...answers, [quiz.questions[step].id]: answerId };
    setAnswers(nextAnswers);
    if (step < quiz.questions.length - 1) {
      setStep(step + 1);
      return;
    }
    const res = await fetch("/api/quizzes/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quizId: quiz.id, answers: nextAnswers })
    });
    const data = await res.json();
    if (res.ok) setResult(data.result);
  }

  async function trackAndShare(platform: string) {
    if (!quiz) return;
    const res = await fetch("/api/shares", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType: "quiz", entityId: quiz.id, platform })
    });
    const data = await res.json();
    if (data.referralCode) {
      setReferralCode(data.referralCode);
      return data.referralCode;
    }
    return "";
  }

  function shareUrl(code = referralCode) {
    const base = `${window.location.origin}/personality${code ? `?ref=${code}` : ""}`;
    return base;
  }

  async function copyLink() {
    const code = await trackAndShare("copy");
    await navigator.clipboard.writeText(shareUrl(code));
    setMessage("Quiz link copied.");
  }

  async function facebookShare() {
    const code = await trackAndShare("facebook");
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl(code))}`, "_blank", "noopener,noreferrer");
  }

  async function nativeShare() {
    const code = await trackAndShare("native");
    if (navigator.share) {
      await navigator.share({
        title: result ? `${result.title} — Anonymous Bangladesh` : "Who Are You, Anonymously?",
        text: result ? `My personality: ${result.title}. What are you?` : "Discover your anonymous personality.",
        url: shareUrl(code)
      });
    }
  }

  function downloadCard() {
    if (!result) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#08111f";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(0, 0, 1080, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 48px sans-serif";
    ctx.fillText("ANONYMOUS BANGLADESH", 80, 130);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "700 74px sans-serif";
    const lines = result.title.toUpperCase();
    ctx.fillText(lines, 80, 430);
    ctx.fillStyle = "#dbeafe";
    ctx.font = "42px sans-serif";
    ctx.fillText(result.description, 80, 530, 920);
    ctx.font = "700 34px sans-serif";
    ctx.fillText("What are you?", 80, 820);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "28px sans-serif";
    ctx.fillText("Take the quiz at Anonymous Bangladesh", 80, 930);
    const a = document.createElement("a");
    a.download = "anonymous-bangladesh-personality.png";
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  function reset() {
    setStep(0);
    setAnswers({});
    setResult(null);
    setMessage("");
  }

  if (!quiz) return <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-muted-foreground">Loading personality test...</div>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
          <Brain className="h-4 w-4" /> Personality Test
        </p>
        <h1 className="mt-1 text-3xl font-bold">{quiz.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{quiz.description}</p>
        <p className="mt-2 text-xs text-amber-300">Entertainment only—not a psychological assessment or diagnosis.</p>
      </div>

      {!result ? (
        <Card>
          <CardContent className="p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Question {step + 1} of {quiz.questions.length}</span>
              <span>{Math.round(((step + 1) / quiz.questions.length) * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${((step + 1) / quiz.questions.length) * 100}%` }} />
            </div>
            <h2 className="text-xl font-semibold">{quiz.questions[step].prompt}</h2>
            <div className="grid gap-3">
              {quiz.questions[step].answers.map((answer) => (
                <button
                  key={answer.id}
                  type="button"
                  onClick={() => choose(answer.id)}
                  className="rounded-xl border border-border p-4 text-left text-sm transition-colors hover:border-cyan-500/50 hover:bg-cyan-500/5"
                >
                  {answer.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden border-cyan-500/30">
          <div className="bg-[radial-gradient(circle_at_top,_rgba(34,211,238,.20),_transparent_65%)] p-7 text-center sm:p-10">
            <p className="text-xs font-bold tracking-[0.25em] text-cyan-300">ANONYMOUS BANGLADESH</p>
            <p className="mt-6 text-xs uppercase tracking-wider text-muted-foreground">My Personality</p>
            <h2 className="mt-2 text-3xl font-black text-cyan-100">{result.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-foreground/90">{result.description}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {(result.strengths as string[]).map((item) => (
                <span key={item} className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200">{item}</span>
              ))}
            </div>
          </div>
          <CardContent className="p-5">
            <div className="grid gap-2 sm:grid-cols-2">
              <Button onClick={facebookShare} variant="outline"><Facebook className="h-4 w-4" /> Facebook</Button>
              <Button onClick={nativeShare} variant="outline"><Share2 className="h-4 w-4" /> Share</Button>
              <Button onClick={copyLink} variant="outline"><Copy className="h-4 w-4" /> Copy Link</Button>
              <Button onClick={downloadCard} variant="outline"><Download className="h-4 w-4" /> Download Card</Button>
            </div>
            {message && <p className="mt-3 text-center text-xs text-emerald-400">{message}</p>}
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={reset} variant="ghost"><RefreshCcw className="h-4 w-4" /> Retake</Button>
              <Link href="/personality"><Button variant="ghost">More quizzes</Button></Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
