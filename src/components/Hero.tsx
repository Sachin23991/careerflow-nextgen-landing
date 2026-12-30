import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useRef, useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Reveal, StaggeredReveal, useParallax } from "@/hooks/useAppleScrollAnimation";

// === Animated Counter ===
const AnimatedCounter = ({ value, suffix = "" }: { value: number; suffix?: string }) => {
    const ref = useRef<HTMLSpanElement>(null);
    const [display, setDisplay] = useState(0);


    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    const duration = 1500;
                    const startTime = Date.now();
                    const tick = () => {
                        const elapsed = Date.now() - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        const eased = 1 - Math.pow(1 - progress, 3);
                        setDisplay(Math.floor(eased * value));
                        if (progress < 1) requestAnimationFrame(tick);
                    };
                    requestAnimationFrame(tick);
                    observer.unobserve(entry.target);
                }
            },
            { threshold: 0.1, rootMargin: "50px" }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => observer.disconnect();
    }, [value]);

    return <span ref={ref}>{display.toLocaleString()}{suffix}</span>;
};

// === Word-by-word animated text ===
const AnimatedWords = ({
    text,
    className = "",
    delay = 0,
}: {
    text: string;
    className?: string;
    delay?: number;
}) => {
    const words = text.split(" ");
    return (
        <span className={className}>
            {words.map((word, i) => (
                <span
                    key={i}
                    className="inline-block mr-[0.3em]"
                    style={{
                        opacity: 1,
                        transform: 'translateY(0)',
                        filter: 'blur(0px)',
                        transition: `opacity 500ms cubic-bezier(0.16, 1, 0.3, 1), transform 500ms cubic-bezier(0.16, 1, 0.3, 1), filter 500ms cubic-bezier(0.16, 1, 0.3, 1)`,
                        transitionDelay: `${delay + i * 80}ms`,
                    }}
                >
                    {word}
                </span>
            ))}
        </span>
    );
};

// === Ambient floating particles - CSS animation ===
const AmbientParticles = () => {
    const particles = useMemo(
        () =>
            Array.from({ length: 20 }, (_, i) => ({
                id: i,
                x: Math.random() * 100,
                y: Math.random() * 100,
                size: 2 + Math.random() * 3,
                duration: 8 + Math.random() * 12,
                delay: Math.random() * 5,
                driftX: -50 + Math.random() * 100,
                driftY: -80 + Math.random() * -120,
            })),
        []
    );

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {particles.map((p) => (
                <div
                    key={p.id}
                    className="absolute rounded-full"
                    style={{
                        left: `${p.x}%`,
                        top: `${p.y}%`,
                        width: p.size,
                        height: p.size,
                        background: "var(--primary)",
                        animation: `particle-float ${p.duration}s linear infinite`,
                        animationDelay: `${p.delay}s`,
                        transformOrigin: 'center',
                    }}
                />
            ))}
        </div>
    );
};

