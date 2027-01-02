import type { ReactNode } from "react";
import { WorkspaceMotion } from "./WorkspaceMotion";

export function WorkspaceHero({ title, description, children, compact = false }: {
  title: string;
  description: string;
  children?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className={compact ? "work-hero work-hero-compact" : "work-hero"} aria-labelledby="workspace-heading">
      <WorkspaceMotion />
      <div className="work-hero-copy">
        <h1 id="workspace-heading">{title}</h1>
        <p>{description}</p>
        {children && <div className="work-hero-actions">{children}</div>}
      </div>
    </section>
  );
}
