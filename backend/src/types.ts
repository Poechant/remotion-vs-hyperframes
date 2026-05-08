export type Side = "hyperframes" | "remotion";

export interface SidePayload {
  code: string;
  generateMs: number;
  /** Hyperframes：preview server 启动耗时；Remotion：渲染耗时 */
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

export interface RegenerateRequest {
  side: Side;
  prompt: string;
}
