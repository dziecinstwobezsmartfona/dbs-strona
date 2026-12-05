const DUPLICATE_KEY = 11000;

/**
 * True for a MongoDB duplicate-key error (E11000). With `keys`, only when the
 * violated unique index covers exactly those fields, so a clash on some other
 * unique index is not mistaken for the expected one.
 */
export function isDuplicateKeyError(error: unknown, keys?: string[]): boolean {
  const { code, keyPattern } = (error ?? {}) as { code?: number; keyPattern?: Record<string, unknown> };
  if (code !== DUPLICATE_KEY) return false;
  if (!keys) return true;
  const indexKeys = Object.keys(keyPattern ?? {});
  return indexKeys.length === keys.length && keys.every((key) => indexKeys.includes(key));
}
