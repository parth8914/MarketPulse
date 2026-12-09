# Module 5 — Buying Intent Scoring Engine

## Purpose

Calculate a company's buying-interest score from recorded website activities. Scoring is backend-owned and scores are normalized to 0–100.

## Initial scoring rules

| Activity | Points |
|---|---:|
| Homepage visit | +5 |
| Product page visit | +10 |
| Pricing page visit | +20 |
| Brochure download | +15 |
| Contact form submission | +30 |
| Repeated website visits | +10 |

Classification: 0–39 Low Intent; 40–69 Medium Intent; 70–100 High Intent. The final score is capped at 100.

## Components

- Activity ingestion integration from Module 4.
- Intent scoring service containing the canonical rules.
- Company model fields for current score (and optional classification).
- Company details UI for score breakdown; company list UI for score and sorting.
- Optional scoring ledger or aggregation query for auditable score breakdown.

## Calculation flow

1. Activity service persists a validated event with a stable unique identity.
2. It calls the scoring service with the company and event.
3. Scoring service checks whether the event has already been processed.
4. It maps event type to points, updates the company's score, and caps it at 100.
5. It derives classification using the defined ranges.
6. Company list/details endpoints return the score and, where needed, breakdown.

A robust implementation should make duplicate detection and score update atomic (for example, a unique processed-event key and a transaction/appropriate idempotent update strategy). The brief specifically requires preventing accidental duplicate event processing.

## Important design decisions

- Keep weights and classification thresholds in one backend module/configuration rather than duplicating them in React.
- Do not accept score updates from public client requests.
- Define what counts as a repeated visit (for example, a repeat event/session rule) before implementation; the brief gives the point value but not the precise detection window.
- Decide whether historical score recomputation is supported when weights change.
- Preserve a score breakdown for explainability if the UI must show why an account has its score.

## Tests

Verify each activity's points, capped score, all threshold boundaries (39/40, 69/70, 100), unknown event behavior, repeated-visit definition, duplicate/retry safety, concurrent events, and company score persistence.
