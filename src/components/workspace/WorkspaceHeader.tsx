import type { ReactNode } from "react";
import { MountainSnow, FileText, LayoutGrid, Mic } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./workspace.css";

const destinations = [
  { path: "/dashboard", name: "Dashboard", icon: LayoutGrid },
  { path: "/resume-builder", name: "Resume builder", icon: FileText },
  { path: "/career-assistant", name: "Sancara", icon: Mic },
];

export function WorkspaceHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="work-header">
      <div className="work-header-inner">
        <Link to="/" className="work-brand">
          <span className="work-brand-mark"><MountainSnow size={21} strokeWidth={2.2} aria-hidden="true" /></span>
          <span>CareerFlow</span>
        </Link>
        <nav className="work-nav" aria-label="Workspace">
          {destinations.map(({ path, name, icon: Icon }) => (
            <NavLink key={path} to={path}>
              <Icon aria-hidden="true" size={16} strokeWidth={1.8} />{name}
            </NavLink>
          ))}
        </nav>
        <div className="work-header-actions"><ThemeToggle />{actions}</div>
      </div>
    </header>
  );
}
