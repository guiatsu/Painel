export type ServiceEntry = {
  id: string;
  sequence: number;
  description: string;
  amountCents: number;
};

export type ServiceGroup = {
  entries: ServiceEntry[];
  totalCents: number;
};

export function groupServicesByTarget(
  entries: ServiceEntry[],
  targetCents: number,
): { groups: ServiceGroup[]; pending: ServiceEntry[] } {
  const ordered = [...entries].sort((a, b) => a.sequence - b.sequence);
  if (!Number.isSafeInteger(targetCents) || targetCents <= 0) {
    return { groups: [], pending: ordered };
  }

  const groups: ServiceGroup[] = [];
  let current: ServiceEntry[] = [];
  let totalCents = 0;

  for (const entry of ordered) {
    current.push(entry);
    totalCents += entry.amountCents;
    if (totalCents >= targetCents) {
      groups.push({ entries: current, totalCents });
      current = [];
      totalCents = 0;
    }
  }

  return { groups, pending: current };
}

export function createManualGroup(
  entries: ServiceEntry[],
  selectedIds: string[],
): ServiceGroup {
  const selected = new Set(selectedIds);
  const grouped = entries
    .filter((entry) => selected.has(entry.id))
    .sort((a, b) => a.sequence - b.sequence);

  return {
    entries: grouped,
    totalCents: grouped.reduce((sum, entry) => sum + entry.amountCents, 0),
  };
}

export function parseAmountToCents(input: string): number | null {
  const value = input.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!value) return null;

  const hasComma = value.includes(",");
  const valid = hasComma
    ? /^(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}$/.test(value)
    : /^\d+(?:\.\d{1,2})?$/.test(value);
  if (!valid) return null;

  const normalized = hasComma
    ? value.replace(/\./g, "").replace(",", ".")
    : value;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}
