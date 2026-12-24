export interface BendelSequenceFilter {
  kategori?: "PNS" | "PPPK" | "ALL";
  pppkType?: "PENUH_WAKTU" | "PARUH_WAKTU";
}

export interface BendelSequenceRecord {
  noBendel: number | string;
  kategori?: string;
  pppkType?: string | null;
}

export function normalizeBendelNumber(
  value: number | string,
): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return null;
  const number = Number.parseInt(digits, 10);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

export function formatBendelNumber(
  value: number | string,
  padding = 4,
): string {
  const number = normalizeBendelNumber(value);
  return `BENDEL-${String(number ?? 0).padStart(padding, "0")}`;
}

export function getBendelSequence(
  records: BendelSequenceRecord[],
  filter: BendelSequenceFilter = {},
): { lastNumber: number; nextNumber: number } {
  const numbers = records
    .filter((record) => {
      if (filter.kategori && filter.kategori !== "ALL") {
        if (record.kategori !== filter.kategori) return false;
      }
      if (
        filter.pppkType &&
        record.pppkType !== filter.pppkType
      ) {
        return false;
      }
      return true;
    })
    .map((record) => normalizeBendelNumber(record.noBendel))
    .filter((number): number is number => number !== null);
  const lastNumber =
    numbers.length > 0 ? Math.max(...numbers) : 0;
  return { lastNumber, nextNumber: lastNumber + 1 };
}

export function extractBendelNumber(value: number | string): number {
  return normalizeBendelNumber(value) ?? Number.POSITIVE_INFINITY;
}

export function compareBendelAscending<
  T extends { noBendel: number | string },
>(left: T, right: T): number {
  const leftNumber = extractBendelNumber(left.noBendel);
  const rightNumber = extractBendelNumber(right.noBendel);
  if (leftNumber !== rightNumber) return leftNumber - rightNumber;
  return String(left.noBendel).localeCompare(String(right.noBendel), "id-ID", {
    numeric: true,
  });
}
