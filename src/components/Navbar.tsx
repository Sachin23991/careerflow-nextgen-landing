import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const navRef = useRef<HTMLElement>(null);

  // Hide on scroll down, show on scroll up
  useEffect(() => {
    const handleScroll = () => {
      const latest = window.scrollY;
      const diff = latest - lastScrollY.current;
      setScrolled(latest > 10);
      if (latest > 100) {
        setHidden(diff > 5);
      } else {
        setHidden(false);
      }
      lastScrollY.current = latest;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: "Features", href: "#features" },
    { name: "How It Works", href: "#how-it-works" },
    { name: "Testimonials", href: "#testimonials" },
  ];

  return (
    <nav
      ref={navRef}
      className="fixed top-0 left-0 right-0 z-50"
      style={{ 
        height: "var(--navbar-height)",
        transform: hidden ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Background layer – animated opacity */}
      <div
        className="absolute inset-0"
        style={{
          opacity: scrolled ? 1 : 0,
          backdropFilter: scrolled ? "blur(20px) saturate(180%)" : "blur(0px)",
          background: scrolled
            ? "color-mix(in srgb, var(--background) 72%, transparent)"
            : "transparent",
          borderBottom: scrolled ? "1px solid color-mix(in srgb, var(--foreground) 6%, transparent)" : "1px solid transparent",
          transition: 'opacity 300ms cubic-bezier(0.4, 0, 0.2, 1), backdrop-filter 300ms cubic-bezier(0.4, 0, 0.2, 1), background 300ms cubic-bezier(0.4, 0, 0.2, 1), border-bottom 300ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />

      <div className="relative max-w-[1120px] mx-auto px-6 md:px-10 h-full grid grid-cols-[auto_1fr_auto] items-center gap-4">
        {/* Logo with animated entrance */}
        <a
          href="/"
          className="flex items-center gap-2"
          style={{
            opacity: 1,
            transform: 'translateX(0)',
            transition: 'opacity 500ms cubic-bezier(0.16, 1, 0.3, 1), transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
            transitionDelay: '100ms',
          }}
        >
          <img
            src="/logo.png"
            alt="CareerFlow"
            className="w-7 h-7 rounded-md object-contain"
            style={{ transition: 'transform 300ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
          />
          <span
            className="font-bold text-lg text-foreground tracking-tight"
            style={{
              fontSize: scrolled ? "1rem" : "1.125rem",
              transition: 'font-size 300ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            CareerFlow
          </span>
        </a>

        {/* Center nav links with animated hover underline */}
        <div className="hidden md:flex items-center justify-center gap-8">
          {navLinks.map((link, i) => (
            <a
              key={link.name}
              href={link.href}
              className="nav-link-animated relative text-foreground/50 hover:text-foreground text-[0.8125rem] font-medium transition-colors py-1"
              style={{
                opacity: 1,
                transform: 'translateY(0)',
                transition: `opacity 400ms cubic-bezier(0.16, 1, 0.3, 1), transform 400ms cubic-bezier(0.16, 1, 0.3, 1)`,
                transitionDelay: `${150 + i * 50}ms`,
              }}
            >
              {link.name}
            </a>
          ))}
        </div>

        {/* Right CTA */}
        <div className="flex items-center gap-2">
          <div
            className="hidden md:flex items-center gap-2"
            style={{
              opacity: 1,
              transform: 'translateX(0)',
              transition: 'opacity 500ms cubic-bezier(0.16, 1, 0.3, 1), transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
              transitionDelay: '300ms',
            }}
          >
            <Button
              variant="ghost"
              size="sm"
              className="text-sm font-medium text-foreground/60 hover:text-foreground hover:bg-transparent transition-colors"
              onClick={() => navigate("/login")}
            >
              Sign In
            </Button>
            <div style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
              <Button
                variant="default"
                size="sm"
                className="text-sm font-medium rounded-full px-5 bg-foreground text-background hover:bg-foreground/90 transition-all"
                onClick={() => navigate("/login")}
              >
                Get Started
              </Button>
            </div>
          </div>

          <button
            className="md:hidden p-1.5 rounded-lg text-foreground hover:bg-foreground/5 transition-colors"
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            style={{ transition: 'transform 100ms cubic-bezier(0.4, 0, 0.2, 1)' }}
          >
            {isOpen ? (
              <X className="w-5 h-5" style={{ 
                transform: 'rotate(0deg)',
                opacity: 1,
                transition: 'transform 150ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
              }} />
            ) : (
              <Menu className="w-5 h-5" style={{ 
                transform: 'rotate(0deg)',
                opacity: 1,
                transition: 'transform 150ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)',
              }} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu – slide down */}
      {isOpen && (
        <div
          className="md:hidden overflow-hidden"
          style={{
            background: "color-mix(in srgb, var(--background) 95%, transparent)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid color-mix(in srgb, var(--foreground) 6%, transparent)",
            animation: 'slide-down 300ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          <div className="flex flex-col gap-1 px-6 py-4">
            {navLinks.map((link, i) => (
              <a
                key={link.name}
                href={link.href}
                className="text-foreground/70 hover:text-foreground font-medium py-3 px-3 rounded-xl hover:bg-foreground/5 transition-colors text-sm"
                onClick={() => setIsOpen(false)}
                style={{
                  opacity: 1,
                  transform: 'translateX(0)',
                  transition: `opacity 300ms cubic-bezier(0.16, 1, 0.3, 1), transform 300ms cubic-bezier(0.16, 1, 0.3, 1)`,
                  transitionDelay: `${i * 50}ms`,
                }}
              >
                {link.name}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2 px-6 pb-6 pt-3 border-t"
            style={{ borderColor: "color-mix(in srgb, var(--foreground) 6%, transparent)" }}
          >
            <Button
              variant="ghost"
              className="w-full justify-center text-sm"
              onClick={() => { setIsOpen(false); navigate("/login"); }}
            >
              Sign In
            </Button>
            <Button
              className="w-full justify-center text-sm rounded-full bg-foreground text-background"
              onClick={() => { setIsOpen(false); navigate("/login"); }}
            >
              Get Started
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;