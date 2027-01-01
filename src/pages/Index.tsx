import { ArrowDown, ArrowRight, AudioLines, ChevronDown, Menu, Mic, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SancaraMark } from "@/components/chat/SancaraMark";
import "./landing.css";

const questions = [
  ["Can I try the assistant without signing in?", "Yes. You can chat, use voice on a supported browser, and export the current conversation. Sign in to revisit saved chats later."],
  ["Can I take my time while speaking?", "Yes. Sancara waits for a pause after speech ends. Turn off Auto-send to keep speaking until you choose Send now."],
  ["How do I save my resume?", "Go to the final preview and choose Export PDF, then select Save as PDF in your browser's print dialog."],
  ["What if my browser cannot use the microphone?", "You can use the same assistant by typing. Voice requires microphone permission and browser support for speech recognition."],
];

function ResumePreview() {
  return (
    <div className="paper-stack" aria-hidden="true">
      <div className="paper-back" />
      <div className="paper-front">
        <b>Maya Patel</b>
        Product Designer
        <strong>Experience</strong>
        <div>Designer · Studio North</div>
        <p>Redesigned the mobile checkout and reduced the number of steps from seven to four.</p>
        <strong>Selected project</strong>
        <div>Transit for everyone</div>
        <p>Tested a new route planner with commuters who use screen readers.</p>
        <strong>Skills</strong>
        Research, prototyping, accessibility
      </div>
    </div>
  );
}

export default function Index() {
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);

  // Older browsers get one entrance per chapter without a scroll handler.
  useEffect(() => {
    if (!main.current || typeof IntersectionObserver === "undefined" ||
        window.CSS?.supports?.("animation-timeline: view()")) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
    main.current.querySelectorAll(".landing-chapter").forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing" data-paused={paused || undefined}>
      <a href="#main" className="landing-skip">Skip to content</a>
      <header className="landing-header" onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          menu.current?.focus();
        }
      }} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <div className="landing-wrap landing-nav">
          <Link to="/" className="landing-brand">
            <span><AudioLines size={22} aria-hidden="true" /></span>CareerFlow
          </Link>
          <button type="button" className="landing-menu" aria-label="Navigation menu" ref={menu}
            aria-controls="landing-links" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
          <nav id="landing-links" aria-label="Main navigation" data-open={open} onClick={() => setOpen(false)}>
            <a href="#features">Sancara AI</a>
            <a href="#how-it-works">Resume builder</a>
            <a href="#explore">Opportunities</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="landing-nav-actions">
            <ThemeToggle />
            <Link to="/login" className="landing-button">Sign in <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>

      <main id="main" ref={main}>
        <section className="landing-hero" aria-labelledby="landing-title">
          <img className="landing-scene" src="/career-horizon.webp" width={1672} height={941} alt="" fetchPriority="high" />
          <div className="landing-wrap">
            <div className="hero-words">
              <h1 id="landing-title">Find your next <em>career move.</em></h1>
              <p>Practice interviews with an AI coach, build your resume, and discover jobs that fit your skills.</p>
              <div className="landing-actions">
                <Link to="/career-assistant" className="landing-button">
                  <Mic size={18} /> Talk to Sancara
                </Link>
                <Link to="/resume-builder/builder" className="landing-button outline-button">
                  Build my resume <ArrowRight size={17} />
                </Link>
              </div>
            </div>
          </div>
          <div className="landing-wrap landing-scroll">
            <a href="#features"><ArrowDown size={16} />Scroll to explore</a>
            <button onClick={() => setPaused(!paused)} aria-label={paused ? "Enable page motion" : "Disable page motion"}>
              {paused ? <Play size={16} /> : <Pause size={16} />}
            </button>
          </div>
        </section>

        <section id="features" className="landing-chapter voice-chapter">
          <div className="landing-wrap">
            <div className="chapter-copy">
              <span>01 / Sancara AI</span>
              <h2>Practice <em>out loud.</em></h2>
              <p>Tell Sancara the role you want. Try a mock interview by voice or text, get feedback, and take another run at the hardest question.</p>
              <Link to="/career-assistant" className="landing-button">Start practicing <ArrowRight size={17} /></Link>
            </div>
            <div className="voice-demo">
              <SancaraMark suspended={paused} />
              <blockquote>“Tell me about a time you had to make a decision with limited information.”</blockquote>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-chapter paper-chapter">
          <div className="landing-wrap">
            <div className="chapter-copy">
              <span>02 / Resume builder</span>
              <h2>Make your <em>work count.</em></h2>
              <p>Choose a template, highlight what changed because of your work, and preview the result before saving a PDF.</p>
              <Link to="/resume-builder/builder" className="landing-button">Build my resume <ArrowRight size={17} /></Link>
            </div>
            <ResumePreview />
          </div>
        </section>

        <section id="explore" className="landing-chapter city-chapter">
          <img className="landing-scene" src="/career-city.webp" width={1672} height={941} alt="" loading="lazy" />
          <div className="landing-wrap">
            <div className="chapter-copy">
              <span>03 / Opportunities</span>
              <h2>See what’s <em>out there.</em></h2>
              <p>Explore jobs and courses, find a mentor, or compare your resume with a job description.</p>
              <Link to="/dashboard" className="landing-button">Open dashboard <ArrowRight size={17} /></Link>
            </div>
          </div>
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
