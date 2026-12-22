"use client";

import { useIBAL } from "@/lib/store";
import { ChatList } from "@/components/lumen/chat/chat";

/* ============================================================
   MESSAGES — the home of every conversation.
   Direct, groups, classrooms, institutions, live: five kinds
   of room, one quiet list. No box around the list — the
   conversations breathe on the canvas itself.
   ============================================================ */

export default function MessagesScreen() {
  const { go, toast } = useIBAL();
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col pt-2 pb-24 lg:pb-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="kicker">TWO CURRENTS OF LIGHT · WORDS THAT STAY, WORDS THAT PASS</span>
          <h1 className="serif mt-2 text-[length:var(--t-h2)] text-[var(--l-100)]">Messages</h1>
        </div>
      </div>
      <div className="mt-5 flex min-h-0 flex-1 flex-col">
        <ChatList
          onOpen={(id) => go(`messages/thread/${id}`)}
          onToast={(t, tone) => toast(t, tone)}
        />
      </div>
    </div>
  );
}
