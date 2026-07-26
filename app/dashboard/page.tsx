import type { Metadata } from "next";
import { AnalyticsDashboard } from "./AnalyticsDashboard";

export const metadata: Metadata = {
  title: "Analytics Dashboard — Copa AR",
  description: "Privacy-conscious visitor analytics for the Copa AR WebXR experience.",
};

export default function DashboardPage() {
  return <AnalyticsDashboard />;
}
