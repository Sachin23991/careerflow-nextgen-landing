import { useRef } from "react";
import { Reveal, StaggeredReveal } from "@/hooks/useAppleScrollAnimation";

const steps = [
	{
		number: "01",
		title: "Create Your Profile",
		description:
			"Sign up and tell us about your goals, skills, and interests. Our AI personalizes your experience from day one.",
	},
	{
		number: "02",
		title: "Get Matched",
		description:
			"Discover mentors, jobs, and learning paths tailored to you. Connect with the right people and resources.",
	},
	{
		number: "03",
		title: "Learn & Grow",
		description:
			"Take assessments, build your resume, and sharpen skills. Track your progress in real-time.",
	},
	{
		number: "04",
		title: "Land Your Dream Role",
		description:
			"Interview prep, salary negotiation, offer evaluation. We're with you every step of the way.",
	},
];

const HowItWorks = () => {
	const sectionRef = useRef<HTMLElement>(null);

	return (
		<section id="how-it-works" className="py-28 md:py-36 px-6" ref={sectionRef}>
			<div className="max-w-[1120px] mx-auto">
				{/* Section Header */}
				<Reveal direction="up" delay={0} duration={700} distance={40}>
					<div className="text-center mb-16 md:mb-20">
						<p className="text-primary text-sm font-medium tracking-wide mb-4">
							Simple Process
						</p>
						<h2 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] text-foreground mb-5">
							From sign-up to
							<br className="hidden sm:block" />
							<span className="text-foreground/30"> dream career.</span>
						</h2>
					</div>
				</Reveal>

				{/* Steps */}
				<div className="relative max-w-5xl mx-auto">
					{/* Connecting line – desktop */}
					<div className="hidden md:block absolute top-[28px] left-[40px] right-[40px] h-px"
						style={{ background: "var(--border)" }}
					/>
					{/* Animated progress line */}
					<Reveal direction="scale" delay={600} duration={2000} distance={0}>
						<div
							className="hidden md:block absolute top-[28px] left-[40px] h-px origin-left"
							style={{ 
								background: "var(--primary)",
								width: "calc(100% - 80px)",
								transition: 'width 2000ms cubic-bezier(0.16, 1, 0.3, 1)',
							}}
						/>
					</Reveal>

					{/* Steps - Staggered reveal */}
					<StaggeredReveal
						stagger={180}
						direction="up"
						delay={100}
						duration={600}
						distance={40}
						triggerOnce={true}
						threshold={0.1}
						className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-6"
					>
						{steps.map((step, index) => (
							<div
								key={index}
								className="flex flex-col items-center md:items-start md:text-left text-center"
							>
								{/* Step circle – spring bounce in */}
								<div
									className="w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold mb-6 relative z-10 cursor-default group"
									style={{
										background: "var(--background)",
										border: "2px solid var(--border)",
										color: "var(--foreground)",
										transition: 'all 300ms cubic-bezier(0.16, 1, 0.3, 1)',
									}}
								>
									{step.number}
									{/* Pulse ring on hover */}
									<div
										className="absolute inset-0 rounded-full"
										style={{ border: "2px solid var(--primary)", opacity: 0 }}
									/>
								</div>

								{/* Content */}
								<h3 className="text-lg font-semibold text-foreground tracking-tight mb-2">
									{step.title}
								</h3>
								<p className="text-foreground/50 text-sm leading-relaxed">
									{step.description}
								</p>
							</div>
						))}
					</StaggeredReveal>
				</div>
			</div>
		</section>
	);
};

export default HowItWorks;
