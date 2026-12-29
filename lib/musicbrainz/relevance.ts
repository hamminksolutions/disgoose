export function normalizeSearchText(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[\p{P}\p{S}]+/gu, " ").trim().replace(/\s+/gu, " ");
}

/** A multiword exact name wins. A lone word may match any part of a name. */
export function artistNameMatch(query: string, name: string): number {
  const term = normalizeSearchText(query);
  const words = normalizeSearchText(name);
  if (!term || !words) return 0;
  if (term === words) {
    // A one-letter final token is usually an in-progress prefix ("frank o"),
    // so a fuller matching name such as Frank Ocean can win on popularity.
    const lastToken = term.split(" ").at(-1) ?? "";
    return term.includes(" ") ? (lastToken.length === 1 ? 2 : 3) : 2;
  }
  if (term.length < 3 || /^(a|an|the|of|and)$/.test(term)) return 0;
  if (!term.includes(" ")) {
    const tokens = words.split(" ");
    if (tokens.includes(term) || tokens.includes(`${term}s`) || tokens.includes(`${term}es`)) return 2;
    return tokens.some((token) => token.startsWith(term)) ? 1 : 0;
  }
  if (words.startsWith(term)) return 2;
  return words.includes(` ${term}`) ? 1 : 0;
}
