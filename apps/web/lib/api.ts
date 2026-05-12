/**
 * TrimTrack API client.
 * - Sends cookies with every request (credentials: 'include').
 * - Reads the `csrf_token` cookie and echoes it in X-CSRF-Token on
 *   state-changing requests (double-submit cookie pattern).
 * - On 401, attempts one silent refresh, then retries.
 * - If refresh fails, redirects to /login (so an expired session
 *   doesn't leave the user stuck on a broken page).
 */
const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";
export const API_URL = `${API_BASE}/api/v1`;

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match?.split("=")[1];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

let refreshInFlight: Promise<boolean> | null = null;
async function tryRefresh(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const r = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      return r.ok;
    } catch {
      return false;
    } finally {
      setTimeout(() => {
        refreshInFlight = null;
      }, 0);
    }
  })();
  return refreshInFlight;
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login" ||
      window.location.pathname === "/register") return;
  // Use replace so the broken page isn't in history
  window.location.replace("/login");
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);

  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (isMutation) {
    const csrf = readCookie("csrf_token");
    if (csrf) headers.set("X-CSRF-Token", csrf);
  }

  const doFetch = () =>
    fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    });

  let res = await doFetch();
  // Auth-route 401s should NOT trigger refresh (login/register failing is expected)
  if (res.status === 401 && !path.startsWith("/auth/")) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      // refresh may have rotated the csrf cookie too
      if (isMutation) {
        const csrf = readCookie("csrf_token");
        if (csrf) headers.set("X-CSRF-Token", csrf);
      }
      res = await doFetch();
    } else {
      // Session is dead — bounce to login.
      redirectToLogin();
    }
  }

  if (!res.ok) {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = undefined;
    }
    const msg =
      (body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : null) ?? res.statusText;
    throw new ApiError(res.status, msg, body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
