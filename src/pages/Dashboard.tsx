import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, FileText, GraduationCap, Library, Mic, Search, Users, Wallet } from "lucide-react";
import DashboardHeader from "./DashboardHeader";
import { CareerTool } from "./CareerTool";
import "./landing.css";

const tools = [
  { key: "chatbot", title: "Career assistant", description: "Talk through career choices or practice for an interview.", icon: Mic, route: "/career-assistant" },
  { key: "resume-builder", title: "Resume builder", description: "Create and export a resume for your next application.", icon: FileText, route: "/resume-builder/builder" },
  { key: "resume-analyzer", title: "Resume keyword comparison", description: "See which terms from a job description appear in your resume.", icon: Search },
  { key: "job-finder", title: "Find jobs", description: "Search listings by role, skill, and location.", icon: BriefcaseBusiness },
  { key: "course-recommender", title: "Find courses", description: "Search courses in a skill you want to learn.", icon: Library },
  { key: "college-finder", title: "Find colleges", description: "Search for colleges by program or city.", icon: GraduationCap },
  { key: "scholarship-finder", title: "Find scholarships", description: "Open scholarship and financial aid directories.", icon: Wallet },
  { key: "mentorship", title: "Find a mentor", description: "Browse mentoring directories with people in your field.", icon: Users },
];

export default function Dashboard() {
  const [params] = useSearchParams();
  const active = tools.find((tool) => !tool.route && tool.key === params.get("tool"));

  return (
    <div className="landing min-h-screen">
      <DashboardHeader />
      <main className="landing-wrap landing-section">
        {active ? (
          <>
            <Link to="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm font-medium hover:underline"><ArrowLeft size={16} aria-hidden="true" /> All tools</Link>
            <CareerTool key={active.key} tool={active.key} title={active.title} description={active.description} />
          </>
        ) : (
          <>
            <h1 className="!text-[clamp(43px,6vw,76px)]">Your career dashboard</h1>
            <div className="landing-grid">
              {tools.map(({ key, title, description, icon: Icon, route }) => (
                <article key={key} className="landing-card">
                  <Icon size={23} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <Link to={route ?? "/dashboard?tool=" + key}>Open {title.toLowerCase()} <ArrowRight size={16} aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
