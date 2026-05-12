"use client";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface FoodEntry {
  id: string;
  mealType: string;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

const MEAL_LABEL: Record<string, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
  SNACK: "Snack",
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function FoodPage() {
  const [date, setDate] = useState(today());
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [target, setTarget] = useState<number | null>(null);
  const [form, setForm] = useState({
    mealType: "BREAKFAST",
    foodName: "",
    quantity: 1,
    unit: "serving",
    calories: 0,
  });
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [list, me] = await Promise.all([
        apiFetch<FoodEntry[]>(`/food?date=${date}`),
        apiFetch<{ profile?: { dailyCalorieTarget: number } }>("/auth/me"),
      ]);
      setEntries(list);
      setTarget(me.profile?.dailyCalorieTarget ?? null);
    } catch (e: any) {
      setErr(e.message);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await apiFetch("/food", {
        method: "POST",
        body: JSON.stringify({ ...form, date }),
      });
      setForm((f) => ({ ...f, foodName: "", calories: 0 }));
      await load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    await apiFetch(`/food/${id}`, { method: "DELETE" });
    await load();
  }

  const total = entries.reduce((s, e) => s + e.calories, 0);
  const groups: Record<string, FoodEntry[]> = {
    BREAKFAST: [], LUNCH: [], DINNER: [], SNACK: [],
  };
  entries.forEach((e) => groups[e.mealType]?.push(e));

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">Food Diary</h1>
            <p className="text-slate-600">
              Total today: <strong>{total}</strong>
              {target && <> / <strong>{target}</strong></>} kcal
            </p>
          </div>
          <input
            type="date"
            className="input max-w-xs"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <form onSubmit={add} className="card grid grid-cols-1 sm:grid-cols-5 gap-3">
          <select className="input" value={form.mealType}
            onChange={(e) => setForm({ ...form, mealType: e.target.value })}>
            {Object.keys(MEAL_LABEL).map((m) => (
              <option key={m} value={m}>{MEAL_LABEL[m]}</option>
            ))}
          </select>
          <input className="input sm:col-span-2" placeholder="Food name" required
            value={form.foodName}
            onChange={(e) => setForm({ ...form, foodName: e.target.value })} />
          <input type="number" min={0} className="input" placeholder="Calories" required
            value={form.calories || ""}
            onChange={(e) => setForm({ ...form, calories: Number(e.target.value) })} />
          <button className="btn-primary">Add</button>
        </form>

        {err && <div className="text-red-600 text-sm">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const).map((m) => {
            const items = groups[m];
            const sub = items.reduce((s, e) => s + e.calories, 0);
            return (
              <div key={m} className="card">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-semibold">{MEAL_LABEL[m]}</h3>
                  <span className="text-sm text-slate-600">{sub} kcal</span>
                </div>
                {items.length === 0 && (
                  <p className="text-sm text-slate-400">No items logged yet.</p>
                )}
                <ul className="divide-y divide-slate-100">
                  {items.map((e) => (
                    <li key={e.id} className="py-2 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{e.foodName}</p>
                        <p className="text-xs text-slate-500">
                          {e.quantity} {e.unit} · {e.calories} kcal
                        </p>
                      </div>
                      <button onClick={() => remove(e.id)}
                        className="text-xs text-red-600 hover:underline">
                        delete
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
