import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, GraduationCap, Library, Mic, Search, Users, Wallet } from "lucide-react";
import { WorkspaceHero } from "@/components/workspace/WorkspaceHero";
import DashboardHeader from "./DashboardHeader";
import { CareerTool } from "./CareerTool";

const tools = [
  { key: "resume-analyzer", title: "Resume keyword comparison", description: "See which terms from a job description appear in your resume.", icon: Search },
  { key: "job-finder", title: "Find jobs", description: "Search listings by role, skill, and location.", icon: BriefcaseBusiness },
  { key: "course-recommender", title: "Find courses", description: "Search courses in a skill you want to learn.", icon: Library },
  { key: "college-finder", title: "Find colleges", description: "Search for colleges by program or city.", icon: GraduationCap },
  { key: "scholarship-finder", title: "Find scholarships", description: "Open scholarship and financial aid directories.", icon: Wallet },
  { key: "mentorship", title: "Find a mentor", description: "Browse mentoring directories with people in your field.", icon: Users },
];

export default function Dashboard() {
  const [params] = useSearchParams();
  const active = tools.find((tool) => tool.key === params.get("tool"));

  return (
    <div className="workspace">
      <DashboardHeader />
      <main className="work-wrap work-main">
        {active ? (
          <>
            <Link to="/dashboard" className="work-back"><ArrowLeft size={16} aria-hidden="true" /> All tools</Link>
            <CareerTool key={active.key} tool={active.key} title={active.title} description={active.description} />
          </>
        ) : (
          <>
            <WorkspaceHero title="Your career dashboard" description="Build your resume, prepare for interviews with Sancara, and find opportunities for your next move.">
              <Link to="/resume-builder/builder" className="work-cta">Open resume builder <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link to="/career-assistant" className="work-cta work-cta-secondary"><Mic size={16} aria-hidden="true" /> Talk to Sancara</Link>
            </WorkspaceHero>
            <section className="work-section" aria-labelledby="career-tools">
              <h2 id="career-tools">Career tools</h2>
              <div className="work-tool-grid">
                {tools.map(({ key, title, description, icon: Icon }) => (
                  <Link key={key} to={"/dashboard?tool=" + key} className="work-tool-card">
                    <span className="work-tool-icon"><Icon size={20} aria-hidden="true" /></span>
                    <ArrowUpRight size={18} className="work-tool-arrow" aria-hidden="true" />
                    <div><h3>{title}</h3><p>{description}</p></div>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
