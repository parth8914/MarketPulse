// Small pure helpers are exported separately so role-scope rules can be tested without MongoDB.
export function companyAccessKind(role) {
  if (role === "Admin") return "global";
  if (role === "Sales Manager") return "team";
  if (role === "Sales Representative") return "assigned";
  if (role === "Marketing Manager") return "read-only-global";
  return "denied";
}
export function canWriteCompanies(role) {
  return ["Admin", "Sales Manager", "Sales Representative"].includes(role);
}
export function canArchiveCompanies(role) {
  return ["Admin", "Sales Manager"].includes(role);
}
