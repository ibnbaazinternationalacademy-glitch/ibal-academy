"use client";

/* ============================================================
   NOOR — the provider registry.
   Resolution is configuration, not surgery: the store asks for
   the provider its settings name; nothing else in the app ever
   touches a vendor shape.
   ============================================================ */

import type { NoorSettings } from "../types";
import { localProvider } from "./local";
import { openaiProvider } from "./openai";
import type { LLMProvider } from "./types";

export type { LLMProvider, ProviderStatus, GenerateRequest, GenerateEvent, ChatTurn } from "./types";
export { assemblePrompt } from "../engine";

const LOCAL = localProvider();

export function resolveProvider(settings: NoorSettings): LLMProvider {
  if (settings.provider === "openai" && settings.openai.baseUrl && settings.openai.apiKey) {
    return openaiProvider(() => settings.openai);
  }
  return LOCAL;
}
