import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createManualGroup,
  groupServicesByTarget,
  parseAmountToCents,
} from "./grouping.ts";

const entries = [
  { id: "041", sequence: 41, description: "Diagnóstico elétrico", amountCents: 18_000 },
  { id: "042", sequence: 42, description: "Reparo de chicote", amountCents: 24_000 },
  { id: "043", sequence: 43, description: "Teste de alternador", amountCents: 12_000 },
  { id: "044", sequence: 44, description: "Revisão de iluminação", amountCents: 9_500 },
];

test("automatic groups close at the target and include the service that crosses it", () => {
  const result = groupServicesByTarget(entries, 50_000);

  assert.equal(result.groups.length, 1);
  assert.deepEqual(result.groups[0].entries.map((entry) => entry.id), ["041", "042", "043"]);
  assert.equal(result.groups[0].totalCents, 54_000);
  assert.deepEqual(result.pending.map((entry) => entry.id), ["044"]);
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
