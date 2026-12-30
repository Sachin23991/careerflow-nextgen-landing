import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Upload, User, ArrowLeft } from "lucide-react";
import type { ResumeData } from "@shared/schema";

interface PersonalInfoStepProps {
  data: ResumeData;
  updateData: (data: Partial<ResumeData>) => void;
  onNext: () => void;
  onBack: () => void;
}

export function PersonalInfoStep({ data, updateData, onNext, onBack }: PersonalInfoStepProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const upload = useRef(0);
  const [photoStatus, setPhotoStatus] = useState<"ready" | "loading" | "error">("ready");

  useEffect(() => () => { upload.current++; }, []);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const current = ++upload.current;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      setPhotoStatus("error");
      return;
    }
    setPhotoStatus("loading");
    try {
      const image = await createImageBitmap(file);
      try {
        if (upload.current !== current) return;
        const scale = Math.min(1, 480 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw Error("Could not resize the photo.");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        updateData({ profilePicture: canvas.toDataURL("image/jpeg", 0.84) });
        setPhotoStatus("ready");
      } finally {
        image.close();
      }
    } catch {
      if (upload.current === current) setPhotoStatus("error");
    }
  }

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim());
  const canProceed = Boolean(data.firstName.trim() && data.lastName.trim() && validEmail && data.phone.trim() && data.location.trim());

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
        <h2 className="text-3xl font-bold">Personal Information</h2>
        <p className="text-muted-foreground">Tell us about yourself</p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-24 w-24">
            <AvatarImage src={data.profilePicture} />
            <AvatarFallback className="text-2xl">
              <User className="h-12 w-12" />
            </AvatarFallback>
          </Avatar>
          
          <div>
            <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={photoStatus === "loading"} data-testid="button-upload-photo" className="gap-2">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {photoStatus === "loading" ? "Preparing photo…" : "Upload photo"}
            </Button>
            {data.profilePicture && (
              <Button type="button" variant="ghost" size="sm" disabled={photoStatus === "loading"} onClick={() => {
                updateData({ profilePicture: "" });
                setPhotoStatus("ready");
              }}>Remove</Button>
            )}
            <input
              ref={fileInput}
              id="photo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void handleFileChange(event)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Optional. Choose an image up to 8 MB.
            </p>
            {photoStatus === "error" && <p role="alert" className="text-xs text-destructive">This photo could not be used. Try a JPG or PNG under 8 MB.</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">First Name *</Label>
            <Input
              id="firstName"
              value={data.firstName}
              onChange={(e) => updateData({ firstName: e.target.value })}
              placeholder="John"
              data-testid="input-first-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName">Last Name *</Label>
            <Input
              id="lastName"
              value={data.lastName}
              onChange={(e) => updateData({ lastName: e.target.value })}
              placeholder="Doe"
              data-testid="input-last-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={data.email}
              aria-invalid={Boolean(data.email) && !validEmail}
              onChange={(e) => updateData({ email: e.target.value })}
              placeholder="john@example.com"
              data-testid="input-email"
            />
            {data.email && !validEmail && <p className="text-xs text-muted-foreground">Use an address like name@example.com.</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone *</Label>
            <Input
              id="phone"
              type="tel"
              value={data.phone}
              onChange={(e) => updateData({ phone: e.target.value })}
              placeholder="+91 98765 43210"
              data-testid="input-phone"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="location">Location *</Label>
            <Input
              id="location"
              value={data.location}
              onChange={(e) => updateData({ location: e.target.value })}
              placeholder="Mumbai, Maharashtra"
              data-testid="input-location"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="linkedin">LinkedIn</Label>
            <Input
              id="linkedin"
              value={data.linkedin || ''}
              onChange={(e) => updateData({ linkedin: e.target.value })}
              placeholder="linkedin.com/in/johndoe"
              data-testid="input-linkedin"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="github">GitHub</Label>
            <Input
              id="github"
              value={data.github || ''}
              onChange={(e) => updateData({ github: e.target.value })}
              placeholder="github.com/johndoe"
              data-testid="input-github"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="portfolio">Portfolio/Website</Label>
            <Input
              id="portfolio"
              value={data.portfolio || ''}
              onChange={(e) => updateData({ portfolio: e.target.value })}
              placeholder="johndoe.com"
              data-testid="input-portfolio"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button
            size="lg"
            onClick={onNext}
            disabled={!canProceed || photoStatus === "loading"}
            data-testid="button-next"
          >
            Continue to Summary
          </Button>
        </div>
      </div>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
