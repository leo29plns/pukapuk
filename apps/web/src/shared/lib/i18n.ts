import {
  type Language,
  type LanguageChoice,
  languageSchema,
} from "@pukapuk/contract/preferences";

const DEFAULT_LANGUAGE: Language = "en";

/** Locale of a language when the browser does not name its region. */
const defaultLocales: Record<Language, string> = { en: "en-GB", fr: "fr" };

function languageOf(locale: string): Language | undefined {
  return languageSchema.safeParse(new Intl.Locale(locale).language).data;
}

/** Reads an `Accept-Language` header, the preferred locale first. */
function acceptedLocales(header: string): string[] {
  return header
    .split(",")
    .map((range) => {
      const [tag = "", weight] = range.split(";").map((part) => part.trim());
      return { tag, weight: Number(weight?.replace(/^q=/i, "") ?? 1) };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .flatMap(({ tag }) => {
      try {
        return [new Intl.Locale(tag).baseName];
      } catch {
        // Neither "*" nor a malformed tag names a locale.
        return [];
      }
    });
}

/**
 * Returns the locale of a page: the chosen language, or else the first one of
 * the browser that the site knows. It keeps the region that the browser gives,
 * such as `en-GB`, which decides how dates are written.
 */
export function negotiateLocale(
  choice: LanguageChoice,
  acceptLanguage: string | null,
): string {
  const locale = acceptedLocales(acceptLanguage ?? "").find((accepted) => {
    const language = languageOf(accepted);
    return choice === "system" ? language !== undefined : language === choice;
  });
  return (
    locale ?? defaultLocales[choice === "system" ? DEFAULT_LANGUAGE : choice]
  );
}

/** Returns a function that gives the messages for the locale of a page. */
export function defineMessages<Messages>(
  messages: Record<Language, Messages>,
): (locale: string) => Messages {
  return (locale) => messages[languageOf(locale) ?? DEFAULT_LANGUAGE];
}

/** The languages of the site only tell one from many; zero is one in French. */
interface PluralForms {
  one: string;
  other: string;
}

/** Returns a function that writes a count and the words that agree with it. */
export function pluralizer(
  language: Language,
): (count: number, forms: PluralForms) => string {
  const rules = new Intl.PluralRules(language);
  const number = new Intl.NumberFormat(language);
  return (count, { one, other }) =>
    `${number.format(count)} ${rules.select(count) === "one" ? one : other}`;
}
