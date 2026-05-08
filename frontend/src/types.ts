export type Side = "hyperframes" | "remotion";

export interface SidePayload {
  code: string;
  generateMs: number;
  prepareMs: number;
  videoUrl?: string;
  previewUrl?: string;
  error?: { message: string; stage: "generate" | "prepare" };
}

export interface GenerateResponse {
  prompt: string;
  hyperframes: SidePayload;
  remotion: SidePayload;
}
