-- 0003_turn_relay.sql
-- THE TURN DOOR — runtime-configurable relay for the seminar broadcast.
--
-- Why: viewers on phone networks sit behind symmetric NATs; STUN alone
-- cannot open a media pair there. The relay's coordinates (Cloudflare
-- Realtime TURN, or any standard TURN service) live in feature_flags
-- row key='turn' as JSON in `note`:
--   {"urls":["turn:HOST:3478?transport=udp", ...],
--    "username":"...", "credential":"..."}
-- The client (lib/broadcast.ts loadTurnConfig) merges them into every
-- RTCPeerConnection at runtime. Rotate the TURN key after each public
-- gathering — the row is readable by anonymous hands by design, so a
-- guest's browser can traverse without signing in.

-- Anonymous may read ONLY the turn row — nothing else on the table.
create policy "feature_flags_select_anon_turn"
  on feature_flags for select
  to anon
  using (key = 'turn');

-- The placeholder row: enabled, empty JSON → the client keeps STUN-only
-- until real relay coordinates are written here (no redeploy needed).
insert into feature_flags (key, label, note, enabled)
select 'turn', 'ICE TURN relay', '{}', true
where not exists (select 1 from feature_flags where key = 'turn');
