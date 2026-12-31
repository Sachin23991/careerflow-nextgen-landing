import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, FileText, LayoutTemplate } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { WorkspaceHero } from "@/components/workspace/WorkspaceHero";
import { resumeDraftKey, useResume } from "@/lib/resume-context";
import { Progress } from "@/components/ui/progress";
import { StreamSelection } from "@/components/resume-builder/StreamSelection";
import { DegreeSelection } from "@/components/resume-builder/DegreeSelection";
import { JobRoleSelection } from "@/components/resume-builder/JobRoleSelection";
import { ToneSelection } from "@/components/resume-builder/ToneSelection";
import { PersonalInfoStep } from "@/components/resume-builder/PersonalInfoStep";
import { ProfileSummaryStep } from "@/components/resume-builder/ProfileSummaryStep";
import { EducationStep } from "@/components/resume-builder/EducationStep";
import { SkillsStep } from "@/components/resume-builder/SkillsStep";
import { ExperienceStep } from "@/components/resume-builder/ExperienceStep";
import { ProjectsStep } from "@/components/resume-builder/ProjectsStep";
import { CertificationsStep } from "@/components/resume-builder/CertificationsStep";
import { TemplateSelectionStep } from "@/components/resume-builder/TemplateSelectionStep";
import { FinalPreviewStep } from "@/components/resume-builder/FinalPreviewStep";
import { resumeTemplates } from "@/components/resume-builder/ResumeTemplates";
import type { ResumeData } from "@shared/schema";
import "./resumeBuilder.page.css";

const steps = [
  { component: StreamSelection, name: "Education field", group: "Setup" },
  { component: DegreeSelection, name: "Degree", group: "Setup" },
  { component: JobRoleSelection, name: "Target role", group: "Setup" },
  { component: ToneSelection, name: "Writing tone", group: "Setup" },
  { component: PersonalInfoStep, name: "Contact information", group: "Content" },
  { component: ProfileSummaryStep, name: "Summary", group: "Content" },
  { component: EducationStep, name: "Education", group: "Content" },
  { component: SkillsStep, name: "Skills", group: "Content" },
  { component: ExperienceStep, name: "Experience", group: "Content" },
  { component: ProjectsStep, name: "Projects", group: "Content" },
  { component: CertificationsStep, name: "Certifications", group: "Content" },
  { component: TemplateSelectionStep, name: "Template", group: "Finish" },
  { component: null, name: "Preview and export", group: "Finish" },
];
const groups = ["Setup", "Content", "Finish"];
const stepKey = resumeDraftKey + "-step";
const furthestKey = resumeDraftKey + "-furthest-step";

function readProgress() {
  const empty = { current: 0, furthest: 0 };
  try {
    if (!sessionStorage.getItem(resumeDraftKey)) return empty;
    const valid = (step: number) => Number.isInteger(step) && step >= 0 && step < steps.length;
    const current = Number(sessionStorage.getItem(stepKey));
    const furthest = Number(sessionStorage.getItem(furthestKey));
    if (!valid(current)) return empty;
    return { current, furthest: valid(furthest) ? Math.max(current, furthest) : current };
  } catch {
    return empty;
  }
}

function DraftSnapshot({ data }: { data: ResumeData }) {
  const name = [data.firstName, data.lastName].filter(Boolean).join(" ");
  const template = resumeTemplates.find(({ id }) => id === data.templateId);
  return (
    <aside className="resume-preview-rail" aria-labelledby="draft-preview-title">
      <div className="resume-preview-heading">
        <FileText size={17} aria-hidden="true" />
        <h2 id="draft-preview-title">Draft at a glance</h2>
      </div>
      <div className="resume-mini-sheet">
        <header>
          <h3>{name || "Your name"}</h3>
          <p>{data.targetJobRole || "Your target role"}</p>
          {data.email && <p>{data.email}</p>}
        </header>
        {data.summary ? <p className="resume-mini-summary">{data.summary}</p> : (
          <div className="resume-mini-lines" aria-hidden="true"><span /><span /><span /></div>
        )}
        <div className="resume-mini-section">
          <p>Education</p>
          <span>{data.education[0]?.degree || data.degree || "Your degree"}</span>
        </div>
        <div className="resume-mini-section">
          <p>Skills</p>
          <span>{data.skills.slice(0, 4).map(({ name: skill }) => skill).join(" · ") || "Your skills"}</span>
        </div>
        {data.experience[0] && <div className="resume-mini-section">
          <p>Experience</p>
          <span>{data.experience[0].title || data.experience[0].company}</span>
        </div>}
      </div>
      <p className="resume-preview-note">{template?.name} template <span aria-hidden="true">·</span> Full layout at export</p>
    </aside>
  );
}

