import type { ReactNode } from "react";

export function FeatureCard({ title, children }: { title: string; children: ReactNode }) {
  return <section className="card"><h2>{title}</h2><div>{children}</div></section>;
}
