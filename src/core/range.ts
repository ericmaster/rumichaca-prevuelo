export type ByteRange = {
  start: number;
  end: number;
};

/**
 * Parses a single HTTP Range header (`bytes=a-b`, `bytes=a-`, or `bytes=-n`).
 * Returns `null` when absent/empty, `"invalid"` when malformed, multi-range,
 * or unsatisfiable for `size`, or an inclusive `{ start, end }` byte span.
 */
export function parseRange(
  header: string | null | undefined,
  size: number,
): ByteRange | "invalid" | null {
  if (!header || header.trim() === "") return null;
  if (!Number.isSafeInteger(size) || size <= 0) return "invalid";

  const unitMatch = /^bytes=(.+)$/i.exec(header.trim());
  if (!unitMatch) return "invalid";

  const spec = unitMatch[1];
  if (spec.includes(",")) return "invalid";

  const rangeMatch = /^(\d*)-(\d*)$/.exec(spec);
  if (!rangeMatch) return "invalid";

  const [, startStr, endStr] = rangeMatch;
  if (startStr === "" && endStr === "") return "invalid";

  if (startStr === "") {
    const suffixLength = Number(endStr);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return "invalid";
    return { start: Math.max(0, size - suffixLength), end: size - 1 };
  }

  const start = Number(startStr);
  if (!Number.isSafeInteger(start) || start < 0 || start >= size) return "invalid";

  if (endStr === "") {
    return { start, end: size - 1 };
  }

  const rawEnd = Number(endStr);
  if (!Number.isSafeInteger(rawEnd) || rawEnd < start) return "invalid";

  return { start, end: Math.min(rawEnd, size - 1) };
}
