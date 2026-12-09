export const LEAD_TRANSITIONS = Object.freeze({
  New: Object.freeze(["Contacted", "Lost"]),
  Contacted: Object.freeze(["Qualified", "Lost"]),
  Qualified: Object.freeze(["Proposal", "Lost"]),
  Proposal: Object.freeze(["Negotiation", "Lost"]),
  Negotiation: Object.freeze(["Converted", "Lost"]),
  Converted: Object.freeze([]),
  Lost: Object.freeze([])
});
export function canTransitionLead(from, to) {
  return LEAD_TRANSITIONS[from]?.includes(to) === true;
}
