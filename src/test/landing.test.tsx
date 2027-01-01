import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/lib/theme-context";
import Index from "@/pages/Index";
import CareerAssistant from "@/pages/CareerAssistant";

vi.mock("@/firebaseAuth", () => ({ auth: {} }));
vi.mock("firebase/auth", () => ({ onAuthStateChanged: () => () => {} }));

function openHome() {
  return render(
    <ThemeProvider storageKey="test-landing-theme">
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/career-assistant" element={<CareerAssistant />} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.removeItem("test-landing-theme");
});

describe("CareerFlow homepage", () => {
  it("uses the saved scene and switches back to the original sunrise", () => {
    localStorage.setItem("test-landing-theme", "apple-dark");
    const { container } = openHome();
    const scene = container.querySelector(".landing-hero img");
    expect(scene).toHaveAttribute("src", "/career-moonrise.webp");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(scene).toHaveAttribute("src", "/career-horizon.webp");
    expect(screen.getByRole("link", { name: "View templates" })).toHaveAttribute("href", "/resume-builder#templates");
  });

  it("cycles through prompts and hands off an unsent draft that clears on new chat", () => {
    openHome();
    const previous = screen.getByRole("button", { name: "Previous question" });
    const next = screen.getByRole("button", { name: "Next question" });
    const original = screen.getByRole("blockquote").textContent;
    fireEvent.click(previous);
    expect(screen.getByRole("blockquote").textContent).not.toEqual(original);
    fireEvent.click(next);
    expect(screen.getByRole("blockquote").textContent).toEqual(original);
    fireEvent.click(next);
    const selected = screen.getByRole("blockquote").textContent;
    fireEvent.click(screen.getByRole("link", { name: "Practice this question" }));
    expect(screen.getByRole<HTMLTextAreaElement>("textbox").value).toContain(selected);
    expect(screen.queryByRole("article")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "New chat" }));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("closes navigation from outside and lets readers turn off page motion", () => {
    const { container } = openHome();
    const toggle = screen.getByRole("button", { name: "Navigation menu" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(screen.getByRole("main"));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "Disable page motion" }));
    expect(container.querySelector(".landing")).toHaveAttribute("data-paused", "true");
    fireEvent.click(screen.getByRole("button", { name: "Enable page motion" }));
    expect(container.querySelector(".landing")).not.toHaveAttribute("data-paused");
  });
});