const Hero = () => {
    const navigate = useNavigate();
    const heroRef = useRef<HTMLElement>(null);
    const { ref: parallaxRef, style: parallaxStyle } = useParallax(0.3);

    return (
        <section
            ref={heroRef}
            className="relative min-h-[100vh] flex items-center overflow-hidden pt-14"
        >
            {/* Background parallax layer */}
            <div
                ref={parallaxRef}
                className="absolute inset-0 pointer-events-none"
                style={parallaxStyle}
            >
                {/* Gradient orbs - CSS animations */}
                <div
                    className="absolute top-1/4 left-[10%] w-[500px] h-[500px] rounded-full opacity-[0.04]"
                    style={{ 
                        background: "radial-gradient(circle, var(--primary), transparent 70%)",
                        animation: 'orb-float 15s ease-in-out infinite',
                    }}
                />
                <div
                    className="absolute bottom-1/4 right-[10%] w-[400px] h-[400px] rounded-full opacity-[0.05]"
                    style={{ 
                        background: "radial-gradient(circle, var(--accent), transparent 70%)",
                        animation: 'orb-float 18s ease-in-out infinite reverse',
                    }}
                />
            </div>

            {/* Ambient particles */}
            <AmbientParticles />

            {/* Main content */}
            <div className="relative z-10 w-full max-w-[1120px] mx-auto px-6 md:px-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center min-h-[80vh]">
                    {/* LEFT — Text */}
                    <Reveal direction="up" delay={0} duration={800} distance={50}>
                        <div className="flex flex-col justify-center order-2 lg:order-1 text-center lg:text-left">
                            {/* Kicker badge – bounce in */}
                            <div
                                className="mb-6"
                                style={{
                                    opacity: 1,
                                    transform: 'scale(1) translateY(0)',
                                    transition: 'opacity 500ms cubic-bezier(0.16, 1, 0.3, 1), transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
                                    transitionDelay: '150ms',
                                }}
                            >
                                <span
                                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium tracking-wide"
                                    style={{
                                        background: "color-mix(in srgb, var(--primary) 8%, transparent)",
                                        color: "var(--primary)",
                                        border: "1px solid color-mix(in srgb, var(--primary) 15%, transparent)",
                                    }}
                                >
                                    <span
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{ 
                                            background: "var(--primary)",
                                            animation: 'pulse-dot 2s ease-in-out infinite',
                                        }}
                                    />
                                    AI-Powered Career Guidance
                                </span>
                            </div>

                            {/* Headline – word-by-word animation */}
                            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.75rem] xl:text-[4.25rem] font-bold tracking-[-0.04em] leading-[1.08] text-foreground mb-6">
                                <AnimatedWords text="Unlock Your True" delay={0.3} />
                                <br />
                                <span
                                    className="bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#06B6D4] bg-clip-text text-transparent inline-block bg-[length:200%_auto] animate-gradient-shift"
                                    style={{
                                        opacity: 1,
                                        transform: 'translateY(0)',
                                        transition: 'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                                        transitionDelay: '700ms',
                                    }}
                                >
                                    Career Potential
                                </span>
                            </h1>

                            {/* Subtitle – slide up */}
                            <p
                                className="text-base md:text-lg text-foreground/55 max-w-lg mx-auto lg:mx-0 mb-8 font-normal leading-relaxed"
                                style={{
                                    opacity: 1,
                                    transform: 'translateY(0)',
                                    transition: 'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                                    transitionDelay: '900ms',
                                }}
                            >
                                Personalized roadmaps, expert mentorship, and AI-powered tools
                                to guide students, freshers, and professionals to their dream careers.
                            </p>

                            {/* CTAs with micro-animations */}
                            <div
                                className="flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 mb-10"
                                style={{
                                    opacity: 1,
                                    transform: 'translateY(0)',
                                    transition: 'opacity 600ms cubic-bezier(0.16, 1, 0.3, 1), transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                                    transitionDelay: '1050ms',
                                }}
                            >
                                {/* Primary CTA – glow pulse + shine sweep on hover */}
                                <div
                                    style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}
                                >
                                    <Button
                                        size="lg"
                                        className="btn-primary-animated rounded-full px-8 py-6 text-base font-medium bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#06B6D4] text-white shadow-lg shadow-primary/20"
                                        onClick={() => navigate("/career-assistant")}
                                    >
                                        Start Free
                                        <span className="ml-2 inline-flex" style={{ animation: 'arrow-bounce 1.5s ease-in-out infinite' }}>
                                            <ArrowRight className="w-4 h-4" />
                                        </span>
                                    </Button>
                                </div>

                                {/* Ghost CTA – underline sweep */}
                                <div style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}>
                                    <Button
                                        variant="ghost"
                                        size="lg"
                                        className="btn-ghost-animated rounded-full px-8 py-6 text-base font-medium text-foreground/70 hover:text-foreground hover:bg-foreground/5"
                                    >
                                        Learn More
                                    </Button>
                                </div>
                            </div>

                            {/* Stats row – animated counters */}
                            <StaggeredReveal
                                stagger={150}
                                direction="up"
                                delay={1300}
                                duration={600}
                                distance={30}
                                triggerOnce={true}
                                threshold={0.1}
                                className="flex flex-wrap items-center justify-center lg:justify-start gap-6 md:gap-8"
                            >
                                {[
                                    { value: 10000, suffix: "+", label: "Careers Launched" },
                                    { value: 500, suffix: "+", label: "Expert Mentors" },
                                    { value: 95, suffix: "%", label: "Success Rate" },
                                ].map((stat, i) => (
                                    <div key={i} className="text-center lg:text-left">
                                        <div className="text-xl md:text-2xl font-bold text-foreground tracking-tight">
                                            <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                                        </div>
                                        <div className="text-[10px] text-foreground/35 font-medium uppercase tracking-wider mt-0.5">
                                            {stat.label}
                                        </div>
                                    </div>
                                ))}
                            </StaggeredReveal>
                        </div>
                    </Reveal>

                    {/* RIGHT — Hero SVG */}
                    <Reveal direction="scale" delay={400} duration={900} distance={30}>
                        <div className="flex items-center justify-center order-1 lg:order-2">
                            <div className="w-full max-w-[560px] lg:max-w-none relative">
                                {/* Glow behind SVG - CSS animation */}
                                <div
                                    className="absolute inset-0 rounded-full opacity-[0.06] blur-3xl"
                                    style={{ 
                                        background: "var(--primary)",
                                        animation: 'glow-pulse 4s ease-in-out infinite',
                                    }}
                                />
                                <img
                                    src="/mainsvg/hero.svg"
                                    alt="CareerFlow – AI-powered career guidance platform"
                                    className="w-full h-auto drop-shadow-xl relative z-10"
                                    style={{ animation: 'hero-float 5s ease-in-out infinite' }}
                                />
                            </div>
                        </div>
                    </Reveal>
                </div>
            </div>

            {/* Scroll indicator */}
            <Reveal direction="fade" delay={1500} duration={600}>
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
                    <div
                        className="w-6 h-9 border-2 border-foreground/15 rounded-full flex justify-center cursor-pointer"
                        style={{ transition: 'border-color 200ms cubic-bezier(0.4, 0, 0.2, 1), transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}
                        onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
                    >
                        <div
                            className="w-1 h-2.5 bg-foreground/30 rounded-full mt-1.5"
                            style={{ animation: 'scroll-bounce 2s ease-in-out infinite' }}
                        />
                    </div>
                </div>
            </Reveal>
        </section>
    );
};

export default Hero;
