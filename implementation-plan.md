# MarketPulse — Implementation Plan

> Status: Phases 1–6 have been implemented on feature branches. Runtime verification and merge status are tracked per phase below.
> Source of truth: architecture.md

## Phase 6 — Buying intent scoring engine

**Repository status:** Implemented on feature/phase-6-buying-intent-scoring; pending CI and review.

**Goal:** Calculate reproducible, backend-owned company intent scores from validated, persisted website activities.

**Backend deliverables**
- Central versioned scoring configuration for event weights, repeated-visit window, thresholds, and score cap.
- Deterministic activity-to-score mapping; client requests cannot write scores.
- Repeated-visit detection per visitor session using server timestamps and a 30-minute inactivity threshold.
- Unique event idempotency through the Activity visitorSession/eventId index.
- Full score recomputation from persisted Activity rows, with a single MongoDB aggregation snapshot.
- Atomic Company compare-and-set update using intentScoringVersion to prevent stale concurrent recalculations.
- Explainable category counts/points, repeated-visit totals, uncapped raw total, and points removed by the cap.
- Existing company list/detail APIs expose score and breakdown under existing record-level access rules.

**Tests and documentation**
- Unit tests for all weights, example calculation, classification boundaries, repeated visits, and score cap.
- Opt-in MongoDB integration test for duplicate event delivery, persisted breakdown, repeat-visit detection, and score version.
- docs/intent-scoring.md describes formulas, event flow, retry behavior, atomicity, and database compatibility.

**Acceptance checks**
- The 5 + 10 + 20 + 15 example returns 50 / Medium.
- Replayed event IDs do not create extra Activities or extra score.
- Concurrent recalculations use compare-and-set and retry rather than applying duplicate deltas.
- Score is always between 0 and 100 and classification is derived from that score.
- Company API writes reject all client-provided score and breakdown fields.
