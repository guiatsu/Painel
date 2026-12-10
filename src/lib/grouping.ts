export type ServiceEntry = {
  id: string;
  sequence: number;
  description: string;
  date: string;
  amountCents: number;
};

export type ServiceGroup = {
  entries: ServiceEntry[];
  totalCents: number;
};

export function buildServiceEntry(draft: {
  id: string;
  sequence: number;
  description: string;
  date: string;
  amountText: string;
}): ServiceEntry | null {
  const amountCents = parseAmountToCents(draft.amountText);
  if (amountCents === null) return null;

  return {
    id: draft.id,
    sequence: draft.sequence,
    description: draft.description.trim(),
    date: draft.date,
    amountCents,
  };
}

export function localDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function groupServicesByTarget(
  entries: ServiceEntry[],
  targetCents: number,
): { groups: ServiceGroup[]; pending: ServiceEntry[] } {
  let pending = [...entries].sort((a, b) => a.sequence - b.sequence);
  if (!Number.isSafeInteger(targetCents) || targetCents <= 0) {
    return { groups: [], pending };
  }

  const groups: ServiceGroup[] = [];
  while (true) {
    const group = findClosestGroup(pending, targetCents);
    if (!group) break;
    groups.push(group);
    const groupedIds = new Set(group.entries.map((entry) => entry.id));
    pending = pending.filter((entry) => !groupedIds.has(entry.id));
  }

  groups.sort((a, b) => a.entries[0]!.sequence - b.entries[0]!.sequence);
  return { groups, pending };
}

function findClosestGroup(entries: ServiceEntry[], targetCents: number): ServiceGroup | null {
  let belowTotal = 0;
  let largestBelowTarget = 0;
  let smallestAtOrAbove: ServiceEntry | null = null;

  for (const entry of entries) {
    if (entry.amountCents >= targetCents) {
      if (!smallestAtOrAbove || entry.amountCents < smallestAtOrAbove.amountCents) {
        smallestAtOrAbove = entry;
      }
      continue;
    }

    if (entry.amountCents <= 0) continue;
    largestBelowTarget = Math.max(largestBelowTarget, entry.amountCents);
    if (belowTotal < targetCents) {
      belowTotal = entry.amountCents >= targetCents - belowTotal
        ? targetCents
        : belowTotal + entry.amountCents;
    }
  }

  if (belowTotal < targetCents || largestBelowTarget === 0) {
    return smallestAtOrAbove
      ? { entries: [smallestAtOrAbove], totalCents: smallestAtOrAbove.amountCents }
      : null;
  }

  const crossingLimit = targetCents > Number.MAX_SAFE_INTEGER - largestBelowTarget + 1
    ? Number.MAX_SAFE_INTEGER
    : targetCents + largestBelowTarget - 1;
  const searchLimit = smallestAtOrAbove
    ? Math.min(crossingLimit, Math.max(targetCents, smallestAtOrAbove.amountCents - 1))
    : crossingLimit;

  // Sparse subset-sum DP keeps the first path for each reachable cent total.
  const paths = new Map<number, { previousTotal: number; entryIndex: number }>([
    [0, { previousTotal: -1, entryIndex: -1 }],
  ]);
  for (let index = 0; index < entries.length; index += 1) {
    const amount = entries[index].amountCents;
    if (amount <= 0 || amount > targetCents) continue;

    const previousTotals = [...paths.keys()];
    for (const previousTotal of previousTotals) {
      if (previousTotal > searchLimit - amount) continue;
      const total = previousTotal + amount;
      if (!paths.has(total)) paths.set(total, { previousTotal, entryIndex: index });
    }
    if (paths.has(targetCents)) break;
  }

  let bestTotal: number | null = null;
  for (const total of paths.keys()) {
    if (total >= targetCents && (bestTotal === null || total < bestTotal)) bestTotal = total;
  }

  if (bestTotal !== null && (!smallestAtOrAbove || bestTotal <= smallestAtOrAbove.amountCents)) {
    const selected: ServiceEntry[] = [];
    let total = bestTotal;
    while (total !== 0) {
      const path = paths.get(total);
      if (!path) return smallestAtOrAbove
        ? { entries: [smallestAtOrAbove], totalCents: smallestAtOrAbove.amountCents }
        : null;
      selected.push(entries[path.entryIndex]);
      total = path.previousTotal;
    }
    selected.sort((a, b) => a.sequence - b.sequence);
    return { entries: selected, totalCents: bestTotal };
  }

  return smallestAtOrAbove
    ? { entries: [smallestAtOrAbove], totalCents: smallestAtOrAbove.amountCents }
    : null;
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
