// Browser SDK: include this module in the tracked company's website bundle.
const SESSION_STORAGE_KEY = "marketpulse_visitor_session";
const API_BASE = (value) => value.replace(/\/$/, "");

export function createMarketPulseTracker({ apiBaseUrl, siteKey }) {
  if (!apiBaseUrl || !siteKey) throw new Error("apiBaseUrl and siteKey are required");
  const base = API_BASE(apiBaseUrl);
  let sessionPromise;
  async function getSession() {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (saved) return saved;
    if (!sessionPromise) {
      sessionPromise = fetch(base + "/api/activities/tracking/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteKey }), credentials: "omit"
      }).then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Unable to start visitor session");
        sessionStorage.setItem(SESSION_STORAGE_KEY, payload.data.sessionId);
        return payload.data.sessionId;
      }).finally(() => { sessionPromise = undefined; });
    }
    return sessionPromise;
  }
  return {
    async track(eventType, { eventId = crypto.randomUUID(), pagePath = location.pathname, metadata = {} } = {}) {
      const sessionId = await getSession();
      const response = await fetch(base + "/api/activities/tracking/events", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType, sessionId, eventId, pagePath, metadata }), credentials: "omit"
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Activity tracking failed");
      return payload.data;
    }
  };
}
