"use client";

import { useState } from "react";
import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import { Reveal, StaggeredReveal } from "@/hooks/useAppleScrollAnimation";
import { AnimatePresence } from "framer-motion";

const faqs = [
    {
        question: "Is CareerFlow really free?",
        answer:
            "Yes. Create your profile, get AI career guidance, and access mentor matching — all free. We believe career guidance should be accessible to everyone.",
    },
    {
        question: "How does mentor matching work?",
        answer:
            "Tell us your goals. Our AI analyzes mentor expertise and maps your top 5 matches. Request sessions and start growing — the whole process takes minutes.",
    },
    {
        question: "Can I switch industries or roles?",
        answer:
            "Absolutely. We specialize in career transitions. Our mentors have made the jump themselves and provide proven strategies for switching successfully.",
    },
    {
        question: "How is the resume analyzer different?",
        answer:
            "We scan your resume against real ATS systems and job descriptions, providing actionable feedback — not generic tips. Our users see 3x more interview callbacks.",
    },
    {
        question: "Is my data secure?",
        answer:
            "Your data is encrypted end-to-end. We never share personal information with employers or third parties without explicit consent.",
    },
];

function FAQItem({
    question,
    answer,
    isOpen,
    onToggle,

}: {
    question: string;
    answer: string;
    isOpen: boolean;
    onToggle: () => void;
    index: number;
}) {
    return (
        <div className="border-b border-foreground/5 last:border-b-0">
            <button
                onClick={onToggle}
                className="w-full py-6 flex items-center justify-between text-left group"
                aria-expanded={isOpen}
            >
                <span
                    className="text-base font-semibold text-foreground pr-8 tracking-tight transition-colors"
                    style={{
                        color: isOpen ? "var(--primary)" : "var(--foreground)",
                        transition: 'color 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                >
                    {question}
                </span>
                <div
                    style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="flex-shrink-0"
                >
                    <ChevronDown className="w-4 h-4 text-foreground/30 group-hover:text-primary transition-colors" />
                </div>
            </button>

            <AnimatePresence initial={false}>
                {isOpen && (
                    <div
                        style={{
                            height: 'auto',
                            opacity: 1,
                            transition: 'height 350ms cubic-bezier(0.16, 1, 0.3, 1), opacity 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                        className="overflow-hidden"
                    >
                        <p
                            className="pb-6 text-foreground/50 leading-relaxed text-[0.9375rem]"
                            style={{
                                transform: 'translateY(0)',
                                transition: 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                                transitionDelay: '50ms',
                            }}
                        >
                            {answer}
                        </p>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const sectionRef = useRef<HTMLElement>(null);

    return (
        <section id="faq" className="py-28 md:py-36 px-6" ref={sectionRef}>
            <div className="max-w-[1120px] mx-auto">
                <div className="grid md:grid-cols-[1fr_1.5fr] gap-16 md:gap-20 items-start">
                    {/* Left – sticky header */}
                    <Reveal direction="left" delay={0} duration={700} distance={40}>
                        <div className="md:sticky md:top-32">
                            <p className="text-primary text-sm font-medium tracking-wide mb-4">FAQ</p>
                            <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-foreground mb-5">
                                Questions?
                                <br />
                                <span className="text-foreground/30">Answers.</span>
                            </h2>
                            <p className="text-foreground/50 text-base leading-relaxed">
                                Everything you need to know about CareerFlow. Can't find what you're looking for?{" "}
                                <a href="/career-assistant" className="text-primary hover:underline transition-colors">Ask Sancara</a>
                                .
                            </p>
                        </div>
                    </Reveal>

                    {/* Right – FAQ items - Staggered reveal */}
                    <StaggeredReveal
                        stagger={80}
                        direction="right"
                        delay={200}
                        duration={500}
                        distance={30}
                        triggerOnce={true}
                        threshold={0.1}
                    >
                        {faqs.map((faq, index) => (
                            <FAQItem
                                key={index}
                                question={faq.question}
                                answer={faq.answer}
                                isOpen={openIndex === index}
                                onToggle={() => setOpenIndex(openIndex === index ? null : index)}
                                index={index}
                            />
                        ))}
                    </StaggeredReveal>
                </div>
            </div>
        </section>
    );
}
