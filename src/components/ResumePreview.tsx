import { ResumePreviewNew } from "./resume-builder/ResumePreviewNew";
import type { ResumeData } from "@shared/schema";

export const ResumePreview = ({ data }: { data: ResumeData }) => <ResumePreviewNew data={data} />;
