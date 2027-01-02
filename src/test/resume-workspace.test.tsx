import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResumeProvider } from "@/lib/resume-context";
import { ThemeProvider } from "@/lib/theme-context";
import ResumeBuilder from "@/pages/ResumeBuilder";
import ResumeBuilderHome from "@/pages/resumebuilderhome";
import Dashboard from "@/pages/Dashboard";

vi.mock("@/firebaseAuth", () => ({ auth: {} }));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.removeItem("careerflow-theme");
});

function openWorkspace(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/resume-builder" element={<ResumeBuilderHome />} />
          <Route path="/resume-builder/builder" element={<ResumeProvider><ResumeBuilder /></ResumeProvider>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("resume workspace", () => {
  it("carries the theme from the dashboard into the gallery and the editor", () => {
    openWorkspace("/dashboard");
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    fireEvent.click(screen.getByRole("link", { name: "Resume builder" }));
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "Open the editor" }));
    expect(document.documentElement).toHaveClass("dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    fireEvent.click(screen.getByRole("link", { name: "Dashboard" }));
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  });

  it("applies the template selected from the gallery when opening the editor", () => {
    openWorkspace("/resume-builder");
    fireEvent.click(screen.getByRole("link", { name: /Minimalist/ }));
    expect(screen.getByRole("heading", { name: "Resume editor" })).toBeInTheDocument();
    expect(screen.getByText(/Minimalist template/)).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Workspace" })).getByRole("link", { name: "Resume builder" }))
      .toHaveAttribute("aria-current", "page");
  });

  it("lets users revisit steps and requires reselecting a degree when the field changes", () => {
    openWorkspace("/resume-builder/builder");
    const steps = within(screen.getByRole("navigation", { name: "Resume sections" }));
    expect(steps.getByRole("button", { name: "Degree" })).toBeDisabled();
    fireEvent.click(screen.getByTestId("card-stream-science"));
    fireEvent.click(screen.getByTestId("button-next-stream"));
    expect(steps.getByRole("button", { name: "Degree" })).toHaveAttribute("aria-current", "step");
    fireEvent.click(steps.getByRole("button", { name: "Education field" }));
    fireEvent.click(screen.getByTestId("card-stream-science"));
    expect(steps.getByRole("button", { name: "Degree" })).toBeEnabled();
    fireEvent.click(screen.getByTestId("card-stream-commerce"));
    expect(steps.getByRole("button", { name: "Degree" })).toBeDisabled();
  });
});
