"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface DietPlan {
  id: string;
  name: string;
  description: string;
  totalCalories: number;
  isPublic: boolean;
  meals: { type: string; items: { name: string; calories: number }[] }[];
}

export default function DietPlansPage() {
  const [plans, setPlans] = useState<DietPlan[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const [list, active] = await Promise.all([
        apiFetch<DietPlan[]>("/diet-plans"),
        apiFetch<{ dietPlanId: string } | null>("/diet-plans/active"),
      ]);
      setPlans(list);
      setActiveId(active?.dietPlanId ?? null);
    } catch (e: any) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function activate(id: string) {
    await apiFetch(`/diet-plans/${id}/activate`, { method: "POST" });
    await load();
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold mb-4">Diet Plans</h1>
      {err && <div className="text-red-600 text-sm mb-3">{err}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((p) => {
          const isActive = p.id === activeId;
          return (
            <div key={p.id} className={`card ${isActive ? "ring-2 ring-brand-500" : ""}`}>
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">{p.description}</p>
                </div>
                <span className="text-sm font-medium text-brand-700 whitespace-nowrap">
                  {p.totalCalories} kcal
                </span>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {p.meals.map((m, i) => (
                  <li key={i}>
                    <strong className="capitalize">{m.type.toLowerCase()}:</strong>{" "}
                    {m.items.map((it) => `${it.name} (${it.calories})`).join(", ")}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => activate(p.id)}
                disabled={isActive}
                className={isActive ? "btn-secondary mt-4" : "btn-primary mt-4"}
              >
                {isActive ? "Active" : "Activate"}
              </button>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
