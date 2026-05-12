"use client";
import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

const QUICK_AMOUNTS = [200, 250, 500, 750];

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function WaterPage() {
  const [date, setDate] = useState(today());
  const [total, setTotal] = useState(0);
  const [logs, setLogs] = useState<{ id: string; amountMl: number; loggedAt: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const GOAL = 2000;

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [list, t] = await Promise.all([
        apiFetch<typeof logs>(`/water?date=${date}`),
        apiFetch<{ totalMl: number }>(`/water/total?date=${date}`),
      ]);
      setLogs(list);
      setTotal(t.totalMl);
    } catch (e: any) {
      setErr(e.message);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(amount: number) {
    await apiFetch("/water", {
      method: "POST",
      body: JSON.stringify({ date, amountMl: amount }),
    });
    await load();
  }

  async function remove(id: string) {
    await apiFetch(`/water/${id}`, { method: "DELETE" });
    await load();
  }

  const pct = Math.min(100, (total / GOAL) * 100);

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">Water</h1>
          <input type="date" className="input max-w-xs"
            value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Today's intake</p>
          <p className="text-4xl font-bold">{total} <span className="text-base text-slate-500">/ {GOAL} ml</span></p>
          <div className="w-full bg-slate-100 rounded-full h-3 mt-3 overflow-hidden">
            <div className="bg-sky-500 h-3" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex gap-2 mt-4 flex-wrap">
            {QUICK_AMOUNTS.map((a) => (
              <button key={a} onClick={() => add(a)} className="btn-secondary">
                +{a} ml
              </button>
            ))}
          </div>
        </div>
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <div className="card">
          <h3 className="font-semibold mb-2">Log</h3>
          {logs.length === 0 && <p className="text-sm text-slate-400">No logs yet.</p>}
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l.id} className="py-2 flex justify-between items-center">
                <span>{l.amountMl} ml</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    {new Date(l.loggedAt).toLocaleTimeString()}
                  </span>
                  <button onClick={() => remove(l.id)}
                    className="text-xs text-red-600 hover:underline">
                    delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AppShell>
  );
}
