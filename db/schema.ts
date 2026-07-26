import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const analyticsVisits = sqliteTable("analytics_visits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  visitorKey: text("visitor_key").notNull(),
  maskedIp: text("masked_ip").notNull(),
  country: text("country").notNull().default("XX"),
  city: text("city"),
  path: text("path").notNull().default("/"),
  device: text("device").notNull().default("Other"),
  browserLanguage: text("browser_language"),
  timezone: text("timezone"),
  referrerDomain: text("referrer_domain"),
  estimatedBytes: integer("estimated_bytes").notNull().default(0),
  accessedAt: integer("accessed_at", { mode: "number" }).notNull(),
}, (table) => [
  index("analytics_visits_accessed_at_idx").on(table.accessedAt),
  index("analytics_visits_country_idx").on(table.country),
  index("analytics_visits_visitor_key_idx").on(table.visitorKey),
]);
