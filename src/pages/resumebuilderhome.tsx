import { ArrowRight, AudioLines, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./landing.css";

const templates = [
  ["Classic", "A traditional layout with clear sections and serif headings."],
  ["Modern", "A two-column layout with a sidebar for contact details and skills."],
  ["Minimalist", "A simple single-column layout with a restrained accent."],
  ["Visual", "A colored header and a prominent name and role."],
  ["ATS-friendly", "A plain, single-column layout for straightforward text extraction."],
];

export default function ResumeBuilderHome() {
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="landing-wrap landing-nav">
          <Link to="/" className="landing-brand"><span className="landing-brand-mark"><AudioLines size={20} aria-hidden="true" /></span>CareerFlow</Link>
          <div className="landing-nav-actions"><ThemeToggle /><Link className="landing-nav-signin" to="/dashboard">Dashboard</Link></div>
        </div>
      </header>
      <main>
        <section className="landing-wrap landing-hero">
          <div className="landing-hero-copy">
            <h1>Build a resume <em>you can tailor.</em></h1>
            <p>Add your experience, choose a layout, and export a clean document for your next application.</p>
            <div className="landing-actions">
              <Link className="landing-button landing-button-primary" to="/resume-builder/builder" data-testid="button-get-started"><FileText size={18} aria-hidden="true" /> Open resume builder</Link>
              <a className="landing-button landing-button-secondary" href="#templates" data-testid="button-view-templates">View templates <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <figure className="landing-example">
            <figcaption>Example profile</figcaption>
            <blockquote>Avery Patel</blockquote>
            <div className="mt-2 space-y-3 text-sm leading-relaxed">
              <p className="font-semibold">Product designer</p>
              <p>Designed an onboarding flow for first-time customers, using feedback from interviews and usability tests.</p>
              <p className="border-t border-[color:var(--line)] pt-3"><strong>Skills</strong><br />User research · Prototyping · Accessibility</p>
            </div>
          </figure>
        </section>
        <section id="templates" className="landing-section landing-tools">
          <div className="landing-wrap">
            <h2>Choose a layout for your resume</h2>
            <div className="landing-grid">
              {templates.map(([name, description]) => <article className="landing-card" key={name}><h3>{name}</h3><p>{description}</p></article>)}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
