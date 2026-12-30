import { useRef } from "react";
import { Reveal, StaggeredReveal } from "@/hooks/useAppleScrollAnimation";

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const footerRef = useRef<HTMLElement>(null);

  const footerSections = {
    Product: [
      { label: "Features", href: "#features" },
      { label: "How It Works", href: "#how-it-works" },
      { label: "Resume Builder", href: "/resume-builder" },
      { label: "Career Assistant", href: "/career-assistant" },
    ],
    Resources: [
      { label: "Help and FAQs", href: "#faq" },
      { label: "Mentorship directories", href: "/dashboard?tool=mentorship" },
      { label: "Source code", href: "https://github.com/Sachin23991/careerflow-nextgen-landing" },
    ],
  };

  const sectionEntries = Object.entries(footerSections);

  return (
    <footer
      ref={footerRef}
      className="pt-32 pb-10 px-6 relative overflow-hidden"
      style={{ borderTop: "1px solid var(--border)" }}
    >
      {/* Animated Wave Background - CSS animation */}
      <div className="absolute top-0 left-0 w-full overflow-hidden leading-none z-0 opacity-10">
        <svg
          className="relative block w-[200%] h-[100px] md:h-[150px]"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
        >
          <path
            d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z"
            fill="var(--foreground)"
            style={{ animation: 'wave-move 20s linear infinite' }}
          />
        </svg>
      </div>
      <div className="max-w-[1120px] mx-auto">
        {/* Main footer grid – animated reveal */}
        <Reveal direction="up" delay={0} duration={700} distance={40}>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-16">
            {/* Brand column */}
            <Reveal direction="left" delay={100} duration={600} distance={30}>
              <div className="col-span-2 space-y-4 pr-8">
                <div className="flex items-center gap-2">
                  <img
                    src="/logo.png"
                    alt="CareerFlow"
                    className="w-7 h-7 rounded-md object-contain"
                    style={{ transition: 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                  />
                  <span className="text-lg font-bold text-foreground">CareerFlow</span>
                </div>
                <p className="text-foreground/40 text-sm leading-relaxed max-w-xs">
                  Career guidance, resume building, and resources for finding opportunities.
                </p>

              </div>
            </Reveal>

            {/* Link columns – staggered */}
            <StaggeredReveal
              stagger={80}
              direction="up"
              delay={150}
              duration={500}
              distance={20}
              triggerOnce={true}
              threshold={0.1}
            >
              {sectionEntries.map(([category, links]) => (
                <div key={category}>
                  <h4 className="text-xs font-semibold text-foreground/50 uppercase tracking-wider mb-4">
                    {category}
                  </h4>
                  <ul className="space-y-3">
                    {links.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          className="text-foreground/35 text-sm transition-colors block"
                          style={{ transition: 'color 150ms cubic-bezier(0.4, 0, 0.2, 1), transform 150ms cubic-bezier(0.4, 0, 0.2, 1)' }}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </StaggeredReveal>
          </div>
        </Reveal>

        {/* Bottom bar – fade in */}
        <Reveal direction="fade" delay={500} duration={600}>
          <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-foreground/30" style={{ borderTop: "1px solid var(--border)" }}>
            <p>© {currentYear} CareerFlow. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <span>Made by Sachin Rao</span>
            </div>
          </div>
        </Reveal>
      </div>
    </footer>
  );
};

export default Footer;
