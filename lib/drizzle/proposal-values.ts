import type { NewProposal } from "./schema";
import {
  DEFAULT_EXCHANGE_RATES,
  convertToBdt,
  isCurrency,
  isValidRate,
  type Currency,
  type ExchangeRates,
} from "./currency";
import { sumMoneyAmounts } from "../format-money";
import { isProjectStatus } from "./project-status";
import { isIsoDate } from "./proposal-date";

function readText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// Both creating and editing use the same field validation and conversion.
export function readProposalValues(
  formData: FormData,
  authenticatedUsername: string,
):
  | {
      ok: true;
      valueLines: ValueLineInput[];
      values: Omit<
        NewProposal,
        | "sl"
        | "referenceNumber"
        | "createdDate"
        | "proposalManagerAccess"
        | "lastEditedBy"
        | "lastEditedAt"
      >;
    }
  | { ok: false; message: string } {
  // The server supplies this name after authentication; FormData cannot override it.
  const createdBy = authenticatedUsername.trim();
  if (!createdBy) {
    return { ok: false, message: "Created by is required." };
  }

  // Project Name, Client Name and Project Status are the only required fields.
  const projectName = readText(formData, "projectName");
  const clientName = readText(formData, "clientName");
  const projectStatus = readText(formData, "projectStatus");
  if (!projectName) return { ok: false, message: "Project Name is required." };
  if (!clientName) return { ok: false, message: "Client Name is required." };
  if (!isProjectStatus(projectStatus)) {
    return {
      ok: false,
      message: "Choose Current, Secured, Lost or Others for Project Status.",
    };
  }

  // The text belongs to "Others" only; any other status clears it.
  const projectStatusOther =
    projectStatus === "Others"
      ? readText(formData, "projectStatusOther")
      : null;
  if (projectStatusOther === "") {
    return { ok: false, message: "Enter the Project Status for Others." };
  }

  // Blank rates fall back to the defaults, matching the prefilled form.
  const rates: ExchangeRates = {
    usdToBdtRate:
      readText(formData, "usdToBdtRate") || DEFAULT_EXCHANGE_RATES.usdToBdtRate,
    sgdToBdtRate:
      readText(formData, "sgdToBdtRate") || DEFAULT_EXCHANGE_RATES.sgdToBdtRate,
    eurToBdtRate:
      readText(formData, "eurToBdtRate") || DEFAULT_EXCHANGE_RATES.eurToBdtRate,
    gbpToBdtRate:
      readText(formData, "gbpToBdtRate") || DEFAULT_EXCHANGE_RATES.gbpToBdtRate,
  };
  if (!Object.values(rates).every(isValidRate)) {
    return {
      ok: false,
      message:
        "All four exchange rates must be positive decimals with at most 2 decimal places.",
    };
  }

  const lines = readValueLines(formData, rates);
  if (!lines.ok) return lines;
  const valueLines = lines.lines;

  // The total is computed on the server; browser-supplied BDT values are ignored.
  const valueBdt = valueLines.length
    ? sumMoneyAmounts(valueLines.map((line) => line.amountBdt))
    : null;
  if (valueBdt !== null && valueBdt.replace(".", "").length > 18) {
    return {
      ok: false,
      message: "The total value is too large to save.",
    };
  }
  // Legacy single-value columns (still read by Summary): set only when every line shares one currency.
  const sharedCurrency =
    valueLines.length &&
    valueLines.every((line) => line.currency === valueLines[0].currency)
      ? valueLines[0].currency
      : null;
  const valueOriginal = sharedCurrency
    ? sumMoneyAmounts(valueLines.map((line) => line.amountOriginal))
    : null;
  const valueCurrency: NewProposal["valueCurrency"] = sharedCurrency;
  if (valueOriginal !== null && valueOriginal.replace(".", "").length > 18) {
    return { ok: false, message: "The total value is too large to save." };
  }

  const finalizationDate = readText(formData, "finalizationDate");
  if (finalizationDate && !isIsoDate(finalizationDate)) {
    return { ok: false, message: "Enter a valid Finalization Date." };
  }

  // Build the database fields explicitly; unrelated browser fields are ignored.
  const values = {
    createdBy,
    projectName,
    clientName,
    endUser: readText(formData, "endUser") || null,
    consultant: readText(formData, "consultant") || null,
    system: readText(formData, "system") || null,
    valueOriginal,
    valueCurrency,
    valueBdt,
    ...rates,
    projectStatus,
    projectStatusOther,
    finalizationDate: finalizationDate || null,
    proposalNotes: readText(formData, "proposalNotes") || null,
  };

  return { ok: true, values, valueLines };
}

export type ValueLineInput = {
  description: string | null;
  amountOriginal: string;
  currency: Currency;
  amountBdt: string;
};

// Value lines arrive as parallel valueDescription/valueAmount/valueCurrency fields.
function readValueLines(
  formData: FormData,
  rates: ExchangeRates,
): { ok: true; lines: ValueLineInput[] } | { ok: false; message: string } {
  const descriptions = formData.getAll("valueDescription");
  const amounts = formData.getAll("valueAmount");
  const currencies = formData.getAll("valueCurrency");
  const count = Math.max(descriptions.length, amounts.length);
  const lines: ValueLineInput[] = [];
  for (let index = 0; index < count; index++) {
    const description = String(descriptions[index] ?? "").trim();
    const amount = String(amounts[index] ?? "").trim();
    // Completely blank lines are ignored.
    if (!description && !amount) continue;
    const label = `value line ${index + 1}`;
    if (!amount) {
      return { ok: false, message: `Enter an amount for ${label}.` };
    }
    const currency = currencies[index];
    if (!isCurrency(currency)) {
      return { ok: false, message: `Choose a valid currency for ${label}.` };
    }
    const amountBdt = convertToBdt(amount, currency, rates);
    if (amountBdt === null) {
      return {
        ok: false,
        message: `Enter a valid amount for ${label} (up to 2 decimal places and within the supported range).`,
      };
    }
    lines.push({
      description: description || null,
      amountOriginal: amount,
      currency,
      amountBdt,
    });
  }
  return { ok: true, lines };
}
