# Buying Intent Scoring Engine

## Purpose

The backend derives company intent from validated, persisted Activity records. Clients cannot submit or override intentScore, intentLevel, score breakdown, or scoring version. Existing company list and detail APIs expose the backend-owned score, classification, breakdown, and score update time.

## Central policy

The single source of truth is backend/src/config/intent-scoring.config.js (policy version 1).

| Activity | Points |
|---|---:|
| Homepage visit | 5 |
| Product page visit | 10 |
| Pricing page visit | 20 |
| Brochure download | 15 |
| Contact form submission | 30 |
| Repeated website visit | 10 |

Scores are capped at 100. Classification is Low for 0–39, Medium for 40–69, and High for 70–100.

## Repeated-visit definition

A repeated visit is a WEBSITE_VISIT event from the same server-issued VisitorSession when the previous WEBSITE_VISIT in that session occurred at least 30 minutes earlier. The first website visit in a session earns zero repeat points. Each qualifying return visit earns 10 points. The interval is measured between persisted server timestamps; client timestamps are never used. Different visitor sessions are evaluated independently.

The rule is calculated over persisted events ordered by occurredAt and a stable Activity ID tie-breaker. Duplicate events are excluded by the unique (visitorSession, eventId) index.

## Mathematical model

For a company:
- Event points = sum of configured points for every persisted non-WEBSITE_VISIT activity.
- Repeat points = qualifying repeated WEBSITE_VISIT events × 10.
- Raw score = event points + repeat points.
- Final score = min(100, raw score).
- Classification is derived only from the final score.

The required example is 5 + 10 + 20 + 15 = 50, therefore Medium.

The breakdown stores event counts and points for each category, repeated-visit count and points, rawTotal, and cappedPoints. cappedPoints is the amount removed by the 100-point ceiling.

## Event-processing lifecycle

1. Tracking endpoint validates the event allowlist, typed metadata, visitor token, origin, and company association.
2. Activity insert is the idempotency boundary. The unique visitorSession/eventId index permits one row per event key.
3. Only a newly inserted WEBSITE_VISIT updates VisitorSession.visitCount. The inactivity check and counter update are one MongoDB update pipeline using the 30-minute policy window.
4. Scoring service reads one aggregation snapshot containing total Activity count, points by event type, and repeated website visits.
5. Service computes the full score from the persisted ledger; it does not apply a blind points delta.
6. Company score, classification, breakdown, timestamp, and intentScoringVersion are written in one conditional update. intentScoringVersion is the Activity count represented by the snapshot. A compare-and-set filter makes competing recalculations retry instead of overwriting a newer snapshot.
7. If the client retries after persistence or scoring failure, the duplicate Activity is returned and scoring is recalculated from the same ledger. The score cannot be incremented twice by a retry.

## Atomicity and recovery

Activity unique index protects ingestion idempotency. Score recalculation is deterministic and replace-based, not additive. Company update is atomic and guarded by intentScoringVersion. Concurrent recalculations that read the same version cannot both replace it; the loser retries from a fresh Activity aggregation. If an Activity was committed but a request failed before scoring completed, a retry of that event triggers reconciliation.

This avoids a multi-document transaction requirement for the ingestion path. Activity records are append-only in normal application workflows. Any administrative deletion or backfill must invoke recalculateCompanyIntent for each affected company.

## API and trust boundary

- POST /api/activities/tracking/events: public, rate-limited, strict validated event ingestion.
- GET /api/companies and GET /api/companies/:id: existing authenticated, record-scoped APIs return intentScore, intentLevel, intentScoreBreakdown, and intentScoreUpdatedAt.
- Company create/update schemas are strict and reject client-provided score fields.
- Company score writes exist only in the backend scoring service.

## Database compatibility

Repeated-visit detection is implemented using a sort-and-group aggregation over the persisted website-visit timestamps. MongoDB integration test is opt-in and requires MONGODB_TEST_URI pointing to a disposable test database.

## Operational notes

Policy changes require a deliberate VERSION increment and a backfill/recalculation plan. Historical Activity.scoreWeight is retained as the points assigned at ingestion time; a policy change does not silently rewrite historical event values.
