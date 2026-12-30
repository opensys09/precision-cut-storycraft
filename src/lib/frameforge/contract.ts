import type { Rational } from "./time";

export type CommandName =
  | "project.open"
  | "project.save"
  | "media.import"
  | "proxy.ensure"
  | "timeline.execute"
  | "preview.seek"
  | "render.start"
  | "render.cancel"
  | "ai.plan"
  | "ai.apply"
  | "plugin.configure";

export type EventName =
  "project.changed" | "proxy.progress" | "render.progress" | "preview.ready" | "plugin.status";

export type CommandRequest<T> = Readonly<{
  apiVersion: 1;
  commandId: string;
  projectId: string;
  baseRevision: number;
  payload: T;
}>;

export type CommandError = Readonly<{ code: string; message: string; retryable: boolean }>;
export type CommandResponse<T> = Readonly<
  { ok: true; revision: number; result: T } | { ok: false; error: CommandError }
>;

export type ProjectEvent<T> = Readonly<{
  event: EventName;
  projectId: string;
  revision: number;
  jobId?: string;
  payload: T;
}>;

export type SeekCommand = Readonly<{ sequenceId: string; time: Rational }>;
