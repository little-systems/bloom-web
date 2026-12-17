// Bloom's own strings, through the shell's own I18n (common/i18n): English.
import { catalogs } from "../vendor/bloom-shell/common/i18n/catalogs.js";
import { translate } from "../vendor/bloom-shell/common/i18n/i18n.js";

/** I18n.t(key, params); a numeric `count` picks the plural form, as I18n.tCount does. */
export function t(key: string, params?: Record<string, string | number>): string {
  return translate(catalogs, "en", key, params) ?? key;
}
