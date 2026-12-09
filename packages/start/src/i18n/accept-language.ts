import type { Locale } from "./config";
import { LOCALES } from "./config";

const primarySubtag = (tag: string) => tag.split("-")[0];

/**
 * The best supported locale in an `Accept-Language` header, `undefined` when
 * nothing matches. Tags compare case-insensitively, so `pt-br` finds `pt-BR`.
 * An entry no locale matches exactly falls back to its primary subtag in both
 * directions: `sv-SE` finds `sv`, and `pt` or `pt-PT` finds `pt-BR`. That
 * happens per entry, in quality order, so a visitor who ranks Portuguese above
 * English gets `pt-BR` before `en`.
 *
 * `locales` is for tests, which need region tags the application may not
 * declare.
 */
export function matchAcceptLanguage<T extends string = Locale>(
  header: string | null | undefined,
  locales: readonly T[] = LOCALES as readonly string[] as readonly T[],
): T | undefined {
  if (!header) {
    return undefined;
  }

  const canonical = new Map(
    locales.map((locale) => [locale.toLowerCase(), locale]),
  );

  const ranked = header
    .split(",")
    .map((entry) => {
      const [tag, ...params] = entry.split(";");
      const quality = params
        .map((param) => /^\s*q=([0-9.]+)\s*$/.exec(param))
        .find(Boolean);
      return {
        tag: tag.trim().toLowerCase(),
        quality: quality ? Number(quality[1]) : 1,
      };
    })
    .filter((entry) => entry.tag !== "" && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of ranked) {
    if (tag === "*") {
      return undefined;
    }
    // Truncating subtag by subtag, so `zh-hant-tw` tries `zh-hant` before `zh`.
    let prefix = tag;
    while (prefix) {
      const match = canonical.get(prefix);
      if (match) {
        return match;
      }
      prefix = prefix.slice(0, Math.max(prefix.lastIndexOf("-"), 0));
    }
    const primary = primarySubtag(tag);
    const sibling = [...canonical].find(
      ([lower]) => primarySubtag(lower) === primary,
    );
    if (sibling) {
      return sibling[1];
    }
  }

  return undefined;
}
