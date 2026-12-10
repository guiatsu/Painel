import { parseAmountToCents } from "./grouping.ts";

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

function normalizeSlipSearch(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").replace(/\./g, "");
}

export function filterServiceSlipDrafts(entries: ServiceSlipDraft[], query: string): ServiceSlipDraft[] {
  const normalizedQuery = normalizeSlipSearch(query).trim();
  if (!normalizedQuery) return entries;

  const terms = normalizedQuery.split(/\s+/u);
  return entries.filter((entry) => {
    const searchable = normalizeSlipSearch([
      String(entry.sequence).padStart(3, "0"),
      String(entry.sequence),
      entry.amountText,
      `R$ ${entry.amountText}`,
      entry.date,
      entry.date.split("-").reverse().join("/"),
      entry.description,
    ].join(" "));
    return terms.every((term) => searchable.includes(term));
  });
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

export type ServiceSlipCsvRow = {
  sequence: number;
  amountCents: number;
  date: string;
  description: string;
  group: string;
  syncStatus: ServiceSlipDraft["syncStatus"];
};

export function buildServiceSlipCsvRows(
  entries: ServiceSlipDraft[],
  groupLabels: ReadonlyMap<string, string>,
): ServiceSlipCsvRow[] {
  return entries.flatMap((entry) => {
    const amountCents = parseAmountToCents(entry.amountText);
    if (amountCents === null) return [];
    return [{
      sequence: entry.sequence,
      amountCents,
      date: entry.date,
      description: entry.description,
      group: groupLabels.get(entry.id) ?? "Sem grupo",
      syncStatus: entry.syncStatus,
    }];
  });
}

const csvMoney = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const csvStatusLabels: Record<ServiceSlipDraft["syncStatus"], string> = {
  draft: "Rascunho",
  pending: "Pendente",
  saving: "Salvando",
  saved: "Salvo",
  error: "Erro",
};

function csvCell(value: string): string {
  const safeValue = /^[\t\r\n \u00a0]*[=+\-@]/u.test(value) ? `'${value}` : value;
  return `"${safeValue.replace(/"/g, '""')}"`;
}

function formatCsvDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(date);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : date;
}

export function serializeServiceSlipCsv(rows: ServiceSlipCsvRow[]): string {
  const records = [
    ["Talão", "Valor (R$)", "Data", "Descrição", "Grupo", "Sincronização"],
    ...rows.map((row) => [
      String(row.sequence).padStart(3, "0"),
      csvMoney.format(row.amountCents / 100),
      formatCsvDate(row.date),
      row.description,
      row.group,
      csvStatusLabels[row.syncStatus],
    ]),
  ];
  return `\uFEFF${records.map((record) => record.map(csvCell).join(";")).join("\r\n")}\r\n`;
}
