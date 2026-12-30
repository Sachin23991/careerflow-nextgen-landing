import { useState, type FormEvent } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "react-router-dom";

const listings = {
  "job-finder": {
    label: "Job title or skill",
    provider: "LinkedIn Jobs",
    search: (query: string, location: string) => "https://www.linkedin.com/jobs/search/?" + new URLSearchParams({ keywords: query, location }),
  },
  "course-recommender": {
    label: "Skill or subject",
    provider: "Coursera",
    search: (query: string) => "https://www.coursera.org/search?" + new URLSearchParams({ query }),
  },
  "college-finder": {
    label: "College, program, or city",
    provider: "Google Maps",
    search: (query: string) => "https://www.google.com/maps/search/?" + new URLSearchParams({ api: "1", query: query + " colleges" }),
  },
};

const directories = {
  "scholarship-finder": [
    { name: "National Scholarship Portal (India)", href: "https://scholarships.gov.in/" },
    { name: "EducationUSA financial aid resources", href: "https://educationusa.state.gov/your-5-steps-us-study/finance-your-us-studies" },
  ],
  mentorship: [
    { name: "ADPList mentors", href: "https://adplist.org/" },
    { name: "MentorCruise mentors", href: "https://mentorcruise.com/mentor/browse/" },
  ],
};

const commonWords = new Set("about also and are been can candidate collaborate company experience for from have help into job join more our role should strong team that the their this through use using want were will with work would years you your".split(" "));
const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#.-]*/gu)?.map((term) => term.replace(/\.$/, "")) ?? [];

function ResumeAnalyzer() {
  const [resume, setResume] = useState("");
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<{ matching: string[]; missing: string[] } | null>(null);

  function compare(event: FormEvent) {
    event.preventDefault();
    const resumeTerms = new Set(words(resume));
    const frequencies = new Map<string, number>();
    for (const word of words(description)) {
      if (word.length < 2 || /^\p{N}+$/u.test(word) || commonWords.has(word)) continue;
      frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
    }
    const keywords = [...frequencies.keys()].sort((left, right) => frequencies.get(right)! - frequencies.get(left)!).slice(0, 20);
    setResult({
      matching: keywords.filter((word) => resumeTerms.has(word)),
      missing: keywords.filter((word) => !resumeTerms.has(word)),
    });
  }

  return (
    <form onSubmit={compare} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="resume-text">Resume text</Label>
          <Textarea id="resume-text" value={resume} onChange={(event) => { setResume(event.target.value); setResult(null); }} rows={8} required maxLength={30_000} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="job-description">Job description</Label>
          <Textarea id="job-description" value={description} onChange={(event) => { setDescription(event.target.value); setResult(null); }} rows={8} required maxLength={30_000} />
        </div>
      </div>
      <Button type="submit" disabled={!resume.trim() || !description.trim()}>Compare keywords</Button>
      {result && (
        <div role="status" className="space-y-3 rounded-lg border p-4">
          <p className="font-medium">{result.matching.length} of {result.matching.length + result.missing.length} selected job keywords appear in your resume.</p>
          <p><strong>Found</strong> {result.matching.join(", ") || "None"}</p>
          <p><strong>Missing</strong> {result.missing.join(", ") || "None"}</p>
          <p className="text-sm text-muted-foreground">Add relevant terms where they accurately describe your experience. This comparison uses exact words.</p>
        </div>
      )}
    </form>
  );
}

function SearchDirectory({ tool }: { tool: keyof typeof listings }) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const listing = listings[tool];
  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (query.trim()) window.open(listing.search(query.trim(), location.trim()), "_blank", "noopener,noreferrer");
    }} className="max-w-xl space-y-4">
      <div className="space-y-2">
        <Label htmlFor="directory-query">{listing.label}</Label>
        <Input id="directory-query" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={200} required />
      </div>
      {tool === "job-finder" && (
        <div className="space-y-2">
          <Label htmlFor="job-location">Location (optional)</Label>
          <Input id="job-location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={150} />
        </div>
      )}
      <Button type="submit" disabled={!query.trim()}>Search {listing.provider}<ExternalLink className="ml-2 h-4 w-4" /></Button>
    </form>
  );
}

export function CareerTool({ tool, title, description }: { tool: string; title: string; description: string }) {
  const links = directories[tool as keyof typeof directories];
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-8">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>
      {tool === "resume-analyzer" && <ResumeAnalyzer />}
      {tool in listings && <SearchDirectory key={tool} tool={tool as keyof typeof listings} />}
      {links && (
        <ul className="space-y-2">
          {links.map(({ name, href }) => (
            <li key={href}>
              <Button asChild variant="outline">
                <a href={href} target="_blank" rel="noopener noreferrer">{name}<ExternalLink className="ml-2 h-4 w-4" /></a>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button asChild variant="link" className="px-0"><Link to="/career-assistant">Ask Sancara for help</Link></Button>
    </section>
  );
}
