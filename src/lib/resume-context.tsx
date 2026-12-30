import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
// changed: use relative path to local schema file
import type { ResumeData } from '../shared/schema';

interface ResumeContextType {
  resumeData: ResumeData;
  updateResumeData: (data: Partial<ResumeData>) => void;
  resetResumeData: () => void;
}

const ResumeContext = createContext<ResumeContextType | undefined>(undefined);

export const initialResumeData: ResumeData = {
  stream: "",
  subStream: "",
  degree: "",
  specialization: "",
  targetJobRole: "",
  writingTone: "",
  templateId: "modern",
  primaryColor: "#3b82f6",
  
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  location: "",
  profilePicture: "",
  linkedin: "",
  github: "",
  portfolio: "",
  
  summary: "",
  
  education: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  languages: [],
  customSections: [],
};

export const resumeDraftKey = "careerflow-resume-draft-v1";

function readDraft(): ResumeData {
  try {
    const stored = sessionStorage.getItem(resumeDraftKey);
    if (!stored) return initialResumeData;
    const draft = JSON.parse(stored);
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) return initialResumeData;
    for (const [field, fallback] of Object.entries(initialResumeData)) {
      if (Array.isArray(fallback)) {
        if (!Array.isArray(draft[field]) || draft[field].some((item: unknown) => !item || typeof item !== "object")) {
          draft[field] = fallback;
        }
      } else if (typeof draft[field] !== typeof fallback) {
        draft[field] = fallback;
      }
    }
    return draft;
  } catch {
    return initialResumeData;
  }
}

function saveDraft(data: ResumeData) {
  try {
    sessionStorage.setItem(resumeDraftKey, JSON.stringify(data));
  } catch {
    // The current editor still works when storage is full or unavailable.
  }
}

export function ResumeProvider({ children }: { children: ReactNode }) {
  const [resumeData, setResumeData] = useState(readDraft);
  const latest = useRef(resumeData);
  latest.current = resumeData;

  useEffect(() => {
    const timer = setTimeout(() => saveDraft(resumeData), 350);
    return () => clearTimeout(timer);
  }, [resumeData]);

  useEffect(() => {
    const flush = () => saveDraft(latest.current);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const updateResumeData = (data: Partial<ResumeData>) => {
    setResumeData(prev => ({ ...prev, ...data }));
  };

  const resetResumeData = () => {
    setResumeData(initialResumeData);
  };

  return (
    <ResumeContext.Provider
      value={{
        resumeData,
        updateResumeData,
        resetResumeData,
      }}
    >
      {children}
    </ ResumeContext.Provider>
  );
}

export function useResume() {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error('useResume must be used within ResumeProvider');
  }
  return context;
}
