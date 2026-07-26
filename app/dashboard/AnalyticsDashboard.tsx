"use client";

import { useEffect, useMemo, useState } from "react";

type NamedMetric = { visits: number };
type Analytics = {
  totals: { visits: number; visitors: number; bandwidth: number };
  hourly: Array<NamedMetric & { hour: string }>;
  countries: Array<NamedMetric & { country: string }>;
  devices: Array<NamedMetric & { device: string }>;
  paths: Array<NamedMetric & { path: string }>;
  recent: Array<{
    maskedIp: string; country: string; city: string | null; path: string;
    device: string; estimatedBytes: number; accessedAt: number;
  }>;
  generatedAt: number;
};

const bytes = (value: number) => {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(2)} GB`;
};

export function AnalyticsDashboard() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/analytics", { cache: "no-store" });
        if (!response.ok) throw new Error(`Analytics request failed: ${response.status}`);
        const analytics = await response.json() as Analytics;
        if (active) { setData(analytics); setError(""); }
      } catch {
        if (active) setError("Analytics are temporarily unavailable.");
      }
    };
    void load();
    const polling = window.setInterval(load, 30_000);
    return () => { active = false; window.clearInterval(polling); };
  }, []);

  const hours = useMemo(() => {
    const values = new Map(data?.hourly.map((item) => [item.hour, Number(item.visits)]) ?? []);
    return Array.from({ length: 24 }, (_, index) => {
      const date = new Date();
      date.setUTCMinutes(0, 0, 0);
      date.setUTCHours(date.getUTCHours() - (23 - index));
      const key = date.toISOString().slice(0, 13) + ":00:00Z";
      return { key, label: date.toLocaleTimeString([], { hour: "2-digit" }), visits: values.get(key) ?? 0 };
    });
  }, [data]);
  const maxHourly = Math.max(1, ...hours.map((item) => item.visits));

  return (
    <main className="analytics-page">
      <header className="analytics-header">
        <a className="brand" href="/"><span className="brand-mark">26</span><span>COPA / AR</span></a>
        <div><p>LIVE OPERATIONS</p><h1>Audience<br /><em>analytics.</em></h1></div>
        <a className="analytics-back" href="/">RETURN TO EXPERIENCE ↗</a>
      </header>

      {error && <div className="analytics-error">{error}</div>}
      <section className="metric-grid">
        <article><span>TOTAL VISITS</span><strong>{Number(data?.totals.visits ?? 0).toLocaleString()}</strong><small>ALL RECORDED LOADS</small></article>
        <article><span>UNIQUE VISITORS</span><strong>{Number(data?.totals.visitors ?? 0).toLocaleString()}</strong><small>ANONYMIZED NETWORK + DEVICE</small></article>
        <article><span>EST. BANDWIDTH</span><strong>{bytes(Number(data?.totals.bandwidth ?? 0))}</strong><small>BROWSER TRANSFER ESTIMATE</small></article>
        <article><span>LAST UPDATE</span><strong className="metric-time">{data ? new Date(data.generatedAt).toLocaleTimeString() : "—"}</strong><small>AUTO-REFRESHES EVERY 30S</small></article>
      </section>

      <section className="analytics-grid">
        <article className="analytics-panel traffic-panel">
          <div className="panel-heading"><div><span>TRAFFIC</span><h2>Visits by hour</h2></div><small>LAST 24 HOURS</small></div>
          <div className="hourly-chart">
            {hours.map((item, index) => (
              <div className="hour-column" key={item.key} title={`${item.label}: ${item.visits}`}>
                <b style={{ height: `${Math.max(item.visits ? 8 : 2, item.visits / maxHourly * 100)}%` }} />
                {index % 4 === 0 && <span>{item.label}</span>}
              </div>
            ))}
          </div>
        </article>

        <Breakdown title="Countries" subtitle="EDGE GEOLOCATION" rows={data?.countries.map((item) => [item.country || "XX", Number(item.visits)]) ?? []} />
        <Breakdown title="Devices" subtitle="USER-AGENT CATEGORY" rows={data?.devices.map((item) => [item.device, Number(item.visits)]) ?? []} />
        <Breakdown title="Top routes" subtitle="PAGE LOADS" rows={data?.paths.map((item) => [item.path, Number(item.visits)]) ?? []} />

        <article className="analytics-panel recent-panel">
          <div className="panel-heading"><div><span>ACTIVITY</span><h2>Recent visits</h2></div><small>IP ADDRESSES ARE MASKED</small></div>
          <div className="analytics-table-wrap">
            <table>
              <thead><tr><th>TIME</th><th>MASKED IP</th><th>LOCATION</th><th>DEVICE</th><th>ROUTE</th><th>BANDWIDTH</th></tr></thead>
              <tbody>
                {(data?.recent ?? []).map((visit, index) => (
                  <tr key={`${visit.accessedAt}-${index}`}>
                    <td>{new Date(visit.accessedAt).toLocaleString()}</td><td>{visit.maskedIp}</td>
                    <td>{[visit.city, visit.country].filter(Boolean).join(", ")}</td><td>{visit.device}</td>
                    <td>{visit.path}</td><td>{bytes(Number(visit.estimatedBytes))}</td>
                  </tr>
                ))}
                {!data?.recent.length && <tr><td colSpan={6}>No visits recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <footer className="analytics-note">
        <b>PRIVACY BY DESIGN</b>
        <span>Full IP addresses and complete user-agent strings are never stored. Bandwidth is estimated from browser performance data and may be lower when resources are cached.</span>
      </footer>
    </main>
  );
}

function Breakdown({ title, subtitle, rows }: { title: string; subtitle: string; rows: Array<[string, number]> }) {
  const max = Math.max(1, ...rows.map(([, value]) => value));
  return (
    <article className="analytics-panel breakdown-panel">
      <div className="panel-heading"><div><span>BREAKDOWN</span><h2>{title}</h2></div><small>{subtitle}</small></div>
      <div className="breakdown-list">
        {rows.slice(0, 8).map(([label, value]) => (
          <div key={label}><p><b>{label}</b><span>{value}</span></p><i><em style={{ width: `${value / max * 100}%` }} /></i></div>
        ))}
        {!rows.length && <p className="empty-state">Waiting for data…</p>}
      </div>
    </article>
  );
}
