import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Edit } from "lucide-react";
import type { ResumeData } from "@shared/schema";
import { ResumePreviewNew } from "./ResumePreviewNew";

interface FinalPreviewStepProps {
  data: ResumeData;
  onBack: () => void;
  onEdit: (step: number) => void;
  onReset: () => void;
}

export function FinalPreviewStep({ data, onBack, onEdit, onReset }: FinalPreviewStepProps) {
  const [confirm, setConfirm] = useState(false);
  const handleExport = () => window.print();

  return (
    <div className="resume-final space-y-6 animate-in fade-in duration-500">
      <div className="resume-final-heading">
        <div>
          <h2>Review your resume</h2>
          <p>Choose Save as PDF in the print dialog to export this layout.</p>
        </div>
        <div className="resume-final-actions">
          <Button variant="ghost" size="sm" onClick={onBack} data-testid="button-back">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(0)}
            data-testid="button-edit-resume"
            className="gap-2"
          >
            <Edit className="h-4 w-4" />
            Edit Resume
          </Button>
          <Button
            size="sm"
            onClick={handleExport}
            data-testid="button-export-pdf"
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      <div className="resume-print-preview">
        <div>
          <ResumePreviewNew data={data} />
        </div>
      </div>

      <div className="resume-final-footer">
        <Button
          variant="outline"
          onClick={() => setConfirm(true)}
          data-testid="button-start-over"
        >
          Clear draft
        </Button>
      </div>
      {confirm && (
        <div className="mx-auto max-w-md space-y-3 rounded-lg border bg-card p-4" role="group" aria-label="Confirm clear draft">
          <p>Clear the resume draft and return to the first step?</p>
          <div className="flex gap-2">
            <Button variant="destructive" onClick={onReset}>Clear draft</Button>
            <Button variant="outline" onClick={() => setConfirm(false)}>Keep editing</Button>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState } from "react";
