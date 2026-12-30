import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="landing flex min-h-screen items-center justify-center px-6">
      <div className="space-y-4 text-center">
        <h1>404</h1>
        <p>This CareerFlow page could not be found.</p>
        <Link to="/" className="landing-button landing-button-primary">Return home</Link>
      </div>
    </main>
  );
}
