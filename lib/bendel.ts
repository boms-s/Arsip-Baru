export function extractBendelNumber(value: number | string): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
  }
  const digits = value.match(/\d+/g)?.join("");
  const number = digits ? Number(digits) : Number.POSITIVE_INFINITY;
  return Number.isFinite(number) ? number : Number.POSITIVE_INFINITY;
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
