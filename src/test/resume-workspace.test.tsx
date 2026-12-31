import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { ResumeProvider } from "@/lib/resume-context";
import { ThemeProvider } from "@/lib/theme-context";
import ResumeBuilder from "@/pages/ResumeBuilder";
import ResumeBuilderHome from "@/pages/resumebuilderhome";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

function openWorkspace(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/resume-builder" element={<ResumeBuilderHome />} />
          <Route path="/resume-builder/builder" element={<ResumeProvider><ResumeBuilder /></ResumeProvider>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("resume workspace", () => {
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
