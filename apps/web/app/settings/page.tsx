"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface Profile {
  name: string;
  age: number;
  gender: string;
  heightCm: number;
  weightKg: number;
  goalWeightKg: number;
  activityLevel: string;
}

export default function SettingsPage() {
  const { me, refresh } = useAuth();
  const [form, setForm] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (me?.profile) {
      const { dailyCalorieTarget, proteinG, carbsG, fatG, ...rest } = me.profile;
      setForm(rest as Profile);
    }
  }, [me]);

  if (!form) return <AppShell><p>Loading…</p></AppShell>;

  function up<K extends keyof Profile>(k: K, v: Profile[K]) {
    setForm((f) => (f ? { ...f, [k]: v } : f));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setOk(false);
    try {
      await apiFetch("/profile", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      await refresh();
      setOk(true);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold mb-4">Settings</h1>
      <form onSubmit={onSubmit} className="card grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
        <div className="sm:col-span-2">
          <label className="label">Email</label>
          <input className="input" disabled value={me?.email ?? ""} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Name</label>
          <input className="input" required value={form.name}
            onChange={(e) => up("name", e.target.value)} />
        </div>
        <div>
          <label className="label">Age</label>
          <input type="number" className="input" required value={form.age}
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
          <input type="number" className="input" required value={form.heightCm}
            onChange={(e) => up("heightCm", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Current weight (kg)</label>
          <input type="number" step="0.1" className="input" required value={form.weightKg}
            onChange={(e) => up("weightKg", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Goal weight (kg)</label>
          <input type="number" step="0.1" className="input" required value={form.goalWeightKg}
            onChange={(e) => up("goalWeightKg", Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Activity level</label>
          <select className="input" value={form.activityLevel}
            onChange={(e) => up("activityLevel", e.target.value)}>
            <option value="SEDENTARY">Sedentary</option>
            <option value="LIGHTLY_ACTIVE">Lightly active</option>
            <option value="MODERATELY_ACTIVE">Moderately active</option>
            <option value="VERY_ACTIVE">Very active</option>
            <option value="EXTRA_ACTIVE">Extra active</option>
          </select>
        </div>
        {err && <div className="sm:col-span-2 text-red-600 text-sm">{err}</div>}
        {ok && <div className="sm:col-span-2 text-green-600 text-sm">Saved — calorie target recalculated.</div>}
        <div className="sm:col-span-2">
          <button className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save profile"}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
