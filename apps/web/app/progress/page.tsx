"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import {
  LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid,
} from "recharts";

interface Summary {
  weight: { date: string; weightKg: number }[];
  steps: { date: string; steps: number }[];
  calories: { date: string; calories: number }[];
}

export default function ProgressPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [days, setDays] = useState(30);
  const [weightForm, setWeightForm] = useState({
    recordedOn: new Date().toISOString().slice(0, 10),
    weightKg: 70,
  });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const s = await apiFetch<Summary>(`/history/summary?days=${days}`);
      setData(s);
    } catch (e: any) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  async function logWeight(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/weight", {
      method: "POST",
      body: JSON.stringify(weightForm),
    });
    await load();
  }

  const shortDate = (d: string) => d.slice(5, 10);

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <h1 className="text-2xl font-bold">Progress</h1>
          <select className="input max-w-xs" value={days}
            onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        <form onSubmit={logWeight} className="card flex flex-wrap items-end gap-3">
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={weightForm.recordedOn}
              onChange={(e) => setWeightForm({ ...weightForm, recordedOn: e.target.value })} />
          </div>
          <div>
            <label className="label">Weight (kg)</label>
            <input type="number" step="0.1" className="input" value={weightForm.weightKg}
              onChange={(e) => setWeightForm({ ...weightForm, weightKg: Number(e.target.value) })} />
          </div>
          <button className="btn-primary">Log weight</button>
        </form>

        {err && <div className="text-red-600 text-sm">{err}</div>}

        <div className="card">
          <h3 className="font-semibold mb-3">Weight (kg)</h3>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <LineChart data={data?.weight.map((d) => ({ ...d, date: shortDate(d.date) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="weightKg" stroke="#16a34a" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold mb-3">Daily calories</h3>
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer>
                <LineChart data={data?.calories.map((d) => ({ ...d, date: shortDate(d.date) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="calories" stroke="#ea580c" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <h3 className="font-semibold mb-3">Daily steps</h3>
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer>
                <LineChart data={data?.steps.map((d) => ({ ...d, date: shortDate(d.date) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="steps" stroke="#0284c7" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
