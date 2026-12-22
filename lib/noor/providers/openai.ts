"use client";

/* ============================================================
   NOOR — the OpenAI-compatible adapter.
   Real streaming against any endpoint that speaks the
   OpenAI chat-completions shape (base_url + model + key) —
   the widest interop target, named for the standard, not for
   a vendor. The key lives in this browser only; it travels
   nowhere except the endpoint the user named.

   Every failure is honest: no key, unreachable road, bad
   answer — each names itself and falls back cleanly.
   ============================================================ */

import { assemblePrompt } from "../engine";
import type { ChatTurn, GenerateEvent, GenerateRequest, LLMProvider, ProviderStatus } from "./types";

export type OpenAIConfig = { baseUrl: string; apiKey: string; model: string };

export function openaiProvider(cfg: () => OpenAIConfig): LLMProvider {
  return {
    id: "openai",
    label: "OpenAI-compatible endpoint",
    status(): ProviderStatus {
      const c = cfg();
      if (!c.baseUrl || !c.apiKey) {
        return {
          configured: false,
          label: "OpenAI-compatible — not configured",
          detail: "Add a base URL, key and model in Settings → Intelligence. The key stays in this browser.",
          online: false,
        };
      }
      return {
        configured: true,
        label: `${c.model} @ ${c.baseUrl.replace(/^https?:\/\//, "").slice(0, 36)}`,
        detail: "Streaming through your endpoint. Tools, receipts, memory and RBAC behave exactly as with Local Intelligence.",
        online: typeof navigator !== "undefined" ? navigator.onLine : undefined,
      };
    },
    async generate(req: GenerateRequest, emit: (e: GenerateEvent) => void) {
      const c = cfg();
      if (!c.baseUrl || !c.apiKey) {
        emit({
          type: "error",
          kind: "no-key",
          message:
            "No endpoint is configured for this hand. Open Settings → Intelligence to set a base URL, key and model — or switch back to IBAL Local Intelligence, which needs nothing but this device.",
        });
        return;
      }
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        emit({ type: "error", kind: "offline", message: "The road is down — this endpoint needs the network. Local Intelligence would answer offline; switch to it in Settings if you want an answer now." });
        return;
      }

      const system = assemblePrompt(req);
      const messages: (ChatTurn | { role: "system"; content: string })[] = [
        { role: "system", content: system },
        ...req.history,
      ];

      let res: Response;
      try {
        res = await fetch(`${c.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${c.apiKey}` },
          body: JSON.stringify({ model: c.model, messages, stream: true }),
          signal: req.signal,
        });
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
        emit({ type: "error", kind: "provider", message: "The endpoint did not answer. Check the base URL — or switch back to Local Intelligence, which never leaves this device." });
        return;
      }

      if (!res.ok || !res.body) {
        emit({
          type: "error",
          kind: "provider",
          message: `The endpoint answered ${res.status}. Check the key, the model name, and the URL — or switch back to Local Intelligence.`,
        });
        return;
      }

      /* the SSE line pump — server-sent events, byte by byte */
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let acc = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            const s = line.trim();
            if (!s.startsWith("data:")) continue;
            const payload = s.slice(5).trim();
            if (payload === "[DONE]") continue;
            try {
              const j = JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] };
              const delta = j.choices?.[0]?.delta?.content;
              if (delta) {
                acc += delta;
                emit({ type: "delta", text: delta });
              }
            } catch {
              /* a malformed keep-alive line is skipped, never fatal */
            }
          }
        }
      } catch (e) {
        if ((e as Error)?.name === "AbortError") {
          emit({ type: "done", model: c.model });
          return;
        }
        emit({ type: "error", kind: "provider", message: "The stream broke mid-answer. The words so far stand; try again or switch providers." });
        return;
      }
      emit({ type: "done", model: c.model });
    },
  };
}
