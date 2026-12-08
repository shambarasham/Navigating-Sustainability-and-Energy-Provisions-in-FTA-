/**
 * @param {{status: string, citations: { role: string }[]}[]} requirements
 * @returns {{status: "Green" | "Amber" | "Red", decisiveIndex: number}}
 */
export function obligationDisposition(requirements) {
  const conflict = requirements.findIndex(({ status, citations }) =>
    status === "Contradicted" && citations.some(({ role }) => role === "conflict"));
  if (conflict >= 0) return { status: "Red", decisiveIndex: conflict };

  const unresolved = requirements.findIndex(({ status, citations }) =>
    status !== "Supported" || !citations.some(({ role }) => role === "support"));
  if (unresolved >= 0 || requirements.length === 0) {
    return { status: "Amber", decisiveIndex: unresolved };
  }

  return { status: "Green", decisiveIndex: -1 };
}
