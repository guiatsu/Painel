import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildServiceEntry,
  createManualGroup,
  groupServicesByTarget,
  localDateInputValue,
  parseAmountToCents,
} from "./grouping.ts";
import { getEntryNavigationAction } from "./keyboard-shortcuts.ts";
import {
  buildServiceSlipCsvRows,
  filterServiceSlipDrafts,
  mapServiceSlip,
  removeServiceSlipDraft,
  restoreServiceSlipDraft,
  serializeServiceSlipCsv,
  type ServiceSlipDraft,
} from "./service-records.ts";

const entries = [
  { id: "041", sequence: 41, description: "Diagnóstico elétrico", date: "2026-12-09", amountCents: 18_000 },
  { id: "042", sequence: 42, description: "Reparo de chicote", date: "2026-12-09", amountCents: 24_000 },
  { id: "043", sequence: 43, description: "Teste de alternador", date: "2026-12-09", amountCents: 12_000 },
  { id: "044", sequence: 44, description: "Revisão de iluminação", date: "2026-12-09", amountCents: 9_500 },
];

test("automatic grouping chooses an exact combination instead of the first overshoot", () => {
  const result = groupServicesByTarget([
    { id: "001", sequence: 1, description: "", date: "", amountCents: 5_500 },
    { id: "002", sequence: 2, description: "", date: "", amountCents: 2_300 },
    { id: "003", sequence: 3, description: "", date: "", amountCents: 3_200 },
    { id: "004", sequence: 4, description: "", date: "", amountCents: 2_100 },
    { id: "005", sequence: 5, description: "", date: "", amountCents: 35_000 },
    { id: "006", sequence: 6, description: "", date: "", amountCents: 25_100 },
    { id: "007", sequence: 7, description: "", date: "", amountCents: 1_900 },
  ], 50_000);

  assert.equal(result.groups.length, 1);
  assert.deepEqual(result.groups[0].entries.map((entry) => entry.id), ["001", "002", "003", "004", "005", "007"]);
  assert.equal(result.groups[0].totalCents, 50_000);
  assert.deepEqual(result.pending.map((entry) => entry.id), ["006"]);
});

test("automatic grouping minimizes the overshoot when an exact target is unavailable", () => {
  const result = groupServicesByTarget(entries, 50_000);

  assert.equal(result.groups.length, 1);
  assert.deepEqual(result.groups[0].entries.map((entry) => entry.id), ["041", "042", "044"]);
  assert.equal(result.groups[0].totalCents, 51_500);
  assert.deepEqual(result.pending.map((entry) => entry.id), ["043"]);
});

test("manual groups keep selected services in insertion order", () => {
  const result = createManualGroup(entries, ["043", "041"]);

  assert.deepEqual(result.entries.map((entry) => entry.id), ["041", "043"]);
  assert.equal(result.totalCents, 30_000);
});

test("Brazilian currency input is parsed into integer cents", () => {
  assert.equal(parseAmountToCents("R$ 1.234,56"), 123_456);
  assert.equal(parseAmountToCents("120,5"), 12_050);
  assert.equal(parseAmountToCents("1,234"), null);
});

test("a slip is valid with a price even when its description is blank", () => {
  assert.deepEqual(buildServiceEntry({
    id: "045",
    sequence: 45,
    description: "   ",
    date: "2026-12-09",
    amountText: "75,00",
  }), {
    id: "045",
    sequence: 45,
    description: "",
    date: "2026-12-09",
    amountCents: 7_500,
  });
  assert.equal(buildServiceEntry({ id: "046", sequence: 46, description: "", date: "", amountText: "" }), null);
});

test("date input defaults use the local calendar date", () => {
  assert.equal(localDateInputValue(new Date(2026, 11, 9)), "2026-12-09");
});

test("automatic grouping always starts with the earliest inserted slips", () => {
  const result = groupServicesByTarget([
    { id: "later", sequence: 2, description: "", date: "2026-12-09", amountCents: 3_000 },
    { id: "first", sequence: 1, description: "", date: "2026-12-09", amountCents: 4_000 },
    { id: "last", sequence: 3, description: "", date: "2026-12-09", amountCents: 5_000 },
  ], 7_000);

  assert.deepEqual(result.groups[0]?.entries.map((entry) => entry.id), ["first", "later"]);
  assert.deepEqual(result.pending.map((entry) => entry.id), ["last"]);
});

test("saved service slips hydrate an editable draft with optional fields and manual group", () => {
  assert.deepEqual(mapServiceSlip({
    id: 42,
    sequence: 8,
    amount_cents: 123_456,
    service_date: null,
    description: "  Troca de filtro  ",
    manual_group_id: 3,
  }), {
    id: "42",
    dbId: 42,
    sequence: 8,
    amountText: "1234,56",
    date: "",
    dateEdited: false,
    description: "Troca de filtro",
    manualGroupId: 3,
    revision: 0,
    syncStatus: "saved",
  });
});

test("slip shortcuts support next, previous, field navigation, and explicit deletion", () => {
  assert.equal(getEntryNavigationAction({ key: "Enter", field: "amount" }), "next");
  assert.equal(getEntryNavigationAction({ key: "Enter", shiftKey: true, field: "amount" }), "previous");
  assert.equal(getEntryNavigationAction({ key: "ArrowUp", altKey: true, field: "description" }), "previous");
  assert.equal(getEntryNavigationAction({ key: "ArrowDown", altKey: true, field: "date" }), "next");
  assert.equal(getEntryNavigationAction({ key: "Backspace", altKey: true, field: "amount" }), "remove");
  assert.equal(getEntryNavigationAction({ key: "Enter", field: "description" }), null);
  assert.equal(getEntryNavigationAction({ key: "Backspace", ctrlKey: true, field: "amount" }), null);
});

