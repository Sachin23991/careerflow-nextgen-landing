import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme-context";

export function ThemeToggle() {
  const { isDark, setTheme } = useTheme();
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <Button type="button" variant="ghost" size="icon" onClick={() => setTheme(isDark ? "apple-light" : "apple-dark")} aria-label={label} title={label} data-testid="button-theme-toggle">
      {isDark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
    </Button>
  );
}
