# LIVE TRANSLATION — what exists, what to run

The live rooms carry a three-piece translation stack. Each piece works
alone; together they give the hall live captions with a second tongue
underneath. Nothing fakes a word: when no engine is configured, the
rooms say so honestly.

## The three pieces

| Piece | File | What it does | Works today, no setup? |
| --- | --- | --- | --- |
| Captions (speech → text) | `lib/captions.ts` | The host's speech, written live, via the browser's own Web Speech API | Yes — Chrome/Edge desktop. Safari/Firefox refuse it and the room says so |
| Caption wire + bar | `lib/liveBus.ts` (`BusCaption`), `components/lumen/live/CaptionBar.tsx` | Final phrases ride the bus as caption events; viewers see them under the stream | Yes |
| Translation door | `app/api/translate/route.ts` | `POST /api/translate {text, to}` proxies to a LibreTranslate-compatible engine | The door exists but answers **501** until `TRANSLATE_URL` is set |
| Self-hosted engine | `scripts/translate_service.py` | A tiny stdlib HTTP service that does real translation via argostranslate | Runs today; answers `503 models: none` until models are installed |

## What runs with zero setup (today's live test)

1. Host opens the hall, taps the **captions button** (AudioLines) in the
   bottom bar (Chrome/Edge desktop).
2. The host's spoken words appear on every viewer's screen under the
   stream — English line only.
3. `/api/translate` answers 501 honestly when a viewer's device asks for
   the Arabic second line — the bar simply shows one line, never a fake.

## What to run for the full two-tongue hall (manual, ~10 minutes)

```bash
# 1 — install the engine and the two models (any host that Vercel can reach)
pip install argostranslate
python3 -m argostranslate.package install translate-en_ar
python3 -m argostranslate.package install translate-ar_en

# 2 — run the companion service
python3 scripts/translate_service.py --port 8700
curl http://127.0.0.1:8700/health   # -> {"ok": true, "models": ["ar->en", "en->ar"]}

# 3 — expose it publicly (Vercel's serverless functions must be able to
#     reach it; a tunnel is the usual answer for a home/office host)
cloudflared tunnel --url http://127.0.0.1:8700
#    -> https://<random>.trycloudflare.com

# 4 — point the platform's door at it (Vercel project env), then redeploy
TRANSLATE_URL=https://<random>.trycloudflare.com/translate
vercel deploy --prod
```

Any LibreTranslate-compatible engine serves instead — the wire shape is
`POST {q, source, target, format:"text"} → {translatedText}`.

## Full real-time speech-to-text + translation (beyond the browser)

The Web Speech API already covers live STT on Chromium with no external
service. If a self-hosted STT is ever wanted (offline hosts, other
browsers), the structure is ready for one more piece:

- Run a whisper.cpp server (`whisper-server --host 0.0.0.0 --port 9000`)
  or any WebSocket STT.
- Add `lib/stt.ts` speaking to it from the host's rig microphone track
  (the rig in `lib/broadcast.ts` is the single owner — the STT leg
  attaches an `AudioContext` tap to `rigStreamRef()`, never a second
  `getUserMedia`).
- Feed the finals into the same `handle.caption(text, lang)` call the
  Web Speech path uses — nothing downstream changes.

**What needs configuring for that piece:** a reachable whisper server +
its URL as an env var (same pattern as `TRANSLATE_URL`). It was not
built today because the browser's own STT already carries the live test;
the attachment point (`rigStreamRef()` tap) is documented here so the
piece drops in without touching the rig's ownership law.

## Notes

- `TRANSLATE_URL` is a **server-side** env var — it never reaches the
  browser; the client only ever calls `/api/translate`.
- The client (`lib/translate.ts`) caches per line and never caches a
  failure; a dead engine degrades to one-line captions, told honestly.
- The companion service answers `/health` with its installed model pairs
  — the honest check before promising a second tongue.
