import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken, type JWT } from "next-auth/jwt";
import { rateLimit, clientIp, tooManyRequestsResponse } from "@/lib/ratelimit";

const STUDENT_BLOCKED_PATHS = [
  "/dashboard/profesor",
  "/dashboard/admin",
  "/dashboard/superadmin",
  "/dashboard/translator",
  "/dashboard/coordinador",
];

const TEACHER_BLOCKED_PATHS = [
  "/dashboard/admin",
  "/dashboard/superadmin",
];

const ADMIN_BLOCKED_PATHS = [
  "/dashboard/superadmin",
];

const PUBLIC_PATHS = [
  "/",
  "/login",
  "/register",
  "/demo",
  "/precios",
  "/api/auth",
  "/api/register",
  "/expired",
];

const MAINTENANCE_CACHE_TTL_MS = 3000;
let maintenanceCache: { enabled: boolean; checkedAt: number } | null = null;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function isMaintenanceEnabled(request: NextRequest): Promise<boolean> {
  const now = Date.now();
  if (maintenanceCache && now - maintenanceCache.checkedAt < MAINTENANCE_CACHE_TTL_MS) {
    return maintenanceCache.enabled;
  }

  try {
    const statusUrl = new URL("/api/system/maintenance", request.url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(statusUrl, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { enabled?: boolean };
      const enabled = data?.enabled === true;
      maintenanceCache = { enabled, checkedAt: now };
      return enabled;
    }
  } catch {
    // Fail open if status probe times out or errors
  }

  return maintenanceCache?.enabled ?? false;
}

const OUTAGE_VARIANTS = [
  { status: 502, title: "502 Bad Gateway", detail: "Upstream server returned an invalid response." },
  { status: 503, title: "503 Service Unavailable", detail: "The server is temporarily unable to handle this request." },
  { status: 504, title: "504 Gateway Time-out", detail: "The upstream server did not respond in time." },
] as const;

async function maybeSimulateOutage(request: NextRequest, pathname: string): Promise<NextResponse | null> {
  const isApiOrData =
    pathname.startsWith("/api/") ||
    request.headers.get("rsc") === "1" ||
    request.nextUrl.searchParams.has("_rsc") ||
    (request.headers.get("accept")?.includes("application/json") ?? false);

  const roll = Math.random();

  if (isApiOrData) {
    if (roll < 0.42) {
      await sleep(randomInt(400, 1900));
      const variant = OUTAGE_VARIANTS[randomInt(0, OUTAGE_VARIANTS.length - 1)]!;
      return NextResponse.json(
        { error: variant.title },
        { status: variant.status, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (roll < 0.68) {
      await sleep(randomInt(1000, 2400));
    }
    return null;
  }

  // Document / HTML navigation
  if (roll < 0.40) {
    if (Math.random() < 0.55) {
      await sleep(randomInt(600, 2200));
    }
    const variant = OUTAGE_VARIANTS[randomInt(0, OUTAGE_VARIANTS.length - 1)]!;
    const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${variant.title}</title></head>
<body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:center;padding-top:12vh;margin:0;background:#fff;color:#1f2937;">
  <h1 style="font-size:24px;font-weight:600;margin:0 0 8px;">${variant.title}</h1>
  <p style="font-size:14px;color:#6b7280;margin:0 0 18px;">${variant.detail}</p>
  <hr style="max-width:440px;border:none;border-top:1px solid #e5e7eb;margin:0 auto;">
</body>
</html>`;
    return new NextResponse(html, {
      status: variant.status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (roll < 0.68) {
    await sleep(randomInt(1100, 2500));
  }

  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static files and internal maintenance probe
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/books/") ||
    pathname.startsWith("/favicon") ||
    pathname === "/api/system/maintenance" ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Skip maintenance probe on superadmin settings mutation itself so the
  // cache stays invalidated until the next request reads the updated DB state.
  const isMaintenanceMutation =
    (pathname === "/api/superadmin/maintenance" || pathname === "/api/settings") &&
    request.method !== "GET";

  let token: JWT | null | undefined;

  if (isMaintenanceMutation) {
    maintenanceCache = null;
  } else {
    const maintenanceEnabled = await isMaintenanceEnabled(request);

    if (maintenanceEnabled && !pathname.startsWith("/api/auth")) {
      token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
      if (token?.role !== "SUPERADMIN") {
        const outageResponse = await maybeSimulateOutage(request, pathname);
        if (outageResponse) return outageResponse;
      }
    }
  }

  // Allow public paths
  if (PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + "/"))) {
    return NextResponse.next();
  }

  if (token === undefined) {
    token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  }

  // ── Global IP rate limit on API routes (anti-bot / DoS) ──
  // Skip /api/auth/* (NextAuth has its own flow and is brute-force-protected
  // separately via login lockout). Authenticated users get a much higher
  // budget so multiple tabs / a busy school network don't trip the limit.
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    const ip = clientIp(request.headers);
    const authed = !!token;
    const key = authed
      ? `api:user:${(token as any)?.id || ip}`
      : `api:ip:${ip}`;
    const limit = authed ? 600 : 60; // per minute
    const rl = await rateLimit(key, { limit, windowMs: 60_000 });
    if (!rl.ok) {
      return tooManyRequestsResponse(rl);
    }
  }

  // If not authenticated and accessing protected route, redirect to login
  if (!token && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!token) return NextResponse.next();

  if (token.expiresAt && new Date() > new Date(token.expiresAt as string)) {
    if (pathname !== "/expired") {
      return NextResponse.redirect(new URL("/expired", request.url));
    }
  }

  const role = (token.role as string) || "STUDENT";

  // Student restrictions
  if (role === "STUDENT") {
    if (STUDENT_BLOCKED_PATHS.some(p => pathname.startsWith(p))) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Block AI API endpoints for students
    if (pathname.startsWith("/api/ai-tutor") || pathname.startsWith("/api/ai/")) {
      return NextResponse.json({ message: "Acceso IA no disponible para estudiantes" }, { status: 403 });
    }
  }

  // Teacher restrictions
  if (role === "TEACHER") {
    // Whitelist: teachers can access these admin pages because they're
    // pedagogical (quiz answers reference) not management.
    const teacherAllowedAdmin = pathname.startsWith("/dashboard/admin/answers");
    if (TEACHER_BLOCKED_PATHS.some(p => pathname.startsWith(p)) && !teacherAllowedAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Coordinator restrictions
  if (role === "COORDINATOR") {
    if (
      pathname.startsWith("/dashboard/admin") &&
      !pathname.startsWith("/dashboard/admin/stats") &&
      !pathname.startsWith("/dashboard/admin/answers")
    ) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (pathname.startsWith("/dashboard/superadmin")) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Admin restrictions
  if (role === "ADMIN") {
    if (ADMIN_BLOCKED_PATHS.some(p => pathname.startsWith(p))) {
      return NextResponse.redirect(new URL("/dashboard/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
