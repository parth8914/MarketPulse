import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("en-IN");
const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [timezone, setTimezone] = useState(browserTimezone);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ timezone });
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const response = await apiRequest("/api/analytics/dashboard?" + params.toString());
      setData(response.data);
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [from, to, timezone, requestVersion]);

  useEffect(() => { load(); }, [load]);

  const sales = data?.permissions?.salesAnalytics;
  const marketing = data?.permissions?.marketingAnalytics;
  const kpis = data?.kpis;
  const charts = data?.charts;

  return <main className="content-shell analytics-dashboard">
    <div className="page-heading">
      <div><p className="eyebrow">MARKETPULSE BUSINESS INTELLIGENCE</p><h1>Analytics Dashboard</h1><p className="intro">A live view of company intent, sales pipeline and campaign outcomes.</p></div>
      <div className="analytics-user"><span>{user?.name} · {user?.role}</span><button className="secondary-button" onClick={() => logout()}>Sign out</button></div>
    </div>

    <section className="panel analytics-filters">
      <div><label>From<input type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)}/></label>
      <label>To<input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)}/></label>
      <label>Timezone<select value={timezone} onChange={e => setTimezone(e.target.value)}>{[...new Set([browserTimezone,"UTC","Asia/Kolkata","America/New_York","Europe/London"])].map(t=><option key={t} value={t}>{t}</option>)}</select></label>
      <button onClick={()=>setRequestVersion(v=>v+1)} disabled={loading}>Apply filters</button>
      <button className="secondary-button" onClick={()=>{setFrom("");setTo("");setTimezone(browserTimezone);setRequestVersion(v=>v+1);}} disabled={loading}>Reset</button></div>
      <p className="form-hint">{data?.range ? `Lead cohort: ${data.range.from} to ${data.range.to} (${data.range.timezone}). Company and high-intent KPIs are current snapshots.` : "Date filters apply to lead cohort and campaign-overlap metrics."}</p>
    </section>

    {error&&<section className="panel analytics-error" role="alert"><strong>Dashboard could not be loaded</strong><p>{error}</p><button onClick={()=>setRequestVersion(v=>v+1)}>Retry</button></section>}
    {loading&&!data?<section className="panel analytics-loading">Loading database analytics…</section>:null}
    {data&&<>
      <section className="analytics-kpis">
        <Kpi label="Total companies" value={number.format(kpis.totalCompanies)} hint="Active company records"/>
        <Kpi label="High-intent companies" value={number.format(kpis.highIntentCompanies)} hint="Intent score 70–100"/>
        {sales&&<>
          <Kpi label="Total leads" value={number.format(kpis.totalLeads)} hint="Created in selected period"/>
          <Kpi label="Conversion rate" value={kpis.conversionRate+"%"} hint={number.format(kpis.convertedLeads)+" converted leads"}/>
          <Kpi label="Open pipeline" value={number.format(kpis.openPipeline)} hint="Excludes Converted and Lost"/>
          <Kpi label="Revenue pipeline" value={money.format(kpis.revenuePipelineValue)} hint="Unweighted open estimated value"/>
        </>}
        {marketing&&<Kpi label="Active campaigns" value={number.format(kpis.activeCampaigns)} hint="Overlapping selected period"/>}
      </section>

      {sales&&<section className="analytics-grid">
        <ChartPanel title="Leads by status" subtitle="Current stage of leads created in the selected period"><BarChart items={charts.leadsByStatus} labelKey="status" valueKey="count" empty="No leads in this period."/></ChartPanel>
        <ChartPanel title="Monthly lead generation" subtitle={"Created at, grouped in "+data.range.timezone}><BarChart items={charts.monthlyLeadGeneration} labelKey="month" valueKey="count" empty="No lead generation data."/></ChartPanel>
      </section>}
      <section className="analytics-grid">
        <ChartPanel title="Companies by industry" subtitle="Current non-archived company inventory"><BarChart items={charts.companiesByIndustry} labelKey="_id" valueKey="count" empty="No company records."/></ChartPanel>
        <ChartPanel title="High-intent companies" subtitle="Top 10 by backend-calculated buying intent">
          {charts.highIntentCompanies.length===0?<Empty>No high-intent companies found.</Empty>:<div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Intent</th></tr></thead><tbody>{charts.highIntentCompanies.map(c=><tr key={c._id}><td>{c.name}</td><td>{c.industry}</td><td>{c.location}</td><td><strong>{c.intentScore}</strong>/100</td></tr>)}</tbody></table></div>}
        </ChartPanel>
      </section>
      {marketing&&<section className="panel analytics-section"><h2>Campaign performance</h2><p className="form-hint">Campaigns overlapping the selected period; conversions use explicit Phase 7 attribution.</p>{charts.campaignPerformance.length===0?<Empty>No campaigns overlap this period. <Link to="/campaigns">Manage campaigns</Link></Empty>:<div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Campaign</th><th>Status</th><th>Targeted</th><th>Converted</th><th>Conversion rate</th></tr></thead><tbody>{charts.campaignPerformance.map(c=><tr key={c.campaignId||c._id}><td>{c.name}</td><td>{c.status}</td><td>{number.format(c.targetedCompanies)}</td><td>{number.format(c.convertedCompanies)}</td><td>{c.conversionRate.toFixed(2)}%</td></tr>)}</tbody></table></div>}<p><Link to="/campaigns">Open campaign management</Link></p></section>}
      {sales&&<section className="panel analytics-section"><h2>Sales representative performance</h2><p className="form-hint">Metrics are restricted to records visible to your role.</p>{charts.salesRepresentativePerformance.length===0?<Empty>No sales activity in this period.</Empty>:<div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Representative</th><th>Leads</th><th>Converted</th><th>Open</th><th>Open value</th><th>Conversion</th></tr></thead><tbody>{charts.salesRepresentativePerformance.map(rep=><tr key={rep.userId}><td>{rep.name}</td><td>{number.format(rep.totalLeads)}</td><td>{number.format(rep.convertedLeads)}</td><td>{number.format(rep.openPipeline)}</td><td>{money.format(rep.revenuePipelineValue)}</td><td>{rep.conversionRate.toFixed(2)}%</td></tr>)}</tbody></table></div>}</section>}
      <p className="analytics-footnote">Analytics are calculated from current database records. Sales data is scoped to your assigned territory/team; marketing-only accounts do not receive sales pipeline metrics.</p>
    </>}
    {!loading&&data&&kpis.totalCompanies===0&&kpis.totalLeads===0&&kpis.activeCampaigns===0&&<section className="panel"><Empty>No records are available in this workspace yet. Add companies, leads or campaigns to populate analytics.</Empty></section>}
  </main>;
}

