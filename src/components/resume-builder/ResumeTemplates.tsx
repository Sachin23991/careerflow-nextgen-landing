import type { ResumeTemplate } from "@shared/schema";

export const resumeTemplates: { id: ResumeTemplate; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Serif headings and a traditional single-column layout." },
  { id: "modern", name: "Modern", description: "Two columns with a dedicated skills sidebar." },
  { id: "minimalist", name: "Minimalist", description: "A single column with clean lines and restrained accents." },
  { id: "visual", name: "Visual", description: "A full-width accent header with a prominent name." },
  { id: "ats", name: "ATS-friendly", description: "Plain headings and a single column for text extraction." },
];

export function TemplateThumbnail({ template }: { template: ResumeTemplate }) {
  return (
    <div className="resume-template-frame" data-template={template} aria-hidden="true">
      <div className="resume-template-art">
        <div className="resume-template-art-header"><span /><span /></div>
        <div className="resume-template-art-body">
          <div><b /><i /><i /><i /><b /><i /><i /></div>
          <div><b /><i /><i /><b /><i /></div>
        </div>
      </div>
    </div>
  );
}
