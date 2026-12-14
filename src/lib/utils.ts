export { cn } from "cn";

/** Capitalize lowercase word starts while preserving acronyms and intentional mixed case. */
export function capitalizeWords(value: string): string {
  return value
    .trim()
    .replace(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu, (word) => {
      const characters = Array.from(word);
      const first = characters[0];
      const hasIntentionalMixedCase = characters.some(
        (character, index) =>
          index > 0 &&
          character.toUpperCase() !== character.toLowerCase() &&
          character === character.toUpperCase(),
      );
      if (
        !first ||
        hasIntentionalMixedCase ||
        (first.toUpperCase() !== first.toLowerCase() &&
          first === first.toUpperCase())
      )
        return word;
      return word.replace(/[\p{L}\p{M}]+/gu, (segment) => {
        const letters = Array.from(segment);
        return letters[0].toUpperCase() + letters.slice(1).join("");
      });
    });
}

/** Normalize only explicitly selected human-readable payload fields. */
export function capitalizeSelectedFields<T extends Record<string, unknown>>(
  payload: T,
  fields: readonly (keyof T)[],
): T {
  const normalized = { ...payload };
  for (const field of fields) {
    const value = normalized[field];
    if (typeof value === "string")
      normalized[field] = capitalizeWords(value) as T[keyof T];
  }
  return normalized;
}
