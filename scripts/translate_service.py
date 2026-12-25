#!/usr/bin/env python3
"""
THE TRANSLATION COMPANION — a local, lightweight translation service
for IBAL's live talks.

WHAT THIS IS
  A small HTTP service (stdlib only at its core) that speaks the
  LibreTranslate wire shape and does real machine translation via
  argostranslate when it is installed. IBAL's /api/translate route
  forwards to it when TRANSLATE_URL points here.

WHAT AN OPERATOR MUST RUN (one-time):
    pip install argostranslate
    python3 -c "import argostranslate.package as p; p.install_from_path(...)"
    # or, simpler:
    python3 -m argostranslate.package install translate-en_ar
    python3 -m argostranslate.package install translate-ar_en
    python3 scripts/translate_service.py --port 8700
  then set TRANSLATE_URL=http://<this-host>:8700/translate in the
  deployment's environment variables.

  Without argostranslate installed the service still runs and answers
  /health truthfully (models: none) — /translate answers 503 with the
  reason. It never invents a translation.

WIRE SHAPE (LibreTranslate-compatible):
  GET  /health   -> {"ok": true, "models": ["en->ar", ...]}
  POST /translate {"q": "...", "source": "en", "target": "ar"} ->
                  {"translatedText": "..."}   |   {"error": "..."}
"""

import argparse
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# argostranslate is imported lazily and defensively — the service runs
# (and reports honestly) even before the models are installed.
_argos = None
def _load_argos():
    global _argos
    if _argos is not None:
        return _argos
    try:
        import argostranslate.translate as t
        _argos = t
    except Exception:
        _argos = False
    return _argos

def installed_pairs():
    t = _load_argos()
    if not t:
        return []
    try:
        from argostranslate import settings
        langs = t.get_installed_languages()
        pairs = []
        for src in langs:
            for tgt in src.translations:
                pairs.append(f"{src.code}->{tgt.code}")
        return sorted(set(pairs))
    except Exception:
        return []

class Handler(BaseHTTPRequestHandler):
    server_version = "IBALTranslate/1.0"

    def _send(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):  # noqa: N802 — stdlib naming
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):  # noqa: N802
        if self.path.split("?")[0] == "/health":
            self._send(200, {"ok": True, "models": installed_pairs()})
        else:
            self._send(404, {"error": "unknown path — /health, /translate"})

    def do_POST(self):  # noqa: N802
        if self.path.split("?")[0] != "/translate":
            self._send(404, {"error": "unknown path — /translate"})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b"{}"
            body = json.loads(raw.decode("utf-8") or "{}")
        except Exception as e:
            self._send(400, {"error": f"the request could not be read: {e}"})
            return
        q = (body.get("q") or body.get("text") or "").strip()
        source = (body.get("source") or body.get("from") or "auto").lower()
        target = (body.get("target") or body.get("to") or "").lower()
        if not q:
            self._send(400, {"error": "no text was given"})
            return
        if not target:
            self._send(400, {"error": "no target language was given"})
            return
        if len(q) > 5000:
            q = q[:5000]

        t = _load_argos()
        if not t:
            self._send(503, {
                "error": "argostranslate is not installed on this host — "
                         "run: pip install argostranslate && python3 -m argostranslate.package install translate-en_ar",
            })
            return
        try:
            langs = {l.code: l for l in t.get_installed_languages()}
            src = langs.get(source if source != "auto" else "en")
            if src is None:
                self._send(400, {"error": f"the source tongue \"{source}\" is not installed — installed: {', '.join(installed_pairs()) or 'none'}"})
                return
            tgt = langs.get(target)
            if tgt is None:
                self._send(400, {"error": f"the target tongue \"{target}\" is not installed — installed: {', '.join(installed_pairs()) or 'none'}"})
                return
            result = src.translate(q, tgt.code) if hasattr(src, "translate") else None
            if not result:
                self._send(503, {"error": "the model answered nothing"})
                return
            self._send(200, {"translatedText": result})
        except Exception as e:
            self._send(502, {"error": f"the model could not translate: {e}"})


def main() -> int:
    ap = argparse.ArgumentParser(description="IBAL's local translation companion")
    ap.add_argument("--port", type=int, default=int(os.environ.get("TRANSLATE_PORT", "8700")))
    ap.add_argument("--host", default=os.environ.get("TRANSLATE_HOST", "127.0.0.1"))
    args = ap.parse_args()

    pairs = installed_pairs()
    print(f"IBAL translation companion on http://{args.host}:{args.port}")
    print(f"  installed model pairs: {', '.join(pairs) if pairs else 'NONE (install argostranslate + a language package)'}")
    print(f"  wire: POST /translate {{q, source, target}} -> {{translatedText}}")
    if not pairs:
        print("  /translate will answer 503 until a model is installed — this is honest, not broken.")
    try:
        ThreadingHTTPServer((args.host, args.port), Handler).serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")
    return 0


if __name__ == "__main__":
    sys.exit(main())
