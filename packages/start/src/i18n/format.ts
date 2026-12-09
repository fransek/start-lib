import type { Locale } from "./config";
import { getLocale } from "./translation";

/**
 * A plural form: a string in which every `#` stands for the count, or a
 * function given the count. Either way the count is already formatted for the
 * locale. A form that needs a literal `#` has to be a function.
 */
export type PluralForm = string | ((count: string) => string);

/**
 * One form per CLDR plural category the translation needs. `other` is the
 * fallback for every category left out, so English needs `one` and `other`,
 * Swedish nouns that don't inflect need only `other`, and Polish adds `few`
 * and `many`.
 */
export type PluralForms = Partial<
  Record<Exclude<Intl.LDMLPluralRule, "other">, PluralForm>
> & { other: PluralForm };

export interface Formatters {
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  /**
   * Defaults to `dateStyle: "medium"`. Formats in the runtime's time zone, so a
   * server-rendered time of day can differ from the one the browser renders;
   * dates alone only disagree near midnight.
   */
  date: (value: Date, options?: Intl.DateTimeFormatOptions) => string;
  /**
   * How long ago or from now `value` is, in the largest unit that fits: "now",
   * "5 minutes ago", "yesterday", "in 2 weeks". Pass `now` when the server and
   * the browser must agree on the result.
   */
  relative: (value: Date, options?: { now?: Date }) => string;
  /** The form for `count`'s plural category, given the formatted count. */
  plural: (count: number, forms: PluralForms) => string;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Largest first. Month and year are approximate, which is all "3 months ago"
// claims to be.
const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * DAY],
  ["month", 30 * DAY],
  ["week", 7 * DAY],
  ["day", DAY],
  ["hour", HOUR],
  ["minute", MINUTE],
];

// Constructing an `Intl` formatter costs far more than calling one, and a list
// formats the same way on every row.
const instances = new Map<string, object>();

function cached<T extends object>(key: unknown[], create: () => T): T {
  const id = JSON.stringify(key);
  let instance = instances.get(id) as T | undefined;
  if (!instance) {
    instance = create();
    instances.set(id, instance);
  }
  return instance;
}

function createFormatters(locale: Locale): Formatters {
  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    cached(
      ["number", locale, options],
      () => new Intl.NumberFormat(locale, options),
    ).format(value);

  return {
    number,
    date: (value, options = { dateStyle: "medium" }) =>
      cached(
        ["date", locale, options],
        () => new Intl.DateTimeFormat(locale, options),
      ).format(value),
    relative: (value, { now = new Date() } = {}) => {
      const format = cached(
        ["relative", locale],
        () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" }),
      );
      const elapsed = value.getTime() - now.getTime();
      for (const [unit, size] of RELATIVE_UNITS) {
        // Truncated, not rounded: 59.6 minutes is not yet "1 hour ago", and
        // rounding would say "60 minutes ago" first.
        if (Math.abs(elapsed) >= size) {
          return format.format(Math.trunc(elapsed / size), unit);
        }
      }
      return format.format(0, "second");
    },
    plural: (count, forms) => {
      const category = cached(
        ["plural", locale],
        () => new Intl.PluralRules(locale),
      ).select(count);
      const form = forms[category] ?? forms.other;
      // A replacer function, not a string: the formatted count is inserted
      // as is, where a replacement string would read `$` patterns in it.
      return typeof form === "string"
        ? form.replaceAll("#", () => number(count))
        : form(number(count));
    },
  };
}

const byLocale = new Map<Locale, Formatters>();

/**
 * Number, date, relative-time and plural formatting bound to a locale, for
 * values inside translated strings and anywhere else a view shows one. Use these
 * rather than `toLocaleString` or a date library, so a new locale is handled
 * wherever the app formats.
 *
 * A translation set passes its own locale; code outside the router omits it
 * for the active one, and components use `useFormatters`.
 *
 * @example
 * const f = getFormatters("en");
 * const en = {
 *   posts: (count: number) => f.plural(count, { one: "# post", other: "# posts" }),
 *   joined: (date: Date) => `Joined ${f.date(date, { dateStyle: "long" })}`,
 * };
 */
export function getFormatters(locale: Locale = getLocale()): Formatters {
  let formatters = byLocale.get(locale);
  if (!formatters) {
    formatters = createFormatters(locale);
    byLocale.set(locale, formatters);
  }
  return formatters;
}
