import assert from "node:assert/strict";
import { test } from "node:test";

test("spoken Brazilian Portuguese values become ordered amount rows", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  assert.deepEqual(parserModule.parseSpokenAmounts("cinquenta e cinco, vinte e três; 32"), [
    { spokenText: "cinquenta e cinco", amountText: "55,00" },
    { spokenText: "vinte e três", amountText: "23,00" },
    { spokenText: "32", amountText: "32,00" },
  ]);
});

test("spoken currency decimals preserve reais and centavos", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  assert.deepEqual(parserModule.parseSpokenAmounts("R$ 1.234,56; cinquenta e cinco reais e cinquenta centavos"), [
    { spokenText: "R$ 1.234,56", amountText: "1234,56" },
    { spokenText: "cinquenta e cinco reais e cinquenta centavos", amountText: "55,50" },
  ]);
});

test("numeric speech with reais and centavos keeps the fractional value", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  assert.deepEqual(parserModule.parseSpokenAmounts("55 reais e 50 centavos"), [
    { spokenText: "55 reais e 50 centavos", amountText: "55,50" },
  ]);
});

test("a long batch of separated values stays in speech order", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  const parsed = parserModule.parseSpokenAmounts(
    Array.from({ length: 50 }, (_, index) => String(index + 1)).join("; "),
  );
  assert.equal(parsed.length, 50);
  assert.equal(parsed[0]?.amountText, "1,00");
  assert.equal(parsed[49]?.amountText, "50,00");
});

test("space-separated digit transcripts become one amount row per number", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  const tokens = ["25", "250", "350", "300", "401", "205", "350,50", "450", "230", "30", "33", "34", "35", "36", "37", "38", "39", "40", "41"];
  const parsed = parserModule.parseSpokenAmounts(tokens.join(" "));
  assert.deepEqual(parsed.map((row) => row.spokenText), tokens);
  assert.deepEqual(parsed.map((row) => row.amountText), [
    "25,00", "250,00", "350,00", "300,00", "401,00", "205,00", "350,50", "450,00", "230,00",
    "30,00", "33,00", "34,00", "35,00", "36,00", "37,00", "38,00", "39,00", "40,00", "41,00",
  ]);
});

test("Unicode whitespace between recognized digits keeps values separate", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  const transcript = `25${String.fromCharCode(0x00a0)}50${String.fromCharCode(0x202f)}31`;
  assert.deepEqual(parserModule.parseSpokenAmounts(transcript), [
    { spokenText: "25", amountText: "25,00" },
    { spokenText: "50", amountText: "50,00" },
    { spokenText: "31", amountText: "31,00" },
  ]);
});

test("unrecognized speech is retained for manual correction", async () => {
  const parserModule = await import("./spoken-amounts.ts").catch(() => null);
  assert.ok(parserModule, "spoken amount parser should be available");
  if (!parserModule) return;

  assert.deepEqual(parserModule.parseSpokenAmounts("não entendi"), [
    { spokenText: "não entendi", amountText: null },
  ]);
});
