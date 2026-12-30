import { useState } from "react";
import { AudioLines, LogOut } from "lucide-react";
import { signOut } from "firebase/auth";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { auth } from "../firebaseAuth";

export default function DashboardHeader() {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await signOut(auth);
    } catch {
      setError("Could not sign out. Try again.");
      setWorking(false);
    }
  }

  return (
    <header className="landing-header">
      <div className="landing-wrap landing-nav">
        <Link to="/" className="landing-brand"><span className="landing-brand-mark"><AudioLines size={20} aria-hidden="true" /></span>CareerFlow</Link>
        <div className="landing-nav-actions">
          <ThemeToggle />
          <Button type="button" variant="ghost" onClick={logout} disabled={working} className="gap-2 whitespace-nowrap">
            <LogOut size={16} aria-hidden="true" />{working ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
      {error && <p role="alert" className="landing-wrap pb-3 text-sm">{error}</p>}
    </header>
  );
}
