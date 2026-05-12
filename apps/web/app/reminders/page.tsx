"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

interface Reminder {
  id: string;
  type: string;
  timeOfDay: string;
  enabled: boolean;
}

const TYPES = ["WATER", "BREAKFAST", "LUNCH", "DINNER", "SNACK"];

export default function RemindersPage() {
  const [items, setItems] = useState<Reminder[]>([]);
  const [form, setForm] = useState({ type: "WATER", timeOfDay: "08:00" });
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      setItems(await apiFetch<Reminder[]>("/reminders"));
    } catch (e: any) {
      setErr(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await apiFetch("/reminders", {
        method: "POST",
        body: JSON.stringify({ ...form, enabled: true }),
      });
      await load();
    } catch (e: any) {
      setErr(e.message);
    }
  }

  async function toggle(r: Reminder) {
    await apiFetch(`/reminders/${r.id}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled: !r.enabled }),
    });
    await load();
  }

  async function remove(id: string) {
    await apiFetch(`/reminders/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <AppShell>
      <h1 className="text-2xl font-bold mb-4">Reminders</h1>
      <p className="text-sm text-slate-500 mb-4">
        Reminders are stored here. A background notification worker will deliver them in a future update.
      </p>
      <form onSubmit={add} className="card flex flex-wrap items-end gap-3 mb-4">
        <div>
          <label className="label">Type</label>
          <select className="input" value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}>
            {TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Time</label>
          <input type="time" className="input" value={form.timeOfDay}
            onChange={(e) => setForm({ ...form, timeOfDay: e.target.value })} />
        </div>
        <button className="btn-primary">Add</button>
      </form>
      {err && <div className="text-red-600 text-sm mb-3">{err}</div>}
      <div className="card">
        {items.length === 0 && (
          <p className="text-sm text-slate-400">No reminders yet.</p>
        )}
        <ul className="divide-y divide-slate-100">
          {items.map((r) => (
            <li key={r.id} className="py-2 flex justify-between items-center">
              <div>
                <p className="font-medium">{r.type}</p>
                <p className="text-sm text-slate-500">{r.timeOfDay}</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => toggle(r)}
                  className={r.enabled ? "btn-primary" : "btn-secondary"}>
                  {r.enabled ? "Enabled" : "Disabled"}
                </button>
                <button onClick={() => remove(r.id)}
                  className="text-xs text-red-600 hover:underline">
                  delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