test("spoken amounts fill the blank draft first and append pending rows in order", async () => {
  const serviceRecords = await import("./service-records.ts");
  const appendSpokenAmounts = (serviceRecords as unknown as {
    appendSpokenAmounts?: (
      entries: ServiceSlipDraft[],
      amountTexts: string[],
      defaultDate: string,
      idSeed: number,
    ) => ServiceSlipDraft[];
  }).appendSpokenAmounts;
  assert.equal(typeof appendSpokenAmounts, "function", "spoken draft helper should be available");
  if (!appendSpokenAmounts) return;

  const saved = mapServiceSlip({
    id: 1,
    sequence: 1,
    amount_cents: 10_000,
    service_date: null,
    description: null,
    manual_group_id: null,
  });
  const blank: ServiceSlipDraft = {
    id: "local-2",
    dbId: null,
    sequence: 2,
    amountText: "",
    date: "",
    dateEdited: false,
    description: "Nota preservada",
    manualGroupId: null,
    revision: 0,
    syncStatus: "draft",
  };

  const result = appendSpokenAmounts([saved, blank], ["55,00", "23,50"], "2026-12-10", 123);
  assert.deepEqual(result.map(({ sequence, amountText, date, syncStatus }) => ({ sequence, amountText, date, syncStatus })), [
    { sequence: 1, amountText: "100,00", date: "", syncStatus: "saved" },
    { sequence: 2, amountText: "55,00", date: "2026-12-10", syncStatus: "pending" },
    { sequence: 3, amountText: "23,50", date: "2026-12-10", syncStatus: "pending" },
  ]);
  assert.equal(result[1]?.description, "Nota preservada");
  assert.equal(blank.amountText, "");
});

test("optimistic slip deletion removes immediately and rollback restores sequence order", () => {
  const row = (sequence: number) => mapServiceSlip({
    id: sequence,
    sequence,
    amount_cents: sequence * 1_000,
    service_date: null,
    description: null,
    manual_group_id: null,
  });
  const [first, second, third] = [row(1), row(2), row(3)];

  const afterTwoDeletes = removeServiceSlipDraft(
    removeServiceSlipDraft([first, second, third], second.id),
    third.id,
  );
  assert.deepEqual(afterTwoDeletes.map((entry) => entry.id), [first.id]);

  const rolledBack = restoreServiceSlipDraft(
    restoreServiceSlipDraft(afterTwoDeletes, second),
    third,
  );
  assert.deepEqual(rolledBack.map((entry) => entry.id), [first.id, second.id, third.id]);
  assert.strictEqual(restoreServiceSlipDraft(rolledBack, second), rolledBack);
});

test("slip search ignores accents and case across fields without reordering rows", () => {
  const row = (id: number, sequence: number, description: string, amountCents: number) => mapServiceSlip({
    id,
    sequence,
    amount_cents: amountCents,
    service_date: "2026-12-10",
    description,
    manual_group_id: null,
  });
  const rows = [
    row(41, 41, "Diagnóstico elétrico", 18_000),
    row(42, 42, "Reparo de chicote", 24_000),
    row(43, 43, "Revisão de iluminação", 9_500),
  ];

  assert.deepEqual(filterServiceSlipDrafts(rows, "diagnostico 041").map((entry) => entry.id), ["41"]);
  assert.deepEqual(filterServiceSlipDrafts(rows, "REPARO 240,00").map((entry) => entry.id), ["42"]);
  assert.strictEqual(filterServiceSlipDrafts(rows, "  "), rows);
});

test("CSV export uses Brazilian formatting, escapes delimiters, and neutralizes formulas", () => {
  const csv = serializeServiceSlipCsv([
    {
      sequence: 41,
      amountCents: 123_456,
      date: "2026-12-10",
      description: 'Revisar; "alternador"',
      group: "G01",
      syncStatus: "saved",
    },
    {
      sequence: 42,
      amountCents: 5_000,
      date: "",
      description: "=HYPERLINK(\"https://example.com\")",
      group: "Pendente",
      syncStatus: "pending",
    },
  ]);

  assert.equal(csv, '\uFEFF"Talão";"Valor (R$)";"Data";"Descrição";"Grupo";"Sincronização"\r\n"041";"1.234,56";"10/12/2026";"Revisar; ""alternador""";"G01";"Salvo"\r\n"042";"50,00";"";"\'=HYPERLINK(""https://example.com"")";"Pendente";"Pendente"\r\n');
});

test("CSV row preparation exports valid drafts and labels ungrouped rows", () => {
  const saved = mapServiceSlip({
    id: 101,
    sequence: 41,
    amount_cents: 123_456,
    service_date: "2026-12-10",
    description: "Diagnóstico",
    manual_group_id: 1,
  });
  const pending = { ...saved, id: "local-42", dbId: null, sequence: 42, amountText: "42,50", description: "", manualGroupId: null, syncStatus: "pending" as const };
  const blank = { ...pending, id: "local-43", sequence: 43, amountText: "", syncStatus: "draft" as const };
  const invalid = { ...pending, id: "local-44", sequence: 44, amountText: "x" };

  assert.deepEqual(
    buildServiceSlipCsvRows([saved, pending, blank, invalid], new Map([[saved.id, "G01"]])),
    [
      { sequence: 41, amountCents: 123_456, date: "2026-12-10", description: "Diagnóstico", group: "G01", syncStatus: "saved" },
      { sequence: 42, amountCents: 4_250, date: "2026-12-10", description: "", group: "Sem grupo", syncStatus: "pending" },
    ],
  );
});
