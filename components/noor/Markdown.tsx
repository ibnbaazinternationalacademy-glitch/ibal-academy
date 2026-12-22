"use client";

/* ============================================================
   NOOR — the message renderer.
   A premium markdown renderer with no dependency: tables,
   fenced code with copy, quotes, lists, links (http/https only),
   inline emphasis, math-lite superscripts, and Arabic rendered
   right-to-left in its own family whenever a paragraph is
   mostly Arabic. The renderer trusts no HTML — every node is
   built, never injected.
   ============================================================ */

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/* ---- inline tokenizer ------------------------------------------- */

type Inline = string | { tag: "b" | "i" | "code" | "del" | "a" | "sup" | "sub"; kids?: Inline[]; href?: string };

function inline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|~~([^~]+)~~|\^([^\s^]+)\^|_([^\s_]+)_|\[([^\]]+)\]\((https?:\/\/[^)\s]+|#[^)\s]*)\))/;
  let rest = text;
  for (;;) {
    const m = rest.match(re);
    if (!m || m.index === undefined) break;
    if (m.index > 0) out.push(rest.slice(0, m.index));
    if (m[2] !== undefined) out.push({ tag: "b", kids: [m[2]] });
    else if (m[3] !== undefined) out.push({ tag: "i", kids: [m[3]] });
    else if (m[4] !== undefined) out.push({ tag: "code", kids: [m[4]] });
    else if (m[5] !== undefined) out.push({ tag: "del", kids: [m[5]] });
    else if (m[6] !== undefined) out.push({ tag: "sup", kids: [m[6]] });
    else if (m[7] !== undefined) out.push({ tag: "sub", kids: [m[7]] });
    else if (m[8] !== undefined) out.push({ tag: "a", kids: [m[8]], href: m[9] });
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest) out.push(rest);
  return out;
}