export default function ResumeBuilder() {
  const { resumeData, updateResumeData, resetResumeData } = useResume();
  const [params, setParams] = useSearchParams();
  const [progress, setProgress] = useState(readProgress);
  const panel = useRef<HTMLElement>(null);
  const navigationRequested = useRef(false);
  const { current, furthest } = progress;
  const currentStep = steps[current];
  const CurrentStep = currentStep.component;
  const final = !CurrentStep;

  useEffect(() => {
    try {
      sessionStorage.setItem(stepKey, String(current));
      sessionStorage.setItem(furthestKey, String(furthest));
    } catch { /* The open form remains usable. */ }
  }, [current, furthest]);

  useEffect(() => {
    if (!navigationRequested.current) return;
    navigationRequested.current = false;
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView?.({ block: "start" });
  }, [current]);

  useEffect(() => {
    const templateId = resumeTemplates.find(({ id }) => id === params.get("template"))?.id;
    if (!templateId) return;
    updateResumeData({ templateId });
    const remaining = new URLSearchParams(params);
    remaining.delete("template");
    setParams(remaining, { replace: true });
  }, [params, setParams, updateResumeData]);

  function moveTo(step: number) {
    if (step === current || step < 0 || step >= steps.length) return;
    navigationRequested.current = true;
    setProgress((previous) => ({ current: step, furthest: Math.max(previous.furthest, step) }));
  }

  function updateStep(changes: Partial<ResumeData>) {
    const changesStream = changes.stream !== undefined && changes.stream !== resumeData.stream;
    const changesDegree = changes.degree !== undefined && changes.degree !== resumeData.degree;
    if (changesStream || changesDegree) setProgress((previous) => ({ ...previous, furthest: previous.current }));
    updateResumeData(changes);
  }

  return (
    <div className="workspace resumeBuilderRoot">
      <WorkspaceHeader />
      <main className="work-wrap work-main resume-main">
        <div className="resume-workspace-intro">
          <WorkspaceHero title="Resume editor" description={"Step " + (current + 1) + " of " + steps.length + " · " + currentStep.name} compact />
        </div>
        <div data-final={final || undefined} className="resume-workspace-grid">
          <aside className="resume-progress-rail" aria-labelledby="resume-progress-title">
            <div className="resume-rail-progress">
              <h2 id="resume-progress-title">Resume sections</h2>
              <Progress value={(current + 1) * 100 / steps.length} aria-label="Resume step" className="resume-progress-track" />
            </div>
            <div className="resume-mobile-steps">
              <label className="sr-only" htmlFor="resume-section-select">Resume section</label>
              <select value={current} id="resume-section-select" onChange={(event) => moveTo(Number(event.target.value))}>
                {groups.map((group) => <optgroup key={group} label={group}>
                  {steps.map((step, index) => step.group === group && (
                    <option key={step.name} value={index} disabled={index > furthest}>{step.name}</option>
                  ))}
                </optgroup>)}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
            <nav className="resume-steps-list" aria-label="Resume sections">
              {groups.map((group) => <div key={group} className="resume-step-group">
                <p>{group}</p>
                <ol>
                  {steps.map((step, index) => step.group === group && (
                    <li key={step.name}>
                      <button type="button" disabled={index > furthest} aria-current={index === current ? "step" : undefined}
                        onClick={() => moveTo(index)}>
                        <span className="resume-step-marker" aria-hidden="true">
                          {index < furthest && index !== current ? <Check size={12} /> : index + 1}
                        </span>
                        <span>{step.name}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>)}
            </nav>
            <Link to="/resume-builder#templates" className="resume-template-link"><LayoutTemplate size={16} aria-hidden="true" /> Browse templates</Link>
          </aside>

          <section className="resume-editor-panel" aria-label={currentStep.name} tabIndex={-1} ref={panel}>
            {CurrentStep ? (
              <CurrentStep data={resumeData} updateData={updateStep} onNext={() => moveTo(current + 1)} onBack={() => moveTo(current - 1)} />
            ) : (
              <FinalPreviewStep data={resumeData} onBack={() => moveTo(current - 1)} onEdit={moveTo} onReset={() => {
                navigationRequested.current = true;
                resetResumeData();
                setProgress({ current: 0, furthest: 0 });
              }} />
            )}
          </section>
          {!final && <DraftSnapshot data={resumeData} />}
        </div>
      </main>
    </div>
  );
}
