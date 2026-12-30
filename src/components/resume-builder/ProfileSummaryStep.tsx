import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Sparkles } from "lucide-react";
import type { ResumeData } from "@shared/schema";

interface ProfileSummaryStepProps {
  data: ResumeData;
  updateData: (data: Partial<ResumeData>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function ProfileSummaryStep({ data, updateData, onNext, onBack }: ProfileSummaryStepProps) {
  const generateSummary = () => {
    const education = [data.degree, data.specialization].filter(Boolean).join(" in ");
    const goal = data.targetJobRole || "a new role";
    const openers = {
      professional: `Seeking opportunities as ${goal}.`,
      student: `Interested in starting a career as ${goal}.`,
      creative: `Looking to bring a fresh perspective to ${goal}.`,
      confident: `Focused on pursuing my next opportunity as ${goal}.`,
      friendly: `Excited to learn and contribute as ${goal}.`,
      bold: `Ready to take on new challenges as ${goal}.`,
      humble: `Looking to develop my skills as ${goal}.`,
    };
    const intro = openers[data.writingTone || "professional"];
    const skills = data.skills.slice(0, 5).map((skill) => skill.name).join(", ");
    updateData({ summary: [
      intro,
      education && `My academic background includes ${education}.`,
      skills && `My skills include ${skills}.`,
    ].filter(Boolean).join(" ") });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          data-testid="button-back"
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold">Professional Summary</h2>
        <p className="text-muted-foreground">
          Write a compelling summary highlighting your strengths
        </p>
      </div>

      <div className="max-w-3xl mx-auto space-y-4">
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="space-y-2 flex-1">
              <p className="text-sm font-medium">Summary starter</p>
              <p className="text-sm text-muted-foreground">
                Start with your target role, education, and writing tone. Add a specific example of your work.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={generateSummary}
                data-testid="button-generate-summary"
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                Draft summary
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-2">
          <Label htmlFor="summary">Professional Summary</Label>
          <Textarea
            id="summary"
            value={data.summary}
            onChange={(e) => updateData({ summary: e.target.value })}
            placeholder="Write a brief professional summary highlighting your key strengths, experience, and what makes you a great fit for your target role..."
            rows={8}
            data-testid="input-summary"
          />
          <p className="text-xs text-muted-foreground">
            Tip: Keep it concise (3-4 sentences) and focus on your unique value proposition
          </p>
        </div>

        <div className="flex justify-end pt-4">
          <Button
            size="lg"
            onClick={onNext}
            disabled={!data.summary.trim()}
            data-testid="button-next"
          >
            Continue to Education
          </Button>
        </div>
      </div>
    </div>
  );
}
