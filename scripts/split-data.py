#!/usr/bin/env python3
"""Split lib/data.ts: move heavy corpus out of the eager bundle.
Reads lib/data.ts, cuts marked ranges into domain modules, rewrites
data.ts as core + barrel, and points eager importers at data-core."""
import re, os

SRC = "lib/data.ts"
lines = open(SRC).read().splitlines(keepends=True)

def find(pred):
    for i, l in enumerate(lines):
        if pred(l):
            return i
    raise SystemExit(f"marker not found")

def end_of_block(start):
    """end line (exclusive) = line before the next top-level marker after start"""
    for j in range(start + 1, len(lines)):
        if re.match(r"^(export )?(const |type |function |import |/\* =)", lines[j]) and j > start + 1:
            # skip contiguous comment lines belonging to next decl? keep simple: cut at next decl or comment banner
            return j
    return len(lines)

# ---- 1. quran corpus: READER_PARAGRAPHS .. before NOOR_TOOLS
q_start = find(lambda l: l.startswith("export const READER_PARAGRAPHS"))
q_end = find(lambda l: l.startswith("export const NOOR_TOOLS"))
# ---- 2. conversations block: LAB_CONVO .. before LIBRARY
c_start = find(lambda l: l.startswith("export const LAB_CONVO"))
c_end = find(lambda l: l.startswith("export const LIBRARY"))
# ---- 3. learn block: TRANSCRIPT .. before POSTS
l_start = find(lambda l: l.startswith("export const TRANSCRIPT"))
l_end = find(lambda l: l.startswith("export const POSTS"))
# ---- 4. ops block: type PlatformUser .. EOF
o_start = find(lambda l: l.startswith("export type PlatformUser"))
o_end = len(lines)

quran_txt  = "".join(lines[q_start:q_end])
conv_txt   = "".join(lines[c_start:c_end])
learn_txt  = "".join(lines[l_start:l_end])
ops_txt    = "".join(lines[o_start:o_end])

# heavy modules import shared types from data-core
conv_head = '''import type { Conversation, Msg, MsgKind, PollOption, Group } from "@/lib/data-core";

'''
learn_head = '''import type { QuizQ, Lesson } from "@/lib/data-core";

'''
os.makedirs("lib/data", exist_ok=True)
open("lib/data/quran.ts", "w").write(
    '/* heavy Qurʾān corpus — loaded only by the Qurʾān wing */\n' + quran_txt)
open("lib/data/conversations.ts", "w").write(conv_head + conv_txt)
open("lib/data/learn.ts", "w").write(learn_head + learn_txt)
open("lib/data/ops.ts", "w").write(
    '/* operations data — loaded only by the Operations Center */\n' + ops_txt)

# ---- rebuild data.ts: everything except the cut ranges, plus barrel re-exports
keep = []
cut_ranges = [(q_start, q_end), (c_start, c_end), (l_start, l_end), (o_start, o_end)]
for i, l in enumerate(lines):
    if any(a <= i < b for a, b in cut_ranges):
        continue
    keep.append(l)
core_txt = "".join(keep).rstrip() + "\n"
open("lib/data-core.ts", "w").write(core_txt)

barrel = core_txt  # data.ts = core + re-exports
barrel += '''
/* the heavy wings — Qurʾān corpus, conversations, learn banks, ops tables.
   Eager surfaces import from data-core; the barrel keeps every existing
   `@/lib/data` import working for the lazily-loaded screens. */
export * from "@/lib/data/quran";
export * from "@/lib/data/conversations";
export * from "@/lib/data/learn";
export * from "@/lib/data/ops";
'''
open(SRC, "w").write(barrel)

# ---- repoint eager importers
repoints = {
    "components/app/NoorOverlay.tsx": [('from "@/lib/data"', 'from "@/lib/data-core"')],
    "components/screens/home/StudentHome.tsx": [('from "@/lib/data"', 'from "@/lib/data-core"')],
    "components/app/Overlays.tsx": [('from "@/lib/data"', 'from "@/lib/data-core"')],
    "lib/store.tsx": [('from "@/lib/data"', 'from "@/lib/data-core"')],
}
for path, subs in repoints.items():
    src = open(path).read()
    for a, b in subs:
        src = src.replace(a, b)
    open(path, "w").write(src)

# quran.ts needs nothing external; conversations/learn reference types in core.
# types that moved but are still referenced in core: none (core keeps its own copies where used).
print("split done")
