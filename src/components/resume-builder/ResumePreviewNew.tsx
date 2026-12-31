import type { ReactNode } from "react";
import type { ResumeData } from "@shared/schema";

function dateRange(start?: string, end?: string, current?: boolean) {
  return [start, current ? "Present" : end].filter(Boolean).join(" – ");
}

function Section({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="border-b pb-1 text-sm font-semibold uppercase tracking-wide" style={{ color, borderColor: color }}>{title}</h2>
      {children}
    </section>
  );
}

export function ResumePreviewNew({ data }: { data: ResumeData }) {
  const template = data.templateId;
  const modern = template === "modern";
  const ats = template === "ats";
  const accent = ats ? "#111827" : data.primaryColor || "#3b82f6";
  const name = [data.firstName, data.lastName].filter(Boolean).join(" ") || "Your Name";
  const contacts = [data.email, data.phone, data.location, data.linkedin, data.github, data.portfolio].filter(Boolean);
  const details = [data.degree, data.specialization].filter(Boolean).join(" · ");

  const contactList = contacts.length > 0 && (
    <ul className={modern ? "space-y-1 break-words text-sm" : "flex flex-wrap gap-x-4 gap-y-1 break-words text-sm"}>
      {contacts.map((contact, index) => <li key={index}>{contact}</li>)}
    </ul>
  );
  const skills = data.skills.length > 0 && (
    <Section title="Skills" color={accent}>
      <p>{data.skills.map((skill) => skill.name).join(" · ")}</p>
    </Section>
  );
  const languages = !!data.languages?.length && (
    <Section title="Languages" color={accent}>
      <p>{data.languages.map((language) => [language.language, language.proficiency].filter(Boolean).join(" – ")).join(" · ")}</p>
    </Section>
  );

  return (
    <article data-template={template} className="resume-document min-h-[900px] space-y-5 break-words p-5 text-sm leading-relaxed sm:p-8"
      style={{ fontFamily: template === "classic" ? "Georgia, serif" : "Inter, Arial, sans-serif" }}>
      <header className="resume-document-heading flex flex-wrap items-center gap-4 border-b pb-4"
        style={{ borderColor: accent, backgroundColor: template === "visual" ? "color-mix(in srgb, " + accent + " 18%, white)" : undefined }}>
        {!ats && data.profilePicture && <img src={data.profilePicture} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{name}</h1>
          {data.targetJobRole && <p className="text-lg" style={{ color: accent }}>{data.targetJobRole}</p>}
          {!modern && contactList}
        </div>
      </header>

      <div className={modern ? "grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] print:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : "space-y-5"}>
        {modern && (
          <aside className="min-w-0 space-y-5 border-l-2 pl-3" style={{ borderColor: accent }}>
            {contactList && <Section title="Contact" color={accent}>{contactList}</Section>}
            {skills}
            {languages}
          </aside>
        )}
        <div className="min-w-0 space-y-5">
          {data.summary && <Section title="Summary" color={accent}><p className="whitespace-pre-line">{data.summary}</p></Section>}
          {!modern && skills}
          {data.experience.length > 0 && (
            <Section title="Experience" color={accent}>
              {data.experience.map((item) => (
                <div key={item.id} className="pb-2">
                  <h3 className="font-semibold">{item.title} {item.company && `· ${item.company}`}</h3>
                  <p className="text-muted-foreground">{[item.location, dateRange(item.startDate, item.endDate, item.current)].filter(Boolean).join(" · ")}</p>
                  <p className="whitespace-pre-line">{item.description}</p>
                  {!!item.achievements?.length && <ul className="list-disc pl-5">{item.achievements.map((text, index) => <li key={index}>{text}</li>)}</ul>}
                </div>
              ))}
            </Section>
          )}
          {(data.education.length > 0 || details) && (
            <Section title="Education" color={accent}>
              {data.education.length === 0 && <p>{details}</p>}
              {data.education.map((item) => (
                <div key={item.id} className="pb-2">
                  <h3 className="font-semibold">{item.degree}</h3>
                  <p>{[item.institution, item.location, dateRange(item.startYear, item.endYear, item.current), item.gpa].filter(Boolean).join(" · ")}</p>
                  {item.achievements && <p className="whitespace-pre-line">{item.achievements}</p>}
                </div>
              ))}
            </Section>
          )}
          {data.projects.length > 0 && (
            <Section title="Projects" color={accent}>
              {data.projects.map((item) => (
                <div key={item.id} className="pb-2">
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="whitespace-pre-line">{item.description}</p>
                  <p>{[item.technologies.join(", "), dateRange(item.startDate, item.endDate), item.link].filter(Boolean).join(" · ")}</p>
                </div>
              ))}
            </Section>
          )}
          {data.certifications.length > 0 && (
            <Section title="Certifications" color={accent}>
              {data.certifications.map((item) => (
                <div key={item.id} className="pb-2">
                  <h3 className="font-semibold">{item.name}</h3>
                  <p>{[item.issuer, dateRange(item.date, item.expiryDate), item.credentialId, item.link].filter(Boolean).join(" · ")}</p>
                </div>
              ))}
            </Section>
          )}
          {!modern && languages}
          {data.customSections?.map((section) => (
            <Section key={section.id} title={section.title} color={accent}><p className="whitespace-pre-line">{section.content}</p></Section>
          ))}
        </div>
      </div>
    </article>
  );
}
