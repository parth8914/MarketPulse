import { useEffect, useState } from "react";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000")
  .replace(/\/$/, "");

export default function App() {
  const [apiState, setApiState] = useState({ status: "checking", message: "Checking API connection…" });

  useEffect(() => {
    const controller = new AbortController();

    async function checkApi() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/health`, {
          signal: controller.signal,
          headers: { Accept: "application/json" }
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "API is unavailable");
        }

        setApiState({ status: "online", message: data.message });
      } catch (error) {
        if (error.name !== "AbortError") {
          setApiState({ status: "offline", message: error.message || "Unable to reach API" });
        }
      }
    }

    checkApi();
    return () => controller.abort();
  }, []);

  return (
    <main className="page-shell">
      <section className="welcome-card" aria-labelledby="page-title">
        <div className="brand-mark" aria-hidden="true">MP</div>
        <p className="eyebrow">B2B SALES &amp; MARKETING INTELLIGENCE</p>
        <h1 id="page-title">MarketPulse</h1>
        <p className="intro">
          Your workspace for company intelligence, sales activity, and smarter growth.
        </p>
        <div className="connection" role="status" aria-live="polite">
          <span className={`status-dot ${apiState.status}`} />
          <div>
            <strong>Backend {apiState.status === "checking" ? "connection" : apiState.status}</strong>
            <p>{apiState.message}</p>
          </div>
        </div>
        <p className="footer-note">Project foundation · Phase 1</p>
      </section>
    </main>
  );
}
