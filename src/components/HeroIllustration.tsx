export default function HeroIllustration() {
    return (
        <div className="w-full h-full flex items-center justify-center p-4">
            <img
                src="/mainsvg/hero.svg"
                alt="CareerFlow Hero Illustration"
                className="w-full h-full object-contain max-h-[650px] drop-shadow-2xl"
                style={{
                    opacity: 1,
                    transform: 'scale(1)',
                    transition: 'opacity 800ms cubic-bezier(0.16, 1, 0.3, 1), transform 800ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
            />
        </div>
    );
}
