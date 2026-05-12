"use client";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid,
} from "recharts";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function StepsPage() {
  const [date, setDate] = useState(today());
  const [steps, setSteps] = useState(0);
  const [history, setHistory] = useState<{ date: string; steps: number }[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [t, h] = await Promise.all([
        apiFetch<{ steps: number } | null>(`/steps?date=${date}`),
        apiFetch<{ date: string; steps: number }[]>(`/steps/history?days=7`),
      ]);
      setSteps(t?.steps ?? 0);
      setHistory(h.map((r) => ({
        date: typeof r.date === "string" ? r.date.slice(5, 10) : r.date,
        steps: r.steps,
      })));
    } catch (e: any) {
      setErr(e.message);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/steps", {
      method: "POST",
      body: JSON.stringify({ date, steps }),
    });
    await load();
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">Steps</h1>
          <input type="date" className="input max-w-xs"
            value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <form onSubmit={save} className="card flex gap-3 items-end">
          <div className="flex-1">
            <label className="label">Steps for {date}</label>
            <input type="number" min={0} className="input" value={steps}
              onChange={(e) => setSteps(Number(e.target.value))} />
          </div>
          <button className="btn-primary">Save</button>
        </form>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <div className="card">
          <h3 className="font-semibold mb-3">Last 7 days</h3>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="steps" fill="#16a34a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
