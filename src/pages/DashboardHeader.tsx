import { useState } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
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
    <>
      <WorkspaceHeader actions={(
          <Button type="button" variant="ghost" onClick={logout} disabled={working} className="work-signout gap-2 whitespace-nowrap">
            <LogOut size={16} aria-hidden="true" />{working ? "Signing out…" : "Sign out"}
          </Button>
      )} />
      {error && <p role="alert" className="work-wrap py-2 text-sm">{error}</p>}
    </>
  );
}
