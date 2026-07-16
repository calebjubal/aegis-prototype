import type { Metadata } from "next";
import AegisDashboard from "./components/AegisDashboard";

export const metadata: Metadata = {
  title: "AEGIS Command Center",
  description: "Correlated cyber, fraud and quantum-risk intelligence for banking security operations.",
};

export default function Home() {
  return <AegisDashboard />;
}
