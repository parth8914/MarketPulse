# MarketPulse

MarketPulse is an educational B2B sales and marketing intelligence platform. The repository contains the Phase 1 foundation, Phase 2 authentication/authorization, Phase 3 company/account management, Phase 4 contact/lead management, Phase 5 website activity tracking, and Phase 6 buying-intent scoring engine.

## Phase 6 — Buying intent scoring

The backend computes company intent from persisted, validated website activities. The versioned scoring policy defines event weights, a 30-minute repeated-website-visit rule, Low/Medium/High thresholds, and a 100-point cap. Scores are recalculated from the Activity ledger and written using an atomic compare-and-set version so event retries cannot double-count. Company list/detail responses expose the score and explainable breakdown.

See docs/intent-scoring.md for formulas, API behavior, event processing, concurrency, and test coverage.

## Verification

Run backend tests with npm test --prefix backend, frontend tests with npm test --prefix frontend, and the frontend production build with npm run build --prefix frontend. MongoDB-backed integration tests are opt-in and require MONGODB_TEST_URI to point to a dedicated disposable test database.
