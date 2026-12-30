import { useRef, useCallback } from "react";
import { Reveal, StaggeredReveal, useParallax } from "@/hooks/useAppleScrollAnimation";

const stories = [
  {
    quote: "From a small-town college to a product role at a top startup — CareerFlow made it possible.",
    name: "Ananya R.",
    context: "First-generation professional",
    emoji: "🌱",
  },
  {
    quote: "I was stuck in a dead-end job for 4 years. Three months with a CareerFlow mentor changed everything.",
    name: "Vikram S.",
    context: "Career switcher → Tech lead",
    emoji: "🚀",
  },
  {
    quote: "The resume analyzer and mock interviews gave me the confidence I never had before.",
    name: "Meera K.",
    context: "Fresh graduate → UX Designer",
    emoji: "✨",
  },
];

export default function MentorshipAdvantage() {
  const sectionRef = useRef<HTMLElement>(null);
  const { ref: parallaxRef, style: parallaxStyle } = useParallax(0.3);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--mouse-x", `${x}%`);
    e.currentTarget.style.setProperty("--mouse-y", `${y}%`);
  }, []);

  return (
    <section className="py-28 md:py-36 px-6 relative overflow-hidden" ref={sectionRef}>
      {/* Parallax background */}
      <div
        ref={parallaxRef}
        className="absolute inset-0 pointer-events-none"
        style={parallaxStyle}
      >
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{ background: "radial-gradient(ellipse at center, var(--primary), transparent 70%)" }}
        />
      </div>

      <div className="max-w-[1120px] mx-auto relative z-10">
        {/* Header */}
        <Reveal direction="up" delay={0} duration={700} distance={40}>
          <div className="text-center mb-16 md:mb-20">
            <p className="text-primary text-sm font-medium tracking-wide mb-4">
              Real Impact
            </p>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] text-foreground mb-5">
              Careers transformed,
              <br className="hidden sm:block" />
              <span className="text-foreground/30"> lives changed.</span>
            </h2>
            <p className="text-foreground/50 text-lg max-w-2xl mx-auto">
              Behind every stat is a person who took a leap of faith —
              and landed exactly where they wanted to be.
            </p>
          </div>
        </Reveal>

        {/* Story cards - Staggered reveal */}
        <StaggeredReveal
          stagger={150}
          direction="up"
          delay={100}
          duration={650}
          distance={40}
          triggerOnce={true}
          threshold={0.1}
          className="grid md:grid-cols-3 gap-5"
        >
          {stories.map((story, index) => (
            <div
              key={index}
              className="card-interactive h-full p-8 md:p-10 rounded-3xl flex flex-col group"
              style={{ background: "var(--secondary)", border: "1px solid var(--border)" }}
              onMouseMove={handleMouseMove}
            >
              <div className="relative z-10 flex flex-col h-full">
                {/* Emoji – bounce in */}
                <span
                  className="text-3xl mb-6 block"
                  style={{
                    transform: 'scale(1)',
                    transition: 'transform 500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                >
                  {story.emoji}
                </span>

                {/* Quote */}
                <blockquote className="text-foreground text-[1.0625rem] font-medium leading-relaxed mb-8 flex-1">
                  "{story.quote}"
                </blockquote>

                {/* Attribution */}
                <div className="pt-6 border-t border-foreground/5">
                  <div className="font-semibold text-foreground text-sm">{story.name}</div>
                  <div className="text-foreground/40 text-xs font-medium mt-0.5">{story.context}</div>
                </div>
              </div>
            </div>
          ))}
        </StaggeredReveal>

        {/* Live engagement indicator */}
        <Reveal direction="fade" delay={600} duration={600}>
          <div className="text-center mt-16 md:mt-20">
            <div
              className="inline-flex items-center gap-3 px-6 py-3 rounded-full"
              style={{ background: "var(--secondary)", border: "1px solid var(--border)" }}
            >
              <span
                className="w-2 h-2 bg-green-500 rounded-full"
                style={{
                  animation: 'pulse 2s ease-in-out infinite',
                }}
              />
              <span className="text-foreground/50 text-sm font-medium">
                <span className="text-foreground font-bold">127 people</span> started their journey this week
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
