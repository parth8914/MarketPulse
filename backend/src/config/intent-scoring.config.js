// Single source of truth for buying-intent scoring.
export const INTENT_SCORING_CONFIG = Object.freeze({
  VERSION: 1,
  MAX_SCORE: 100,
  REPEAT_VISIT_WINDOW_MS: 30 * 60 * 1000,
  REPEAT_VISIT_POINTS: 10,
  CLASSIFICATION: Object.freeze({ LOW_MAX: 39, MEDIUM_MAX: 69 }),
  EVENT_POINTS: Object.freeze({
    HOMEPAGE_VISIT: 5,
    PRODUCT_PAGE_VISIT: 10,
    PRICING_PAGE_VISIT: 20,
    BROCHURE_DOWNLOAD: 15,
    CONTACT_FORM_SUBMISSION: 30,
    WEBSITE_VISIT: 0
  }),
  BREAKDOWN_KEYS: Object.freeze({
    HOMEPAGE_VISIT: "homepageVisits",
    PRODUCT_PAGE_VISIT: "productPageVisits",
    PRICING_PAGE_VISIT: "pricingPageVisits",
    BROCHURE_DOWNLOAD: "brochureDownloads",
    CONTACT_FORM_SUBMISSION: "contactFormSubmissions",
    WEBSITE_VISIT: "repeatedWebsiteVisits"
  })
});

export function classifyIntentScore(score) {
  if (!Number.isFinite(score) || score < 0 || score > INTENT_SCORING_CONFIG.MAX_SCORE) {
    throw new RangeError("Intent score must be between 0 and 100");
  }
  if (score <= INTENT_SCORING_CONFIG.CLASSIFICATION.LOW_MAX) return "Low";
  if (score <= INTENT_SCORING_CONFIG.CLASSIFICATION.MEDIUM_MAX) return "Medium";
  return "High";
}
