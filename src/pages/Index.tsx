import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, MountainSnow, Compass, ChevronDown, Menu, Mic, Pause, Play, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/lib/theme-context";
import { Ambience } from "@/components/landing/Ambience";
import { Journey } from "@/components/landing/Journey";
import "./landing.css";

// React 18 forwards this native image hint using the lowercase HTML spelling.
const heroPriority = { fetchpriority: "high" };

// A separate foreground plane moves past the viewer as the trail descends.
const treeLine = (
  <svg className="trail-forest" viewBox="0 0 1440 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <path id="trail-fir" d="M0 0l-5 20 3-1-8 14 4-1-7 11 6-1-9 14 7-2-10 16 8-2-11 15 9-2-10 12 20-4v15h6V89l20 5-11-13 8 2-9-13 7 2-9-17 7 3-9-15 6 1-9-13 5 2-8-15 3 2z" />
    </defs>
    {Array.from({ length: 118 }, (_, i) => {
      const x = i * 12.4;
      const scale = (.66 + .6 * Math.cos(x / 220) ** 2) * (.87 + .34 * Math.sin(i * 117));
      return <use key={i} href="#trail-fir" transform={`translate(${x} ${167 - 92 * scale}) scale(${scale})`} />;
    })}
    <path d="M0 149Q720 172 1440 149V180H0Z" />
  </svg>
);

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

function PracticeChapter() {
  const [index, setIndex] = useState(0);
  const prompt = practicePrompts[index];
  function change(delta: number) {
    setIndex((value) => (value + delta + practicePrompts.length) % practicePrompts.length);
  }
  return (
    <section id="features" className="landing-chapter voice-chapter" aria-labelledby="practice-title">
      <div className="landing-wrap">
        <div className="chapter-copy">
          <span><b>I</b> Sancara AI</span>
          <h2 id="practice-title">Practice <em>out loud.</em></h2>
          <p>Pick an interview question. Rehearse your answer by voice or text, get feedback, and try again with Sancara.</p>
        </div>
        <div className="voice-demo" role="group" aria-label="Sample interview questions">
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

export default function Index() {
  const { isDark } = useTheme();
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);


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
            <span><MountainSnow size={22} aria-hidden="true" /></span>CareerFlow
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

      <main id="main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <img className="landing-scene" src={isDark ? "/career-moonrise.webp" : "/career-horizon.webp"} width={1672} height={941} alt="" {...heroPriority} />
          <div className="trail-lights" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          {treeLine}
          <div className="landing-wrap">
            <div className="hero-words">
              <div className="hero-compass"><Compass size={18} aria-hidden="true" /> Your AI career guide</div>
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
            <a href="#features"><span><ArrowDown size={18} /></span> Scroll to explore</a>
          </div>
        </section>

        <Journey paused={paused}>
          <PracticeChapter />

          <section id="how-it-works" className="landing-chapter paper-chapter">
            <div className="landing-wrap">
              <div className="chapter-copy">
                <span><b>II</b> Resume builder</span>
                <h2>Make your <em>work count.</em></h2>
                <p>Choose a template, highlight what changed because of your work, and preview the result before saving a PDF.</p>
                <div className="landing-actions">
                  <Link to="/resume-builder/builder" className="landing-button">Build my resume <ArrowRight size={17} /></Link>
                  <Link to="/resume-builder#templates" className="template-link">View templates</Link>
                </div>
              </div>
            </div>
          </section>

          <section id="explore" className="landing-chapter city-chapter">
            <div className="landing-wrap">
              <div className="chapter-copy">
                <span><b>III</b> Opportunities</span>
                <h2>See what’s <em>out there.</em></h2>
                <p>Explore jobs and courses, find a mentor, or compare your resume with a job description.</p>
                <Link to="/dashboard" className="landing-button">Open dashboard <ArrowRight size={17} /></Link>
              </div>
            </div>
          </section>
        </Journey>

        <section id="faq" className="landing-faq" aria-labelledby="faq-title">
          <img src="/career-city.webp" width={1672} height={941} loading="lazy" alt="" />
          <div className="landing-wrap">
            <h2 id="faq-title">Common <em>questions</em></h2>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <div className="landing-controls" role="group" aria-label="Experience settings">
        <Ambience />
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Enable page motion" : "Disable page motion"}
          title={paused ? "Enable page motion" : "Disable page motion"}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      </div>
      <footer className="landing-footer">
        <div className="landing-wrap">
          <a href="#top" className="landing-brand"><span><MountainSnow size={20} /></span>CareerFlow</a>
          <Link to="/career-assistant">Career assistant</Link>
          <Link to="/resume-builder">Resume builder</Link>
          <Link to="/login">Sign in</Link>
          <a className="landing-return" href="#top" aria-label="Back to top" title="Back to top"><ArrowUp size={18} /></a>
        </div>
      </footer>
    </div>
  );
}
