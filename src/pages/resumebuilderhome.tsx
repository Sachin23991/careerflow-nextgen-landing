import { useEffect } from "react";
import { ArrowRight, ArrowUpRight, LayoutTemplate } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { WorkspaceHero } from "@/components/workspace/WorkspaceHero";
import { resumeTemplates, TemplateThumbnail } from "@/components/resume-builder/ResumeTemplates";
import "./resumeBuilder.page.css";

export default function ResumeBuilderHome() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === "#templates") document.getElementById("templates")?.scrollIntoView();
  }, [hash]);

  return (
    <div className="workspace">
      <WorkspaceHeader />
      <main className="work-wrap work-main">
        <WorkspaceHero title="Resume builder" motion="scene" description="Build a resume around the work you want next. Edit it section by section, preview your draft, and export a PDF.">
          <Link className="work-cta" to="/resume-builder/builder" data-testid="button-get-started">Open the editor <ArrowRight size={17} aria-hidden="true" /></Link>
          <a className="work-cta work-cta-secondary" href="#templates" data-testid="button-view-templates"><LayoutTemplate size={17} aria-hidden="true" /> View templates</a>
        </WorkspaceHero>
        <section id="templates" className="work-section" aria-labelledby="templates-heading">
          <h2 id="templates-heading">Resume templates</h2>
          <div className="resume-template-gallery">
            {resumeTemplates.map(({ id, name, description }) => (
              <Link key={id} to={"/resume-builder/builder?template=" + id} className="resume-template-tile">
                <TemplateThumbnail template={id} />
                <div className="resume-template-meta">
                  <div><h3>{name}</h3><p>{description}</p></div>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
