import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, AudioLines, ChevronDown, Menu, Mic, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/lib/theme-context";
import { SancaraMark } from "@/components/chat/SancaraMark";
import "./landing.css";

// React 18 forwards this native image hint using the lowercase HTML spelling.
const heroPriority = { fetchpriority: "high" };

const questions = [
  ["Can I try the assistant without signing in?", "Yes. You can chat, use voice on a supported browser, and export the current conversation. Sign in to revisit saved chats later."],
  ["Can I take my time while speaking?", "Yes. Sancara waits for a pause after speech ends. Turn off Auto-send to keep speaking until you choose Send now."],
  ["How do I save my resume?", "Go to the final preview and choose Export PDF, then select Save as PDF in your browser's print dialog."],
  ["What if my browser cannot use the microphone?", "You can use the same assistant by typing. Voice requires microphone permission and browser support for speech recognition."],
];

const practicePrompts = [
  "Tell me about a time you had to make a decision with limited information.",
  "Which project are you most proud of, and what did you contribute?",
  "How did you handle a disagreement with a teammate?",
  "Tell me about a time feedback changed how you worked.",
  "What would you like to learn in your next role, and why?",
];

function PracticeChapter({ paused }: { paused: boolean }) {
  const [index, setIndex] = useState(0);
  const prompt = practicePrompts[index];
  function change(delta: number) {
    setIndex((value) => (value + delta + practicePrompts.length) % practicePrompts.length);
  }
  return (
    <section id="features" className="landing-chapter voice-chapter" aria-labelledby="practice-title">
      <div className="landing-wrap">
        <div className="chapter-copy">
          <span>01 / Sancara AI</span>
          <h2 id="practice-title">Practice <em>out loud.</em></h2>
          <p>Pick an interview question. Rehearse your answer by voice or text, get feedback, and try again with Sancara.</p>
        </div>
        <div className="voice-demo" role="group" aria-label="Sample interview questions">
          <SancaraMark suspended={paused} />
          <div aria-live="polite" aria-atomic="true">
            <blockquote key={prompt}>“{prompt}”</blockquote>
          </div>
          <div className="practice-controls">
            <button type="button" aria-label="Previous question" onClick={() => change(-1)}><ArrowLeft size={17} /></button>
            <span>{index + 1} / {practicePrompts.length}</span>
            <button type="button" aria-label="Next question" onClick={() => change(1)}><ArrowRight size={17} /></button>
          </div>
        </div>
        <Link to="/career-assistant" className="landing-button" state={{ practice: prompt }}>
          Practice this question <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}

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
  const { isDark } = useTheme();
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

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
    <div className="landing" id="top" data-paused={paused || undefined}>
      <a href="#main" className="landing-skip">Skip to content</a>
      <header className="landing-header" ref={header} onKeyDown={(event) => {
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
          <img className="landing-scene" src={isDark ? "/career-moonrise.webp" : "/career-horizon.webp"} width={1672} height={941} alt="" {...heroPriority} />
          <div className="trail-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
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

        <PracticeChapter paused={paused} />

        <section id="how-it-works" className="landing-chapter paper-chapter">
          <div className="landing-wrap">
            <div className="chapter-copy">
              <span>02 / Resume builder</span>
              <h2>Make your <em>work count.</em></h2>
              <p>Choose a template, highlight what changed because of your work, and preview the result before saving a PDF.</p>
              <div className="landing-actions">
                <Link to="/resume-builder/builder" className="landing-button">Build my resume <ArrowRight size={17} /></Link>
                <Link to="/resume-builder#templates" className="template-link">View templates</Link>
              </div>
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
          <a href="#top" className="landing-brand"><span><AudioLines size={20} /></span>CareerFlow</a>
          <Link to="/career-assistant">Career assistant</Link>
          <Link to="/resume-builder">Resume builder</Link>
          <Link to="/login">Sign in</Link>
          <a className="landing-return" href="#top" aria-label="Back to top" title="Back to top"><ArrowUp size={18} /></a>
        </div>
      </footer>
    </div>
  );
}
