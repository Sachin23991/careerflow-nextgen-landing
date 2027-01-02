import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "@/lib/theme-context";
import { themes, type ThemeName } from "@/lib/theme-config";

function ThemeControls() {
  const { currentTheme, isTransitioning, setTheme } = useTheme();
  return (
    <>
      <output aria-label="Current theme">{currentTheme}</output>
      <output aria-label="Theme transition">{String(isTransitioning)}</output>
      <button onClick={() => setTheme("apple-green")}>Green</button>
      <button onClick={() => setTheme("apple-dark")}>Dark</button>
      <button onClick={() => setTheme("apple-orange")}>Orange</button>
    </>
  );
}

const currentTheme = () => screen.getByLabelText("Current theme");
const transition = () => screen.getByLabelText("Theme transition");
const switchTo = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const advance = (milliseconds: number) => act(() => { vi.advanceTimersByTime(milliseconds); });

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  document.documentElement.style.cssText = "";
  document.documentElement.classList.remove("dark");
  document.body.className = "";
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("theme updates", () => {
  it("syncs the shared surfaces when another tab changes the theme", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    localStorage.setItem("careerflow-theme", "apple-dark");
    fireEvent(window, new StorageEvent("storage", { key: "careerflow-theme" }));
    const root = document.documentElement;
    expect(root).toHaveClass("dark");
    expect(root.style.getPropertyValue("--card")).toBe(themes["apple-dark"].colors.card);
    expect(root.style.getPropertyValue("--muted-foreground")).toBe(themes["apple-dark"].colors.mutedForeground);
    localStorage.removeItem("careerflow-theme");
    fireEvent(window, new StorageEvent("storage", { key: "careerflow-theme" }));
    expect(root).not.toHaveClass("dark");
    expect(root.style.getPropertyValue("--card")).toBe(themes["apple-light"].colors.card);
  });

  it("applies the colors immediately and completes the transition after 300ms", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    switchTo("Green");
    expect(currentTheme()).toHaveTextContent("apple-green");
    expect(document.documentElement.style.getPropertyValue("--primary")).toBe(themes["apple-green"].colors.primary);
    advance(299);
    expect(transition()).toHaveTextContent("true");
    advance(1);
    expect(transition()).toHaveTextContent("false");
  });

  it("keeps the most recent transition active through rapid changes", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    switchTo("Green");
    advance(250);
    switchTo("Dark");
    advance(50);
    expect(transition()).toHaveTextContent("true");
    switchTo("Orange");
    advance(300);
    expect(currentTheme()).toHaveTextContent("apple-orange");
    expect(transition()).toHaveTextContent("false");
  });

  it("keeps the dark class in sync when switching between dark and light themes", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    switchTo("Dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.body).toHaveClass("theme-apple-dark");
    switchTo("Green");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.body).not.toHaveClass("theme-apple-dark");
    expect(document.body).toHaveClass("theme-apple-green");
  });

  it("applies the stored CSS tokens for every theme", () => {
    for (const name of Object.keys(themes) as ThemeName[]) {
      localStorage.setItem("careerflow-theme", name);
      const view = render(<ThemeProvider><ThemeControls /></ThemeProvider>);
      const style = document.documentElement.style;
      const { colors } = themes[name];
      expect(style.getPropertyValue("--background")).toBe(colors.background);
      expect(style.getPropertyValue("--foreground")).toBe(colors.foreground);
      expect(style.getPropertyValue("--primary")).toBe(colors.primary);
      expect(style.getPropertyValue("--accent")).toBe(colors.accent);
      expect(document.body).toHaveClass("theme-" + name);
      view.unmount();
    }
  });

  it("cancels the pending transition when the provider unmounts", () => {
    const schedule = vi.spyOn(globalThis, "setTimeout");
    const cancel = vi.spyOn(globalThis, "clearTimeout");
    const view = render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    switchTo("Green");
    const index = schedule.mock.calls.findIndex(([, delay]) => delay === 300);
    expect(index).toBeGreaterThanOrEqual(0);
    const timer = schedule.mock.results[index].value;
    view.unmount();
    expect(cancel).toHaveBeenCalledWith(timer);
  });
});
