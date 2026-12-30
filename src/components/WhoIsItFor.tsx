"use client";

import { GraduationCap, Briefcase, RefreshCw } from "lucide-react";
import { useCallback } from "react";
import { Reveal, StaggeredReveal } from "@/hooks/useAppleScrollAnimation";

const audiences = [
    {
        icon: GraduationCap,
        title: "Students & Freshers",
        description:
            "Build your foundation with internships, skill guides, and mentor support. Start your career journey on the right foot.",
        stat: "5,000+",
        statLabel: "students placed",
    },
    {
        icon: Briefcase,
        title: "Working Professionals",
        description:
            "Navigate career growth with personalized roadmaps, opportunity matching, and salary negotiation support.",
        stat: "40%",
        statLabel: "avg. salary increase",
    },
    {
        icon: RefreshCw,
        title: "Career Switchers",
        description:
            "Bridge the skills gap and connect with mentors who've successfully made the transition you're planning.",
        stat: "3 months",
        statLabel: "avg. transition time",
    },
];

export default function WhoIsItFor() {
    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        e.currentTarget.style.setProperty("--mouse-x", `${x}%`);
        e.currentTarget.style.setProperty("--mouse-y", `${y}%`);
    }, []);

    return (
        <section className="py-28 md:py-36 px-6">
            <div className="max-w-[1120px] mx-auto">
                {/* Section Header */}
                <Reveal direction="up" delay={0} duration={700} distance={40}>
                    <div className="text-center mb-16 md:mb-20">
                        <p className="text-primary text-sm font-medium tracking-wide mb-4">
                            Built for You
                        </p>
                        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] text-foreground mb-5">
                            Wherever you are in
                            <br className="hidden sm:block" />
                            <span className="text-foreground/30"> your career.</span>
                        </h2>
                    </div>
                </Reveal>

                {/* Audience Cards – staggered + interactive */}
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
                    {audiences.map((audience, index) => (
                        <div
                            key={index}
                            className="card-interactive h-full p-8 md:p-10 rounded-3xl group"
                            style={{ background: "var(--secondary)", border: "1px solid var(--border)" }}
                            onMouseMove={handleMouseMove}
                        >
                            <div className="relative z-10 flex flex-col h-full">
                                {/* Icon */}
                                <div
                                    className="w-11 h-11 rounded-2xl flex items-center justify-center bg-foreground/5 mb-6 group-hover:scale-115 group-hover:-rotate-5 transition-transform duration-300"
                                >
                                    <audience.icon className="w-5 h-5 text-foreground/60 group-hover:text-primary transition-colors duration-300" strokeWidth={1.5} />
                                </div>

                                {/* Title */}
                                <h3 className="text-xl font-semibold text-foreground tracking-tight mb-3">
                                    {audience.title}
                                </h3>

                                {/* Description */}
                                <p className="text-foreground/50 leading-relaxed text-[0.9375rem] flex-1 mb-8">
                                    {audience.description}
                                </p>

                                {/* Stat anchor */}
                                <div className="pt-6 border-t border-foreground/5">
                                    <span className="text-2xl font-bold text-foreground tracking-tight">{audience.stat}</span>
                                    <span className="text-foreground/40 text-sm ml-2">{audience.statLabel}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </StaggeredReveal>
            </div>
        </section>
    );
}
