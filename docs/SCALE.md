# SCALE.md — the honest capacity ledger

**Written:** 27 December 2026 · **Question asked:** can this platform host a live hall of **500 concurrent viewers**?

---

## The verdict, plainly

**Not on today's mesh — and this document refuses to pretend otherwise.**
The interface, the presence layer, the audience panel and the floating words
are now built and proven for a 500-hand hall (the labelled simulation
rehearses exactly this). But the *transport* below a 500-viewer camera stream
must be an SFU. A mesh cannot carry it, by arithmetic that no tuning escapes.
The exact SFU path and the owner's 15-minute enablement are in
`RELEASE_RUNBOOK.md §SCALE`.

## The arithmetic (why mesh cannot)

The room's transport today (`lib/broadcast.ts`) is one publisher, one
`RTCPeerConnection` per viewer:

| viewers | publisher uplink @ 2.5 Mbps (720p) | publisher uplink @ 1.2 Mbps (540p floor) |
| --- | --- | --- |
| 10 | 25 Mbps | 12 Mbps |
| 25 | 63 Mbps | 30 Mbps |
| 100 | 250 Mbps | 120 Mbps |
| **500** | **1.25 Gbps** | **600 Mbps** |

- A strong home/4G uplink is 5–40 Mbps. The mesh's honest ceiling is
  **~10–25 viewers** on a typical Nigerian uplink before frames starve.
- Chromium holds one `RTCPeerConnection` per viewer; ~250 PC objects is the
  practical per-tab ceiling even with infinite bandwidth.
- Every viewer also receives TURN relay cost on carrier NAT — relayed traffic
  multiplies again on the Cloudflare TURN budget.

The HostTools HOUSE tab therefore carries a **MESH CAPACITY meter
(real count / ~20)** — the room's own transport, told honestly, never
inflated by the simulation.

## What 500-viewer readiness actually requires

1. **SFU uplink**: one publisher → SFU; the SFU fans out to N viewers.
   **Cloudflare Calls** is the prepared path (the account already holds the
   TURN keys; Calls is the same family, see runbook §SCALE for the exact
   enablement). Alternatives that fit the same client seam: LiveKit Cloud,
   mediasoup on a small VM.
2. **Client seam, already drawn**: `lib/broadcast.ts` keeps publisher and
   subscriber behind `PublisherHandle`/`SubscriberHandle`. An SFU swaps the
   transport under those handles; the room, the authority law (signed
   envelopes), moderation, presence and chat ride unchanged — they already
   travel the bus, not the media path.
3. **Presence at 500**: presence is a 2.2 s heartbeat per hand; 500 hands
   is ~230 presence events/second on the channel — Supabase Realtime
   broadcast carries this, and the people panel already caps its rendered
   list (`sim.viewers.slice(0, 60)` posture) so the DOM never holds 500 rows.
4. **Monitoring**: the real count is the bus's own; the audience bar, the
   host's meter and the platform's `live_attendance` row all read it.

## What was actually proven, and how

- **The audience layer at 500** — `tests/e2e/audience.spec.ts` opens the
  labelled 500-hand simulation and proves the count, the banner, the geography
  section, the real-count separation and the clean dispersal.
- **The simulation's own laws** — `tests/unit/sim-audience.test.ts` (15
  tests): bounded crowds, unique ids, replayable seeds, marked comments,
  aggregate integrity.
- **The real room** — 13/13 e2e including two-hand presence, words crossing
  devices, floating pills, preferences persisting.

## The honesty law of this document

The simulation exists **only** to rehearse the interface at scale. It is
labelled at every surface, lives only on the screen that turned it on, and
never touches a count, an attendance row, an analytic or the kept record.
Until the SFU lands, **no claim of 500-viewer production streaming is made
by this platform.**
