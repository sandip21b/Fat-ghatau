"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface DashboardData {
  profileSetup: boolean;
  date?: string;
  name?: string;
  bmi?: { bmi: number; category: string };
  calorieGoal?: number;
  macros?: { proteinG: number; carbsG: number; fatG: number };
  consumed?: { calories: number; proteinG: number; carbsG: number; fatG: number };
  remainingCalories?: number;
  water?: { totalMl: number; goalMl: number };
  steps?: number;
  activePlan?: { id: string; name: string; totalCalories: number } | null;
  profile?: { weightKg: number; goalWeightKg: number };
}

function ProgressBar({ value, max, color = "bg-brand-600" }: {
  value: number;
  max: number;
  color?: string;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
      <div className={`${color} h-2 rounded-full`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<DashboardData>("/dashboard/today")
      .then(setData)
      .catch((e) => setErr(e.message));
  }, []);

  return (
    <AppShell>
      {err && <div className="card text-red-600">{err}</div>}
      {!data && !err && <div className="text-slate-500">Loading…</div>}
      {data && !data.profileSetup && (
        <div className="card">Please complete your profile first.</div>
      )}
      {data?.profileSetup && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">
            Hello, {data.name}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="card">
              <h2 className="text-sm text-slate-500 uppercase">BMI</h2>
              <p className="text-3xl font-bold mt-1">{data.bmi?.bmi}</p>
              <p className="text-sm text-slate-600">{data.bmi?.category}</p>
            </div>
            <div className="card">
              <h2 className="text-sm text-slate-500 uppercase">Today's Goal</h2>
              <p className="text-3xl font-bold mt-1">{data.calorieGoal} kcal</p>
              <p className="text-sm text-slate-600">
                P {data.macros?.proteinG}g · C {data.macros?.carbsG}g · F {data.macros?.fatG}g
              </p>
            </div>
            <div className="card">
              <h2 className="text-sm text-slate-500 uppercase">Weight</h2>
              <p className="text-3xl font-bold mt-1">
                {data.profile?.weightKg.toFixed(1)} kg
              </p>
              <p className="text-sm text-slate-600">
                Goal: {data.profile?.goalWeightKg.toFixed(1)} kg
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">Calories</h3>
                <span className="text-sm text-slate-600">
                  {data.consumed?.calories} / {data.calorieGoal} kcal
                </span>
              </div>
              <ProgressBar
                value={data.consumed?.calories ?? 0}
                max={data.calorieGoal ?? 1}
              />
              <p className="text-sm text-slate-600 mt-2">
                {data.remainingCalories} kcal remaining
              </p>
            </div>
            <div className="card">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">Water</h3>
                <span className="text-sm text-slate-600">
                  {data.water?.totalMl} / {data.water?.goalMl} ml
                </span>
              </div>
              <ProgressBar
                value={data.water?.totalMl ?? 0}
                max={data.water?.goalMl ?? 2000}
                color="bg-sky-500"
              />
            </div>
            <div className="card">
              <h3 className="font-semibold mb-2">Steps</h3>
              <p className="text-2xl font-bold">{data.steps?.toLocaleString()}</p>
              <p className="text-sm text-slate-600">today</p>
            </div>
            <div className="card">
              <h3 className="font-semibold mb-2">Active diet plan</h3>
              {data.activePlan ? (
                <>
                  <p className="text-lg">{data.activePlan.name}</p>
                  <p className="text-sm text-slate-600">
                    {data.activePlan.totalCalories} kcal
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-600">
                  None selected. Pick one in Diet Plans.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
