import { parseAmountToCents } from "./grouping.ts";

export type SpokenAmountDraft = {
  spokenText: string;
  amountText: string | null;
};

const smallNumbers: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  quatorze: 14,
  catorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
};

const tens: Record<string, number> = {
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
};

const hundreds: Record<string, number> = {
  cem: 100,
  cento: 100,
  duzentos: 200,
  trezentos: 300,
  quatrocentos: 400,
  quinhentos: 500,
  seiscentos: 600,
  setecentos: 700,
  oitocentos: 800,
  novecentos: 900,
};

function normalizeWords(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function parseIntegerWords(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let foundNumber = false;

  for (const token of tokens) {
    if (token === "e") continue;
    if (token === "mil" || token === "milhao" || token === "milhoes") {
      const multiplier = token === "mil" ? 1_000 : 1_000_000;
      total += (current || 1) * multiplier;
      current = 0;
      foundNumber = true;
      continue;
    }

    const numericValue = /^\d+$/.test(token) ? Number(token) : undefined;
    const value = numericValue ?? smallNumbers[token] ?? tens[token] ?? hundreds[token];
    if (value === undefined || !Number.isSafeInteger(value)) return null;
    current += value;
    foundNumber = true;
  }

  const result = total + current;
  return foundNumber && Number.isSafeInteger(result) ? result : null;
}

function parseSpokenAmountCents(spokenText: string): number | null {
  const trimmed = spokenText.trim().replace(/^R\$\s*/i, "");
  if (!trimmed) return null;

  const numeric = parseAmountToCents(trimmed);
  if (numeric !== null) return numeric;

  const normalized = normalizeWords(trimmed);
  const tokens = normalized.match(/[a-z]+|\d+(?:[.,]\d+)?/g) ?? [];
  if (tokens.length === 0) return null;

  const centavosIndex = tokens.findIndex((token) => token === "centavo" || token === "centavos");
  if (centavosIndex >= 0) {
    const beforeCentavos = tokens.slice(0, centavosIndex);
    const reaisIndex = beforeCentavos.findIndex((token) => token === "real" || token === "reais");
    const wholeTokens = reaisIndex >= 0 ? beforeCentavos.slice(0, reaisIndex) : [];
    const centavoTokens = (reaisIndex >= 0 ? beforeCentavos.slice(reaisIndex + 1) : beforeCentavos).filter((token) => token !== "e");
    const wholeReais = wholeTokens.length === 0 ? 0 : parseIntegerWords(wholeTokens);
    const cents = parseIntegerWords(centavoTokens);
    if (wholeReais === null || cents === null || cents > 99) return null;
    const amountCents = wholeReais * 100 + cents;
    return Number.isSafeInteger(amountCents) ? amountCents : null;
  }

  const decimalIndex = tokens.findIndex((token) => token === "virgula" || token === "ponto");
  if (decimalIndex >= 0) {
    const wholeTokens = tokens.slice(0, decimalIndex).filter((token) => token !== "real" && token !== "reais");
    const fractionalTokens = tokens.slice(decimalIndex + 1).filter((token) => token !== "real" && token !== "reais");
    const wholeReais = parseIntegerWords(wholeTokens);
    let fraction = parseIntegerWords(fractionalTokens);
    if (wholeReais === null || fraction === null || fraction > 99) return null;
    if (fraction < 10 && fractionalTokens[0] !== "zero") fraction *= 10;
    const amountCents = wholeReais * 100 + fraction;
    return Number.isSafeInteger(amountCents) ? amountCents : null;
  }

  const numberTokens = tokens.filter((token) => token !== "real" && token !== "reais");
  const wordAmount = parseIntegerWords(numberTokens);
  if (wordAmount !== null) {
    const amountCents = wordAmount * 100;
    return Number.isSafeInteger(amountCents) ? amountCents : null;
  }

  const currencyWordsRemoved = trimmed.replace(/\b(?:reais?|centavos?)\b/gi, "").trim();
  return parseAmountToCents(currencyWordsRemoved);
}

function formatAmount(cents: number): string {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}

function splitNumericSequence(spokenText: string): string[] {
  const tokens = spokenText.trim().split(/\s+/u);
  const numericToken = /^(?:(?:[0-9]{1,3}(?:[.][0-9]{3})+|[0-9]+)(?:,[0-9]{1,2})?|[0-9]+[.][0-9]{1,2})$/;
  // shortcut: split only all-numeric tokens; mixed word/digit transcripts need a more advanced pause model.
  if (tokens.length < 2 || !tokens.every((token) => numericToken.test(token) && parseAmountToCents(token) !== null)) {
    return [spokenText];
  }
  return tokens;
}

export function parseSpokenAmounts(transcript: string): SpokenAmountDraft[] {
  const separated = transcript
    .replace(/(^|[\s,;])pr[oó]xim[oa](?=$|[\s,;.!?])/gi, "$1;")
    .replace(/(^|[\s,;])seguinte(?=$|[\s,;.!?])/gi, "$1;")
    .replace(/([.!?])\s+/g, "$1;");

  return separated
    .split(/;+|,\s+/)
    .flatMap((spokenText) => {
      const segment = spokenText.trim().replace(/[.!?]+$/, "");
      if (!segment) return [];
      return splitNumericSequence(segment).map((value) => {
        const cleanedValue = value.trim();
        const cents = parseSpokenAmountCents(cleanedValue);
        return { spokenText: cleanedValue, amountText: cents === null ? null : formatAmount(cents) };
      });
    });
}
