import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileP = promisify(execFile);

export interface ClaudeCallResult {
  text: string;
  ms: number;
}

/**
 * Calls the local `claude` CLI in non-interactive print mode, reusing the
 * user's existing Pro/Max OAuth session. No API key needed.
 *
 * --output-format json gives us a machine-parseable result with .result string.
 * --max-turns 1 prevents tool-use loops; we just want a single response.
 */
export async function callClaude(
  systemPrompt: string,
  userPrompt: string,
): Promise<ClaudeCallResult> {
  const start = Date.now();

  const args = [
    "-p",
    userPrompt,
    "--system-prompt",
    systemPrompt,
    "--output-format",
    "json",
    "--max-turns",
    "1",
  ];

  const { stdout } = await execFileP("claude", args, {
    maxBuffer: 32 * 1024 * 1024,
    timeout: 120_000,
  });

  const parsed = JSON.parse(stdout) as { result?: string; error?: string };
  if (parsed.error) {
    throw new Error(`Claude CLI error: ${parsed.error}`);
  }
  if (typeof parsed.result !== "string") {
    throw new Error(
      "Claude CLI returned no result field. stdout=" + stdout.slice(0, 500),
    );
  }

  return {
    text: parsed.result,
    ms: Date.now() - start,
  };
}

/**
 * Strip Markdown code fences if Claude wraps the output despite our system
 * prompt asking for raw output. Returns the inner code if a single fenced
 * block dominates; otherwise returns input as-is.
 */
export function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  // Match ```lang\n ... \n```
  const match = trimmed.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```$/);
  if (match) return match[1];
  // Multiple fences? Take the first one.
  const firstFence = trimmed.match(/```[a-zA-Z0-9_-]*\n([\s\S]*?)\n```/);
  if (firstFence && trimmed.length - firstFence[0].length < 50) {
    return firstFence[1];
  }
  return trimmed;
}
