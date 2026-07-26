/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

async function ensureAnalyticsSchema(db: D1Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_key TEXT NOT NULL,
      masked_ip TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'XX',
      city TEXT,
      path TEXT NOT NULL DEFAULT '/',
      device TEXT NOT NULL DEFAULT 'Other',
      browser_language TEXT,
      timezone TEXT,
      referrer_domain TEXT,
      estimated_bytes INTEGER NOT NULL DEFAULT 0,
      accessed_at INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS analytics_visits_accessed_at_idx ON analytics_visits(accessed_at)"),
    db.prepare("CREATE INDEX IF NOT EXISTS analytics_visits_country_idx ON analytics_visits(country)"),
    db.prepare("CREATE INDEX IF NOT EXISTS analytics_visits_visitor_key_idx ON analytics_visits(visitor_key)"),
  ]);
}

function maskIp(ip: string) {
  if (ip.includes(":")) return `${ip.split(":").slice(0, 4).join(":")}::`;
  const parts = ip.split(".");
  return parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}.0` : "masked";
}

async function visitorKey(ip: string, userAgent: string) {
  const bytes = new TextEncoder().encode(`${ip}|${userAgent}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).slice(0, 12).map((value) => value.toString(16).padStart(2, "0")).join("");
}

function deviceFromUserAgent(userAgent: string) {
  if (/Quest|Oculus/i.test(userAgent)) return "Meta Quest";
  if (/Mobile|Android|iPhone/i.test(userAgent)) return "Mobile";
  if (/Tablet|iPad/i.test(userAgent)) return "Tablet";
  return "Desktop";
}

async function analyticsResponse(request: Request, env: Env) {
  await ensureAnalyticsSchema(env.DB);
  if (request.method === "POST") {
    const payload = await request.json().catch(() => ({})) as Record<string, unknown>;
    const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const userAgent = request.headers.get("user-agent") ?? "";
    const cf = (request as Request & { cf?: Record<string, unknown> }).cf;
    const path = typeof payload.path === "string" && payload.path.startsWith("/") ? payload.path.slice(0, 160) : "/";
    const bytes = Math.max(0, Math.min(100_000_000, Number(payload.estimatedBytes) || 0));
    await env.DB.prepare(`INSERT INTO analytics_visits
      (visitor_key, masked_ip, country, city, path, device, browser_language, timezone, referrer_domain, estimated_bytes, accessed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(
        await visitorKey(ip, userAgent),
        maskIp(ip),
        String(cf?.country ?? "XX").slice(0, 3),
        String(cf?.city ?? "").slice(0, 80) || null,
        path,
        deviceFromUserAgent(userAgent),
        String(payload.browserLanguage ?? "").slice(0, 24) || null,
        String(payload.timezone ?? "").slice(0, 64) || null,
        String(payload.referrerDomain ?? "").slice(0, 120) || null,
        bytes,
        Date.now(),
      )
      .run();
    return Response.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  }

  if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const [totals, hourly, countries, devices, paths, recent] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS visits, COUNT(DISTINCT visitor_key) AS visitors,
      COALESCE(SUM(estimated_bytes), 0) AS bandwidth FROM analytics_visits`).first(),
    env.DB.prepare(`SELECT strftime('%Y-%m-%dT%H:00:00Z', accessed_at / 1000, 'unixepoch') AS hour,
      COUNT(*) AS visits FROM analytics_visits WHERE accessed_at >= ? GROUP BY hour ORDER BY hour`).bind(since).all(),
    env.DB.prepare("SELECT country, COUNT(*) AS visits FROM analytics_visits GROUP BY country ORDER BY visits DESC LIMIT 8").all(),
    env.DB.prepare("SELECT device, COUNT(*) AS visits FROM analytics_visits GROUP BY device ORDER BY visits DESC").all(),
    env.DB.prepare("SELECT path, COUNT(*) AS visits FROM analytics_visits GROUP BY path ORDER BY visits DESC LIMIT 8").all(),
    env.DB.prepare(`SELECT masked_ip AS maskedIp, country, city, path, device, estimated_bytes AS estimatedBytes,
      accessed_at AS accessedAt FROM analytics_visits ORDER BY accessed_at DESC LIMIT 20`).all(),
  ]);
  return Response.json({
    totals: totals ?? { visits: 0, visitors: 0, bandwidth: 0 },
    hourly: hourly.results,
    countries: countries.results,
    devices: devices.results,
    paths: paths.results,
    recent: recent.results,
    generatedAt: Date.now(),
  }, { headers: { "cache-control": "no-store" } });
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    if (url.pathname === "/api/analytics") {
      return analyticsResponse(request, env);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
