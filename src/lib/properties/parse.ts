// Tiny parse helpers shared by the per-property parseValue() implementations.

// True iff `raw` is a JSON object with a string `type` field equal to `kind`.
export function isTaggedObject<T extends string>(
  raw: unknown,
  kind: T,
): raw is { type: T; value: unknown } {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as { type?: unknown };
  return r.type === kind;
}
