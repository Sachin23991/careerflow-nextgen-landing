import { ArrowRight, AudioLines, BriefcaseBusiness, ChevronDown, FileText, Mic } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./landing.css";

const tools = [
  { title: "Career assistant", description: "Practice interview answers, explore career options, or talk through your next move with Sancara.", label: "Talk to Sancara", to: "/career-assistant", icon: Mic },
  { title: "Resume builder", description: "Turn your experience into a tailored resume. Choose a template, review your draft, and save a PDF.", label: "Build a resume", to: "/resume-builder/builder", icon: FileText },
  { title: "Opportunity explorer", description: "Search for jobs and courses, compare a resume with a job description, or find scholarship and mentor directories.", label: "Open dashboard", to: "/dashboard", icon: BriefcaseBusiness },
];

const questions = [
  ["Can I try the assistant without signing in?", "Yes. You can chat, use voice on a supported browser, and export the current conversation. Sign in to revisit saved chats later."],
  ["Can I take my time while speaking?", "Yes. Sancara waits for a pause after speech ends. Turn off Auto-send to keep speaking until you choose Send now."],
  ["How do I save my resume?", "Go to the final preview and choose Export PDF, then select Save as PDF in your browser's print dialog."],
  ["What if my browser cannot use the microphone?", "You can use the same assistant by typing. Voice requires microphone permission and browser support for speech recognition."],
];

export default function Index() {
  return (
    <div className="landing">
      <a href="#main" className="landing-skip">Skip to content</a>
      <header className="landing-header">
        <div className="landing-wrap landing-nav">
          <Link to="/" className="landing-brand">
            <span className="landing-brand-mark"><AudioLines size={20} aria-hidden="true" /></span>
            CareerFlow
          </Link>
          <nav aria-label="Main navigation" className="landing-nav-links">
            <a href="#features">Tools</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="landing-nav-actions">
            <ThemeToggle />
            <Link to="/login" className="landing-nav-signin">Sign in <ArrowRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="landing-wrap landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <h1 id="landing-title">Take the next step <em>in your career.</em></h1>
            <p>Practice out loud, build a resume that tells your story, and find opportunities worth pursuing.</p>
            <div className="landing-actions">
              <Link to="/career-assistant" className="landing-button landing-button-primary">
                <Mic size={19} aria-hidden="true" /> Open Career Assistant
              </Link>
              <Link to="/resume-builder/builder" className="landing-button landing-button-secondary">
                Build my resume <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="landing-hero-visual">
            <img
              src="/career-coaching.webp"
              srcSet="/career-coaching-mobile.webp 600w, /career-coaching.webp 1100w"
              sizes="(max-width: 760px) calc(100vw - 36px), 580px"
              width={1100}
              height={825}
              alt="A woman wearing an earbud prepares for an interview at her desk."
              fetchPriority="high"
            />
            <div className="landing-hero-caption">
              <AudioLines size={21} aria-hidden="true" />
              <span><strong>Practice an interview</strong><br />Talk through your answer with Sancara</span>
            </div>
          </div>
        </section>

        <section className="landing-section landing-tools" id="features" aria-labelledby="tools-title">
          <div className="landing-wrap">
            <h2 id="tools-title">What are you working on?</h2>
            <div className="landing-grid">
              {tools.map(({ title, description, label, to, icon: Icon }) => (
                <article className="landing-card" key={to}>
                  <Icon size={23} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <Link to={to}>{label} <ArrowRight size={16} aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-wrap landing-section landing-practice" id="how-it-works" aria-labelledby="practice-title">
          <div>
            <h2 id="practice-title">A conversation you can practice at your own pace.</h2>
            <p>Start with a role or a question. Sancara can ask follow-ups, give feedback, and help you find a stronger answer.</p>
            <Link to="/career-assistant" className="landing-button landing-button-primary">Start practicing <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <figure className="landing-example">
            <figcaption>Example interview prompt</figcaption>
            <blockquote>“Tell me about a time you solved a problem with limited information.”</blockquote>
          </figure>
        </section>

        <section id="faq" className="landing-wrap landing-section landing-faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Common questions</h2>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-wrap">
          <Link to="/" className="landing-brand">CareerFlow</Link>
          <Link to="/career-assistant">Career assistant</Link>
          <Link to="/resume-builder">Resume builder</Link>
          <Link to="/login">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
