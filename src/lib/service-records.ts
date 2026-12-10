export type SavedServiceSlip = {
  id: number;
  sequence: number;
  amount_cents: number;
  service_date: string | null;
  description: string | null;
  manual_group_id: number | null;
};

export type ServiceSlipDraft = {
  id: string;
  dbId: number | null;
  sequence: number;
  amountText: string;
  date: string;
  dateEdited: boolean;
  description: string;
  manualGroupId: number | null;
  revision: number;
  syncStatus: "draft" | "pending" | "saving" | "saved" | "error";
};

export function appendSpokenAmounts(
  entries: ServiceSlipDraft[],
  amountTexts: string[],
  defaultDate: string,
  idSeed: number,
): ServiceSlipDraft[] {
  const next = [...entries];
  let nextSequence = next.reduce((max, entry) => Math.max(max, entry.sequence), 0);

  for (const amountText of amountTexts) {
    const blankIndex = next.findIndex((entry) =>
      entry.dbId === null && entry.syncStatus === "draft" && entry.amountText.trim() === "",
    );

    if (blankIndex >= 0) {
      const blank = next[blankIndex];
      if (!blank) continue;
      next[blankIndex] = {
        ...blank,
        amountText,
        date: blank.date || (blank.dateEdited ? blank.date : defaultDate),
        revision: blank.revision + 1,
        syncStatus: "pending",
      };
      continue;
    }

    const sequence = ++nextSequence;
    next.push({
      id: `local-${sequence}-${idSeed}`,
      dbId: null,
      sequence,
      amountText,
      date: defaultDate,
      dateEdited: false,
      description: "",
      manualGroupId: null,
      revision: 1,
      syncStatus: "pending",
    });
  }

  return next;
}

export function amountCentsToInput(amountCents: number): string {
  const whole = Math.trunc(amountCents / 100);
  const cents = String(Math.abs(amountCents % 100)).padStart(2, "0");
  return `${whole},${cents}`;
}

export function removeServiceSlipDraft(entries: ServiceSlipDraft[], id: string): ServiceSlipDraft[] {
  return entries.filter((entry) => entry.id !== id);
}

export function restoreServiceSlipDraft(entries: ServiceSlipDraft[], entry: ServiceSlipDraft): ServiceSlipDraft[] {
  if (entries.some((current) => current.id === entry.id)) return entries;
  return [...entries, entry].sort((left, right) => left.sequence - right.sequence);
}

export function mapServiceSlip(row: SavedServiceSlip): ServiceSlipDraft {
  return {
    id: String(row.id),
    dbId: row.id,
    sequence: row.sequence,
    amountText: amountCentsToInput(row.amount_cents),
    date: row.service_date ?? "",
    dateEdited: row.service_date !== null,
    description: row.description?.trim() ?? "",
    manualGroupId: row.manual_group_id,
    revision: 0,
    syncStatus: "saved",
  };
}
