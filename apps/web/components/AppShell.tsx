"use client";
import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/food", label: "Food" },
  { href: "/water", label: "Water" },
  { href: "/steps", label: "Steps" },
  { href: "/diet-plans", label: "Diet Plans" },
  { href: "/progress", label: "Progress" },
  { href: "/reminders", label: "Reminders" },
  { href: "/settings", label: "Settings" },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { me, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!me) {
      router.replace("/login");
      return;
    }
    if (!me.profile && pathname !== "/onboarding") {
      router.replace("/onboarding");
    }
  }, [me, loading, router, pathname]);

  if (loading || !me) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold text-brand-700">TrimTrack</Link>
          <nav className="flex items-center gap-1 overflow-x-auto">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${
                  pathname === n.href
                    ? "bg-brand-100 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {n.label}
              </Link>
            ))}
            <button onClick={logout} className="ml-2 text-sm text-slate-500 hover:text-slate-800">
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
