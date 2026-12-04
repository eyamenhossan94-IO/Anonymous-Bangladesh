"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Upload, AlertTriangle, CheckCircle2 } from "lucide-react";
import { BANGLADESH_DIVISIONS, getDistrictsForDivision } from "@/data/bangladesh-geo";
import { MOOD_FILTERS, PLACE_CATEGORIES } from "@/data/place-categories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers/app-providers";
import type { PlaceMainCategory } from "@prisma/client";

const BangladeshMap = dynamic(() => import("@/components/map/bangladesh-map"), { ssr: false });

export default function NewPlacePage() {
  const router = useRouter();
  const { auth } = useApp();

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [mainCategory, setMainCategory] = useState<PlaceMainCategory>("FOOD_AND_RESTAURANTS");
  const [subCategory, setSubCategory] = useState("Restaurants");
  const [division, setDivision] = useState("Dhaka");
  const [district, setDistrict] = useState("Dhaka");
  const [upazila, setUpazila] = useState("Dhanmondi");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: 23.7461, lng: 90.3742 });
  const [description, setDescription] = useState("");
  const [priceRange, setPriceRange] = useState<"BUDGET" | "MODERATE" | "PREMIUM">("MODERATE");
  const [approxBudgetBdt, setApproxBudgetBdt] = useState("350");
  const [bestVisitingTime, setBestVisitingTime] = useState("Late Afternoon / Evening");
  const [helpfulTips, setHelpfulTips] = useState("");
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [isHiddenGem, setIsHiddenGem] = useState(false);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [duplicateInfo, setDuplicateInfo] = useState<{ name: string; slug: string; distanceMeters: number } | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const districts = getDistrictsForDivision(division);
  const activeCat = PLACE_CATEGORIES.find((c) => c.key === mainCategory);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Photo upload failed.");
        return;
      }
      setPhotoUrls((prev) => [...prev, data.url]);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setDuplicateInfo(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/places", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          nameBn: nameBn || undefined,
          mainCategory,
          subCategory,
          division,
          district,
          upazila: upazila || undefined,
          address,
          latitude: coords.lat,
          longitude: coords.lng,
          description,
          priceRange,
          approxBudgetBdt: approxBudgetBdt ? Number(approxBudgetBdt) : undefined,
          bestVisitingTime: bestVisitingTime || undefined,
          helpfulTips: helpfulTips || undefined,
          moodTags,
          isHiddenGem,
          photoUrls
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit place.");
        if (data.duplicate) setDuplicateInfo(data.duplicate);
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (!auth.loading && !auth.authenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <h1 className="text-xl font-bold">Sign in to add a place</h1>
            <p className="text-sm text-muted-foreground">
              Submissions go through a quick reviewer check to prevent duplicates. Approved places
              earn +30 BRS reputation points.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/login"><Button variant="outline">Sign in</Button></Link>
              <Link href="/register"><Button>Create Anonymous ID</Button></Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="p-6 space-y-4 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
            <h1 className="text-xl font-bold">Place Submitted for Review</h1>
            <p className="text-sm text-muted-foreground">
              Thank you for contributing to Discover Bangladesh! Once a Place Reviewer verifies the
              details, it will appear on the public map and +30 BRS points will be added to your profile.
            </p>
            <div className="flex justify-center gap-3">
              <Button onClick={() => router.push("/discover")}>Back to Map</Button>
              <Button variant="outline" onClick={() => setSubmitted(false)}>Add Another</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Submit a New Place in Bangladesh</h1>
        <p className="text-sm text-muted-foreground">
          Click on the map to drop an accurate pin. Duplicate locations within 250m are checked automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Place Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Place Name (English) *</label>
                  <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rabindra Sarobar" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Name in Bengali (Optional)</label>
                  <Input value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="রবীন্দ্র সরোবর" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Category *</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={mainCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as PlaceMainCategory;
                      setMainCategory(nextCat);
                      const found = PLACE_CATEGORIES.find((c) => c.key === nextCat);
                      if (found) setSubCategory(found.subcategories[0]);
                    }}
                  >
                    {PLACE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Subcategory *</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                  >
                    {(activeCat?.subcategories || ["Other"]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Division *</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={division}
                    onChange={(e) => {
                      const div = e.target.value;
                      setDivision(div);
                      const nextD = getDistrictsForDivision(div)[0];
                      if (nextD) {
                        setDistrict(nextD.name);
                        setCoords({ lat: nextD.lat, lng: nextD.lng });
                      }
                    }}
                  >
                    {BANGLADESH_DIVISIONS.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">District *</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={district}
                    onChange={(e) => {
                      const distName = e.target.value;
                      setDistrict(distName);
                      const distObj = districts.find((d) => d.name === distName);
                      if (distObj) setCoords({ lat: distObj.lat, lng: distObj.lng });
                    }}
                  >
                    {districts.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Upazila / Area</label>
                  <Input value={upazila} onChange={(e) => setUpazila(e.target.value)} placeholder="e.g. Dhanmondi" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Street Address / Landmark *</label>
                <Input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Road 8/A, Dhanmondi, Dhaka" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Description & Personal Experience *</label>
                <Textarea
                  required
                  minLength={20}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what makes this spot worth visiting, crowd vibe, seating, or access..."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Price Tier</label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    value={priceRange}
                    onChange={(e) => setPriceRange(e.target.value as "BUDGET" | "MODERATE" | "PREMIUM")}
                  >
                    <option value="BUDGET">Budget</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="PREMIUM">Premium</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Approx Budget (৳ BDT)</label>
                  <Input type="number" min={0} value={approxBudgetBdt} onChange={(e) => setApproxBudgetBdt(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">Best Visiting Time</label>
                  <Input value={bestVisitingTime} onChange={(e) => setBestVisitingTime(e.target.value)} />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Helpful Tips (Optional)</label>
                <Input value={helpfulTips} onChange={(e) => setHelpfulTips(e.target.value)} placeholder="Best entry gate, parking notes, or cash-only info" />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium">Mood Tags</label>
                <div className="flex flex-wrap gap-2">
                  {MOOD_FILTERS.map((m) => {
                    const active = moodTags.includes(m.key);
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() =>
                          setMoodTags((prev) =>
                            prev.includes(m.key) ? prev.filter((x) => x !== m.key) : [...prev, m.key]
                          )
                        }
                        className={`rounded-full border px-2.5 py-1 text-xs ${
                          active ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHiddenGem}
                  onChange={(e) => setIsHiddenGem(e.target.checked)}
                />
                Mark as a Local Hidden Gem
              </label>

              <div className="space-y-2">
                <label className="text-xs font-medium block">Upload Photo (EXIF/GPS stripped automatically)</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? "Stripping EXIF & uploading..." : "Choose image"}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                  <span className="text-xs text-muted-foreground">{photoUrls.length} uploaded</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="h-4 w-4 text-cyan-400" />
                Drop Location Pin
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <BangladeshMap
                places={[]}
                pickerMode
                pickedCoords={coords}
                center={[coords.lat, coords.lng]}
                zoom={12}
                heightClass="h-[340px]"
                onPickCoords={(lat, lng) => setCoords({ lat, lng })}
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-muted/50 p-2">
                  <span className="text-muted-foreground">Latitude:</span>{" "}
                  <strong>{coords.lat}</strong>
                </div>
                <div className="rounded-lg bg-muted/50 p-2">
                  <span className="text-muted-foreground">Longitude:</span>{" "}
                  <strong>{coords.lng}</strong>
                </div>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </div>
              {duplicateInfo && (
                <Link
                  href={`/places/${duplicateInfo.slug}`}
                  className="text-xs underline text-cyan-400 block"
                >
                  View existing listing: {duplicateInfo.name} →
                </Link>
              )}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? "Checking duplicates & submitting..." : "Submit Place for Verification"}
          </Button>
        </div>
      </form>
    </div>
  );
}
