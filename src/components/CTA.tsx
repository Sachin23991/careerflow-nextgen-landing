import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Reveal, useParallax } from "@/hooks/useAppleScrollAnimation";

const CTA = () => {
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const { ref: parallaxRef, style: parallaxStyle } = useParallax(0.1);

  return (
    <section
      ref={sectionRef}
      className="py-28 md:py-36 px-6 relative overflow-hidden"
      style={{ background: "var(--foreground)" }}
    >
      {/* Animated ambient orbs - using CSS animations */}
      <div
        className="absolute top-0 left-1/4 w-[400px] h-[400px] rounded-full opacity-[0.04] blur-3xl"
        style={{ 
          background: "var(--primary)",
          animation: 'float 12s ease-in-out infinite',
        }}
      />
      <div
        className="absolute bottom-0 right-1/4 w-[300px] h-[300px] rounded-full opacity-[0.06] blur-3xl"
        style={{ 
          background: "var(--accent)",
          animation: 'float 15s ease-in-out infinite reverse',
        }}
      />

      {/* Parallax background */}
      <div
        ref={parallaxRef}
        className="absolute inset-0 pointer-events-none"
        style={parallaxStyle}
      />

      <Reveal direction="scale" delay={0} duration={700} distance={30}>
        <div className="max-w-[800px] mx-auto text-center relative z-10">
          {/* Headline */}
          <h2
            className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] mb-6"
            style={{ color: "var(--background)" }}
          >
            Ready to start
            <br />
            growing?
          </h2>

          {/* Subtitle */}
          <p
            className="text-lg mb-10 max-w-xl mx-auto"
            style={{ color: "var(--background)", opacity: 0.5 }}
          >
            Join 10,000+ professionals who stopped guessing and started building their dream careers.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <div className="relative group">
              {/* Pulsing Glow Effect - CSS animation */}
              <div
                className="absolute inset-0 rounded-full bg-background/30"
                style={{ animation: 'pulse-glow 2s ease-out infinite' }}
              />

              <Button
                size="lg"
                className="relative z-10 btn-primary-animated rounded-full px-8 py-6 text-base font-medium shadow-xl"
                style={{ background: "var(--background)", color: "var(--foreground)" }}
                onClick={() => navigate("/login")}
              >
                Start Free Today
                <span className="ml-2 inline-flex" style={{ animation: 'arrow-bounce 1.5s ease-in-out infinite' }}>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Button>
            </div>
            <div style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
              <Button
                variant="ghost"
                size="lg"
                className="btn-ghost-animated rounded-full px-8 py-6 text-base font-medium border"
                style={{
                  color: "var(--background)",
                  borderColor: "rgba(255,255,255,0.15)",
                }}
              >
                Learn More
              </Button>
            </div>
          </div>

          {/* Trust signals */}
          <div className="flex items-center justify-center gap-4 text-sm" style={{ color: "var(--background)", opacity: 0.35 }}>
            <span className="flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 bg-green-400 rounded-full"
                style={{ animation: 'pulse-dot 2s ease-in-out infinite' }}
              />
              No credit card required
            </span>
            <span>·</span>
            <span>Cancel anytime</span>
          </div>
        </div>
      </Reveal>
    </section>
  );
};

export default CTA;
