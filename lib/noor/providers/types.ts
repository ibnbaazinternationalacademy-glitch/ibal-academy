"use client";

/* ============================================================
   NOOR — the provider contract.
   The UI and engine know no vendor. A provider receives an
   assembled request and emits events; the engine pumps them;
   the store renders them. Swapping Local Intelligence for a
   real endpoint is configuration, not surgery.
   ============================================================ */

import type { NoorAttachment, NoorContext, NoorModeId, NoorProviderId, NoorReceipt, NoorSource } from "../types";

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type GenerateRequest = {
  /** assembled, trimmed conversation — the last turn is the user's new words */
  history: ChatTurn[];
  /** real platform state — providers must never invent what this carries */
  context: NoorContext;
  mode: NoorModeId;
  /** active memory lines only (silenced lines are never sent) */
  memories: string[];
  /** an explicit tool the hand handed Noor (chip press), with the user's question */
  tool?: { id: string; question: string };
  /** what the user attached to this turn */
  attachments?: NoorAttachment[];
  /** the user's cadence preference — calm or brisk */
  speed?: "calm" | "brisk";
  signal?: AbortSignal;
};

export type GenerateEvent =
  | { type: "reasoning"; summary: string; steps?: string[] }
  | { type: "receipt"; receipt: NoorReceipt }
  | { type: "delta"; text: string }
  | { type: "done"; sources?: NoorSource[]; followUps?: string[]; model?: string }
  | { type: "error"; kind: "offline" | "no-key" | "denied" | "provider"; message: string };

export type ProviderStatus = {
  configured: boolean;
  label: string;
  detail: string;
  /** true when the provider can genuinely reach its backend right now */
  online?: boolean;
};

export type LLMProvider = {
  id: NoorProviderId;
  label: string;
  status(): ProviderStatus;
  generate(req: GenerateRequest, emit: (e: GenerateEvent) => void): Promise<void>;
};