function renderInline(nodes: Inline[], keyBase: string): React.ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${keyBase}-${i}`;
    if (typeof n === "string") return n;
    const kids = n.kids ? renderInline(n.kids, k) : null;
    switch (n.tag) {
      case "b": return <strong key={k} className="font-semibold text-[var(--l-100)]">{kids}</strong>;
      case "i": return <em key={k} className="italic">{kids}</em>;
      case "code": return <code key={k} className="mono rounded-[4px] bg-[rgba(255,255,255,0.07)] px-1.5 py-0.5 text-[0.82em] text-[var(--noor)]">{kids}</code>;
      case "del": return <del key={k} className="opacity-50">{kids}</del>;
      case "sup": return <sup key={k} className="text-[0.72em]">{kids}</sup>;
      case "sub": return <sub key={k} className="text-[0.72em]">{kids}</sub>;
      case "a": return <a key={k} href={n.href} target={n.href?.startsWith("#") ? undefined : "_blank"} rel="noopener noreferrer" className="text-[var(--noor)] underline decoration-[rgba(239,230,209,0.3)] underline-offset-2 hover:decoration-[var(--noor)]">{kids}</a>;
      default: return kids;
    }
  });
}

/* ---- Arabic detection -------------------------------------------- */

const ARABIC = /[\u0600-\u06FF\u0750-\u077F]/g;
function isArabic(text: string): boolean {
  const ar = text.match(ARABIC)?.length ?? 0;
  const letters = text.replace(/[^\p{L}]/gu, "").length;
  return letters > 0 && ar / letters > 0.4;
}

/* ---- code block with copy ------------------------------------------ */

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }).catch(() => { /* private mode — the words remain visible to copy by hand */ });
  };
  return (
    <div className="overflow-hidden rounded-[var(--r-md)] border border-[var(--l-06)]" style={{ background: "rgba(0,0,0,0.28)" }}>
      <div className="flex items-center justify-between border-b border-[var(--l-06)] px-4 py-2">
        <span className="mono text-[0.52rem] tracking-[0.16em] text-[var(--l-20)]">{(lang ?? "TEXT").toUpperCase()}</span>
        <button onClick={copy} aria-label="Copy the code" className="mono flex min-h-[28px] items-center gap-1.5 text-[0.52rem] tracking-[0.14em] text-[var(--l-40)] transition-colors hover:text-[var(--noor)]">
          {copied ? <Check size={11} strokeWidth={2} color="var(--noor)" /> : <Copy size={11} strokeWidth={1.7} />}
          {copied ? "COPIED" : "COPY"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3"><code className="mono whitespace-pre text-[0.78rem] leading-[1.75] text-[var(--l-80)]">{code}</code></pre>
    </div>
  );
}

/* ---- table ----------------------------------------------------------- */

function Table({ rows }: { rows: string[][] }) {
  if (!rows.length) return null;
  const [head, ...body] = rows;
  return (
    <div className="overflow-x-auto rounded-[var(--r-md)] border border-[var(--l-06)]">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr style={{ background: "rgba(255,255,255,0.05)" }}>
            {head.map((c, i) => <th key={i} className="mono px-4 py-2.5 text-[0.58rem] font-medium tracking-[0.12em] text-[var(--l-60)]">{renderInline(inline(c), `th${i}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {body.map((r, ri) => (
            <tr key={ri} className="border-t border-[var(--l-06)]">
              {r.map((c, ci) => <td key={ci} className="px-4 py-2.5 text-[0.84rem] leading-[1.6] text-[var(--l-80)]">{renderInline(inline(c), `td${ri}${ci}`)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---- the block parser -------------------------------------------------- */

export function Markdown({ text, base = "md" }: { text: string; base?: string }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split("\n");
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    /* fenced code */
    if (line.trimStart().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) { buf.push(lines[i]); i++; }
      i++;
      blocks.push(<CodeBlock key={`${base}-c${key++}`} code={buf.join("\n")} lang={lang || undefined} />);
      continue;
    }

    /* table */
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1])) {
      const rows: string[][] = [];
      const parseRow = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      rows.push(parseRow(line));
      i += 2;
      while (i < lines.length && lines[i].includes("|")) { rows.push(parseRow(lines[i])); i++; }
      blocks.push(<Table key={`${base}-t${key++}`} rows={rows.filter((r) => r.some(Boolean))} />);
      continue;
    }

    /* headings */
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const cls = level === 1
        ? "serif mt-5 text-[1.28rem] text-[var(--l-100)] first:mt-0"
        : level === 2
          ? "mono mt-5 text-[0.62rem] font-medium tracking-[0.18em] text-[var(--l-60)] first:mt-0"
          : "mt-4 text-[0.92rem] font-semibold text-[var(--l-100)] first:mt-0";
      blocks.push(<p key={`${base}-h${key++}`} className={cls}>{renderInline(inline(h[2]), `${base}-h${key}`)}</p>);
      i++;
      continue;
    }

    /* blockquote */
    if (line.trimStart().startsWith("> ")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith("> ")) { buf.push(lines[i].trimStart().slice(2)); i++; }
      blocks.push(
        <blockquote key={`${base}-q${key++}`} className="rounded-r-[var(--r-sm)] border-l-2 border-[rgba(239,230,209,0.4)] py-1 pl-4" style={{ background: "rgba(255,255,255,0.04)" }}>
          <p className="text-[0.88rem] italic leading-[1.8] text-[var(--l-60)]">{renderInline(inline(buf.join(" ")), `${base}-q${key}`)}</p>
        </blockquote>,
      );
      continue;
    }

    /* horizontal rule */
    if (/^\s*---+\s*$/.test(line)) {
      blocks.push(<div key={`${base}-r${key++}`} className="hairline my-2" />);
      i++;
      continue;
    }

    /* ordered list */
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      blocks.push(
        <ol key={`${base}-o${key++}`} className="flex flex-col gap-1.5 pl-1">
          {items.map((it, ii) => (
            <li key={ii} className="flex gap-3 text-[0.9rem] leading-[1.75] text-[var(--l-80)]">
              <span className="mono shrink-0 pt-[0.2em] text-[0.62rem] tracking-[0.1em] text-[var(--noor)]">{String(ii + 1).padStart(2, "0")}</span>
              <span className={isArabic(it) ? "flex-1 font-arabic" : "flex-1"} dir={isArabic(it) ? "rtl" : undefined}>{renderInline(inline(it), `${base}-o${key}-${ii}`)}</span>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    /* unordered list (also markdown bullets and Arabic dashes) */
    if (/^\s*[-•*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-•*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-•*]\s+/, "")); i++; }
      blocks.push(
        <ul key={`${base}-u${key++}`} className="flex flex-col gap-1.5 pl-1">
          {items.map((it, ii) => (
            <li key={ii} className="flex gap-3 text-[0.9rem] leading-[1.75] text-[var(--l-80)]">
              <span className="mt-[0.62em] h-1 w-1 shrink-0 rounded-full" style={{ background: "var(--noor)" }} />
              <span className={isArabic(it) ? "flex-1 font-arabic" : "flex-1"} dir={isArabic(it) ? "rtl" : undefined}>{renderInline(inline(it), `${base}-u${key}-${ii}`)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    /* blank */
    if (!line.trim()) { i++; continue; }

    /* paragraph */
    const buf: string[] = [];
    while (
      i < lines.length && lines[i].trim() &&
      !lines[i].trimStart().startsWith("```") && !lines[i].trimStart().startsWith("> ") &&
      !/^\s*[-•*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(#{1,3})\s+/.test(lines[i]) && !/^\s*---+\s*$/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1]))
    ) { buf.push(lines[i]); i++; }
    const para = buf.join(" ");
    blocks.push(
      <p
        key={`${base}-p${key++}`}
        className={`whitespace-pre-wrap text-[0.92rem] leading-[1.85] text-[var(--l-80)] ${isArabic(para) ? "font-arabic" : ""}`}
        dir={isArabic(para) ? "rtl" : undefined}
        style={isArabic(para) ? { lineHeight: 2 } : undefined}
      >
        {renderInline(inline(para), `${base}-p${key}`)}
      </p>,
    );
  }

  return <div className="flex flex-col gap-3">{blocks}</div>;
}
