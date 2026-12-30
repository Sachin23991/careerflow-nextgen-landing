import { X } from "lucide-react";
import { useState, useRef } from "react";

const OfferBand = () => {
    const [visible, setVisible] = useState(true);

    const containerRef = useRef<HTMLDivElement>(null);


    return (
        <>
            {visible && (
                <div
                    ref={containerRef}
                    className="relative overflow-hidden"
                    style={{ 
                        background: "var(--foreground)", 
                        color: "var(--background)",
                        height: 'auto',
                        opacity: 1,
                        transition: 'height 300ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms cubic-bezier(0.4, 0, 0.2, 1)',
                        overflow: 'hidden',
                    }}
                >
                    {/* Shimmer sweep - CSS animation */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)",
                            width: "200%",
                            animation: 'shimmer-sweep 4s linear infinite',
                            animationDelay: '2s',
                        }}
                    />

                    <div className="flex items-center justify-center gap-2 py-2.5 px-6 text-xs font-medium tracking-wide relative z-10">
                        <span
                            className="opacity-70"
                            style={{
                                opacity: 0.7,
                                transform: 'translateY(0)',
                                transition: 'opacity 400ms cubic-bezier(0.4, 0, 0.2, 1), transform 400ms cubic-bezier(0.4, 0, 0.2, 1)',
                                transitionDelay: '300ms',
                            }}
                        >
                            New: AI-powered interview prep is now live.
                        </span>
                        <a
                            href="#features"
                            className="underline underline-offset-2 opacity-90 hover:opacity-100 transition-opacity"
                            style={{
                                opacity: 0.9,
                                transform: 'translateY(0)',
                                transition: 'opacity 400ms cubic-bezier(0.4, 0, 0.2, 1), transform 400ms cubic-bezier(0.4, 0, 0.2, 1)',
                                transitionDelay: '400ms',
                            }}
                        >
                            Learn more →
                        </a>
                        <button
                            onClick={() => setVisible(false)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-70 transition-opacity"
                            aria-label="Dismiss"
                            style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }}
                        >
                            <X className="w-3 h-3" style={{ transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)' }} />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default OfferBand;
