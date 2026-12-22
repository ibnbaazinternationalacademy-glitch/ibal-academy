"use client";

/* ============================================================
   NOOR — the library.
   Every conversation is governed here: pinned, favorite,
   filed, tagged, renamed, duplicated, exported, archived,
   let go. Search reaches into message bodies. The footer
   opens the memory, the tools, the prompt library, the
   settings — the workspace's own rooms.
   ============================================================ */

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive, ArchiveRestore, BrainCircuit, Check, Copy, Download, FolderOpen, FolderPlus,
  Keyboard, Pin, Search, Settings2, Sparkles, Star, Tag, Trash2, Wrench, X, SquarePen,
} from "lucide-react";
import { useIBAL } from "@/lib/store";
import { groupConvos, titleFrom } from "@/lib/noor/prompts";
import { download, convoToMarkdown } from "@/lib/noor/storage";
import type { NoorConversation, NoorStoreV2 } from "@/lib/noor/types";

type View = "all" | "pinned" | "favorite" | "archived" | "folder";

export function Library({
  store,
  currentId,
  onOpen,
  onNew,
  onPatch,
  onDelete,
  onDuplicate,
  onRename,
  onAddFolder,
  onRemoveFolder,
  openPanel,
}: {
  store: NoorStoreV2;
  currentId: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onPatch: (id: string, patch: Partial<NoorConversation>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onAddFolder: (name: string) => void;
  onRemoveFolder: (name: string) => void;
  openPanel: (p: "memory" | "tools" | "prompts" | "settings" | "shortcuts") => void;
}) {
  const { go } = useIBAL();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("all");
  const [folder, setFolder] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [tagFor, setTagFor] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [addingFolder, setAddingFolder] = useState(false);
  const [folderDraft, setFolderDraft] = useState("");

  const q = query.trim().toLowerCase();
  const searched = useMemo(() => {
    if (!q) return store.convos;
    return store.convos.filter((c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q)));
  }, [store.convos, q]);

  const filtered = useMemo(() => {
    let list = searched;
    if (view === "archived") list = list.filter((c) => c.archived);
    else list = list.filter((c) => !c.archived);
    if (view === "pinned") return list.filter((c) => c.pinned);
    if (view === "favorite") return list.filter((c) => c.favorite);
    if (view === "folder" && folder) return list.filter((c) => c.folder === folder);
    return list;
  }, [searched, view, folder]);

  const groups = useMemo(() => {
    const g = groupConvos(filtered);
    if (view === "archived") return { pinned: [], favorite: [], today: [], week: [], older: filtered.slice().sort((a, b) => b.updated - a.updated) };
    if (view === "folder") return { pinned: [], favorite: [], today: g.pinned.concat(g.favorite, g.today, g.week, g.older), week: [], older: [] };
    return g;
  }, [filtered, view]);

  const viewChip = (v: View, label: string, icon?: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>) => {
    const active = view === v;
    const Icon = icon;
    return (
      <button
        key={v}
        onClick={() => { setView(v); setFolder(null); }}
        className={`mono flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.52rem] tracking-[0.12em] transition-colors ${active ? "text-[var(--s-abyss)]" : "border border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
        style={active ? { background: "rgba(239,230,209,0.85)" } : undefined}
        aria-pressed={active}
      >
        {Icon && <Icon strokeWidth={1.7} size={11} />} {label}
      </button>
    );
  };

  const chip = "mono flex min-h-[32px] shrink-0 items-center rounded-full px-3 text-[0.52rem] tracking-[0.12em] transition-colors";
  const activeChip = { background: "rgba(239,230,209,0.85)", color: "var(--s-abyss)" } as const;
  const idleChip = { border: "1px solid var(--l-10)", color: "var(--l-40)" } as const;

  const rowFor = (c: NoorConversation) => {
    const isCurrent = c.id === currentId;
    if (renaming === c.id) {
      return (
        <div key={c.id} className="flex items-center gap-2 rounded-[var(--r-sm)] px-3 py-2" style={{ background: "rgba(255,255,255,0.07)" }}>
          <input
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { onRename(c.id, renameDraft); setRenaming(null); }
              if (e.key === "Escape") setRenaming(null);
            }}
            autoFocus
            className="w-full bg-transparent text-[0.8rem] text-[var(--l-100)] outline-none"
            aria-label="Rename the conversation"
          />
          <button onClick={() => { onRename(c.id, renameDraft); setRenaming(null); }} aria-label="Save the name"><Check size={13} color="var(--noor)" /></button>
        </div>
      );
    }
    return (
      <div key={c.id} className="relative">
        <button
          onClick={() => onOpen(c.id)}
          className={`group flex w-full items-center gap-2.5 rounded-[var(--r-sm)] px-3 py-2.5 text-left transition-colors ${isCurrent ? "bg-[rgba(255,255,255,0.07)]" : "hover:bg-[rgba(255,255,255,0.045)]"}`}
        >
          {c.pinned && <Pin size={11} strokeWidth={1.7} color="var(--noor)" className="shrink-0" />}
          {c.favorite && !c.pinned && <Star size={11} strokeWidth={1.7} color="var(--noor)" className="shrink-0 fill-[rgba(239,230,209,0.7)]" />}
          {c.temporary && <span className="mono shrink-0 text-[0.5rem] tracking-[0.1em] text-[var(--l-20)]" title="Temporary — remembered by no one">TMP</span>}
          <span className={`min-w-0 flex-1 truncate text-[0.8rem] ${isCurrent ? "text-[var(--l-100)]" : "text-[var(--l-60)]"}`}>{c.title}</span>
          {c.tags.length > 0 && <span className="mono hidden shrink-0 text-[0.48rem] tracking-[0.1em] text-[var(--l-20)] xl:inline">{c.tags[0].toUpperCase()}</span>}
          <span
            role="button" tabIndex={0}
            aria-label={`Conversation options: ${c.title}`}
            onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === c.id ? null : c.id); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setMenuFor(menuFor === c.id ? null : c.id); } }}
            className="mono shrink-0 px-1 text-[0.7rem] text-[var(--l-20)] opacity-0 transition-opacity hover:text-[var(--l-60)] focus-visible:opacity-100 group-hover:opacity-100"
          >
            ⋯
          </span>
        </button>
        <AnimatePresence>
          {menuFor === c.id && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="glass glass--prism absolute right-2 top-10 z-20 w-[210px] rounded-[var(--r-md)] p-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <MenuItem icon={Pin} label={c.pinned ? "Unpin" : "Pin"} onClick={() => { onPatch(c.id, { pinned: !c.pinned }); setMenuFor(null); }} />
              <MenuItem icon={Star} label={c.favorite ? "Unfavorite" : "Favorite"} onClick={() => { onPatch(c.id, { favorite: !c.favorite }); setMenuFor(null); }} />
              <MenuItem icon={SquarePen} label="Rename" onClick={() => { setRenameDraft(c.title); setRenaming(c.id); setMenuFor(null); }} />
              <MenuItem icon={Copy} label="Duplicate" onClick={() => { onDuplicate(c.id); setMenuFor(null); }} />
              <MenuItem icon={Tag} label="Add a tag" onClick={() => { setTagDraft(c.tags[0] ?? ""); setTagFor(c.id); setMenuFor(null); }} />
              <MenuItem icon={Download} label="Export as markdown" onClick={() => { download(`${c.title.replace(/[^\w -]/g, "").slice(0, 40) || "conversation"}.md`, convoToMarkdown(c), "text/markdown"); setMenuFor(null); }} />
              <div className="hairline my-1" />
              <MenuItem icon={c.archived ? ArchiveRestore : Archive} label={c.archived ? "Unarchive" : "Archive"} onClick={() => { onPatch(c.id, { archived: !c.archived, pinned: false }); setMenuFor(null); }} />
              <MenuItem icon={Trash2} label="Let it go" tone="warn" onClick={() => { onDelete(c.id); setMenuFor(null); }} />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {tagFor === c.id && (
            <motion.div
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="glass glass--prism absolute right-2 top-10 z-20 flex items-center gap-2 rounded-[var(--r-md)] px-3 py-2"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const t = tagDraft.trim().toLowerCase().slice(0, 16);
                    if (t) onPatch(c.id, { tags: Array.from(new Set([...c.tags, t])) });
                    setTagFor(null);
                  }
                  if (e.key === "Escape") setTagFor(null);
                }}
                placeholder="e.g. ramadan"
                autoFocus
                className="w-[130px] bg-transparent text-[0.76rem] text-[var(--l-100)] outline-none placeholder:text-[var(--l-20)]"
                aria-label="Add a tag"
              />
              <button onClick={() => { const t = tagDraft.trim().toLowerCase().slice(0, 16); if (t) onPatch(c.id, { tags: Array.from(new Set([...c.tags, t])) }); setTagFor(null); }} aria-label="Save the tag"><Check size={12} color="var(--noor)" /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="glass glass--veil flex h-full flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 pb-3 pt-[max(16px,env(safe-area-inset-top))] lg:pt-5">
        <p className="mono text-[0.55rem] tracking-[0.2em] text-[var(--l-20)]">NOOR · INTELLIGENCE LAYER</p>
      </div>

      <div className="px-4">
        <button
          onClick={onNew}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-[var(--r-md)] px-4 py-3 text-[0.86rem] font-medium text-[var(--s-abyss)] transition-transform active:scale-[0.985]"
          style={{ background: "linear-gradient(140deg, rgba(239,230,209,0.94), rgba(239,230,209,0.78))" }}
        >
          <SquarePen size={15} strokeWidth={1.8} /> New conversation
        </button>
      </div>

      <div className="px-4 pb-2 pt-4">
        <label className="flex items-center gap-2.5 rounded-full border border-[var(--l-10)] px-4 py-2.5">
          <Search size={13} strokeWidth={1.7} color="var(--l-20)" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles and words"
            className="w-full bg-transparent text-[0.82rem] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
            aria-label="Search conversations"
          />
          {query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={12} color="var(--l-20)" /></button>}
        </label>
      </div>

      {/* views */}
      <div className="flex flex-wrap gap-1.5 px-4 pb-2">
        {viewChip("all", "ALL")}
        {viewChip("pinned", "PINNED", Pin)}
        {viewChip("favorite", "FAVORITES", Star)}
        {viewChip("archived", "ARCHIVE", Archive)}
      </div>

      {/* folders */}
      <div className="flex flex-wrap items-center gap-1.5 px-4 pb-2">
        {store.folders.map((f) => (
          <button
            key={f}
            onClick={() => { setView("folder"); setFolder(view === "folder" && folder === f ? null : f); }}
            className={`${chip} ${view === "folder" && folder === f ? "" : "border border-[var(--l-10)] text-[var(--l-40)] hover:text-[var(--l-80)]"}`}
            style={view === "folder" && folder === f ? activeChip : idleChip}
            aria-pressed={view === "folder" && folder === f}
          >
            <span className="flex items-center gap-1.5"><FolderOpen size={11} strokeWidth={1.7} /> {f.toUpperCase()}</span>
          </button>
        ))}
        {view === "folder" && folder && (
          <button onClick={() => onRemoveFolder(folder)} className={`${chip} border border-[var(--live)] text-[var(--live)]`} aria-label={`Remove folder ${folder}`} title="Remove this folder (conversations return to unfiled)">
            <X size={11} strokeWidth={2} />
          </button>
        )}
        {addingFolder ? (
          <span className="flex items-center gap-1.5">
            <input
              value={folderDraft}
              onChange={(e) => setFolderDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { onAddFolder(folderDraft); setFolderDraft(""); setAddingFolder(false); } if (e.key === "Escape") setAddingFolder(false); }}
              placeholder="folder name"
              autoFocus
              className="mono w-[110px] rounded-full border border-[var(--l-10)] bg-transparent px-3 py-1.5 text-[0.52rem] tracking-[0.12em] text-[var(--l-80)] outline-none placeholder:text-[var(--l-20)]"
              aria-label="Name the new folder"
            />
            <button onClick={() => { onAddFolder(folderDraft); setFolderDraft(""); setAddingFolder(false); }} aria-label="Save the folder"><Check size={12} color="var(--noor)" /></button>
          </span>
        ) : (
          <button onClick={() => setAddingFolder(true)} className={`${chip} border border-dashed border-[var(--l-10)] text-[var(--l-20)] hover:text-[var(--l-60)]`} aria-label="Add a folder">
            <FolderPlus size={11} strokeWidth={1.7} /> NEW
          </button>
        )}
      </div>

      {/* the groups */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        <Group label="PINNED" convos={groups.pinned} rowFor={rowFor} />
        <Group label="FAVORITES" convos={groups.favorite} rowFor={rowFor} />
        <Group label="TODAY" convos={groups.today} rowFor={rowFor} />
        <Group label="PREVIOUS 7 DAYS" convos={groups.week} rowFor={rowFor} />
        <Group label={view === "archived" ? "ARCHIVED" : "OLDER"} convos={groups.older} rowFor={rowFor} />
        {filtered.length === 0 && (
          <p className="px-5 py-8 text-[0.82rem] leading-[1.7] text-[var(--l-20)]">
            {q
              ? "Nothing found — the words may live in a conversation let go."
              : view === "archived"
                ? "The archive is empty — nothing rests here."
                : "No conversations yet. The first question begins the library."}
          </p>
        )}
      </div>

      <div className="hairline" />
      <div className="grid grid-cols-2 gap-1 px-3 py-3">
        <FooterBtn icon={BrainCircuit} label="Memory" onClick={() => openPanel("memory")} tone="noor" />
        <FooterBtn icon={Wrench} label="Tools" onClick={() => openPanel("tools")} />
        <FooterBtn icon={Sparkles} label="Prompts" onClick={() => openPanel("prompts")} />
        <FooterBtn icon={Settings2} label="Settings" onClick={() => openPanel("settings")} />
        <FooterBtn icon={Keyboard} label="Shortcuts" onClick={() => openPanel("shortcuts")} />
        <FooterBtn icon={FolderOpen} label="Platform home" onClick={() => go("home")} />
      </div>
    </div>
  );
}

function Group({ label, convos, rowFor }: { label: string; convos: NoorConversation[]; rowFor: (c: NoorConversation) => React.ReactNode }) {
  if (!convos.length) return null;
  return (
    <div className="pt-3">
      <p className="mono px-3 pb-1.5 text-[0.5rem] tracking-[0.18em] text-[var(--l-20)]">{label}</p>
      {convos.map(rowFor)}
    </div>
  );
}

function MenuItem({ icon: Icon, label, onClick, tone }: { icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>; label: string; onClick: () => void; tone?: "warn" }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-[var(--r-sm)] px-3 py-2.5 text-left text-[0.78rem] text-[var(--l-60)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[var(--l-100)]">
      <Icon size={13} strokeWidth={1.7} color={tone === "warn" ? "var(--live)" : "var(--l-40)"} /> {label}
    </button>
  );
}

function FooterBtn({ icon: Icon, label, onClick, tone }: { icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>; label: string; onClick: () => void; tone?: string }) {
  return (
    <button
      onClick={onClick}
      className="flex min-h-[40px] items-center gap-2.5 rounded-[var(--r-sm)] px-3 text-[0.78rem] text-[var(--l-40)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-[var(--l-100)]"
    >
      <Icon size={14} strokeWidth={1.7} color={tone === "noor" ? "var(--noor)" : undefined} /> {label}
    </button>
  );
}
