import { Component, lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { ResumeProvider } from "@/lib/resume-context";
import { ThemeProvider, useTheme } from "@/lib/theme-context";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const CareerAssistant = lazy(() => import("./pages/CareerAssistant"));
const AuthWrapper = lazy(() => import("./components/AuthWrapper").then((module) => ({ default: module.AuthWrapper })));
const AuthContainer = lazy(() => import("./pages/AuthContainer"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ResumeBuilder = lazy(() => import("./pages/ResumeBuilder"));
const ResumeBuilderHome = lazy(() => import("./pages/resumebuilderhome"));

class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="mx-auto max-w-xl space-y-4 px-6 py-16">
        <h1 className="text-2xl font-semibold">This page could not load</h1>
        <button type="button" className="mr-4 underline" onClick={() => window.location.reload()}>Try again</button>
        <a href="/" className="underline">Return to CareerFlow</a>
      </main>
    );
  }
}

function RoutedPages() {
  const { pathname } = useLocation();
  return (
    <PageBoundary key={pathname}>
      <Suspense fallback={<p role="status" className="mx-auto max-w-5xl px-6 py-12 text-muted-foreground">Loading page…</p>}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/career-assistant" element={<CareerAssistant />} />
          <Route path="/resume-builder" element={<ResumeBuilderHome />} />
          <Route path="/resume-builder/builder" element={<ResumeProvider><ResumeBuilder /></ResumeProvider>} />
          <Route path="/login" element={<AuthContainer initialView="login" />} />
          <Route path="/signup" element={<AuthContainer initialView="signup" />} />
          <Route path="/auth" element={<AuthContainer initialView="login" />} />
          <Route path="/dashboard" element={<AuthWrapper>{() => <Dashboard />}</AuthWrapper>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </PageBoundary>
  );
}

function AppToasts() {
  const { isDark } = useTheme();
  return <Toaster theme={isDark ? "dark" : "light"} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <RoutedPages />
        <AppToasts />
      </BrowserRouter>
    </ThemeProvider>
  );
}