function Kpi({label,value,hint}){return <article className="analytics-kpi"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>;}
function ChartPanel({title,subtitle,children}){return <section className="panel analytics-chart-panel"><div className="analytics-panel-heading"><h2>{title}</h2><p>{subtitle}</p></div>{children}</section>;}
function Empty({children}){return <p className="analytics-empty">{children}</p>;}
function BarChart({items,labelKey,valueKey,empty}) {
  const [selected,setSelected]=useState(null);
  if(!items?.length)return <Empty>{empty}</Empty>;
  const max=Math.max(1,...items.map(item=>Number(item[valueKey]||0)));
  return <div className="analytics-bars">{items.map((item,index)=>{
    const label=item[labelKey]||"Unknown";const value=Number(item[valueKey]||0);const key=String(label);
    return <button type="button" className={"analytics-bar-row"+(selected===key?" is-selected":"")} key={key} onClick={()=>setSelected(v=>v===key?null:key)} aria-pressed={selected===key}>
      <span className="analytics-bar-label">{label}</span><span className="analytics-bar-track"><span className="analytics-bar-fill" style={{width:(value/max*100)+"%"}}/></span><strong>{number.format(value)}</strong>
    </button>;
  })}{selected&&<p className="analytics-selection">Selected: {selected}</p>}</div>;
}
