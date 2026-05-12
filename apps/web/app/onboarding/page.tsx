"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function OnboardingPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({
    name: "",
    age: 30,
    gender: "MALE",
    heightCm: 170,
    weightKg: 80,
    goalWeightKg: 70,
    activityLevel: "MODERATELY_ACTIVE",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function up<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiFetch("/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      await refresh();
      router.replace("/");
    } catch (err: any) {
      setError(err.message ?? "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="card w-full max-w-2xl">
        <h1 className="text-2xl font-bold mb-2">Tell us about yourself</h1>
        <p className="text-slate-600 mb-6">
          We use this to calculate your BMI and daily calorie target.
        </p>
        <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Name</label>
            <input className="input" required value={form.name}
              onChange={(e) => up("name", e.target.value)} />
          </div>
          <div>
            <label className="label">Age</label>
            <input type="number" min={13} max={120} className="input" required
              value={form.age}
              onChange={(e) => up("age", Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Gender</label>
            <select className="input" value={form.gender}
              onChange={(e) => up("gender", e.target.value)}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Height (cm)</label>
            <input type="number" min={50} max={272} className="input" required
              value={form.heightCm}
              onChange={(e) => up("heightCm", Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Current weight (kg)</label>
            <input type="number" min={20} max={500} step="0.1" className="input" required
              value={form.weightKg}
              onChange={(e) => up("weightKg", Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Goal weight (kg)</label>
            <input type="number" min={20} max={500} step="0.1" className="input" required
              value={form.goalWeightKg}
              onChange={(e) => up("goalWeightKg", Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Activity level</label>
            <select className="input" value={form.activityLevel}
              onChange={(e) => up("activityLevel", e.target.value)}>
              <option value="SEDENTARY">Sedentary (little exercise)</option>
              <option value="LIGHTLY_ACTIVE">Lightly active (1–3 days/wk)</option>
              <option value="MODERATELY_ACTIVE">Moderately active (3–5 days/wk)</option>
              <option value="VERY_ACTIVE">Very active (6–7 days/wk)</option>
              <option value="EXTRA_ACTIVE">Extra active (physical job + exercise)</option>
            </select>
          </div>
          {error && (
            <div className="sm:col-span-2 text-red-600 text-sm" role="alert">{error}</div>
          )}
          <div className="sm:col-span-2">
            <button className="btn-primary w-full" disabled={saving}>
              {saving ? "Saving…" : "Save & continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
