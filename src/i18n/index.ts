import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { localRecovery } from "../services/recoveryStorage";
import viCommon from "./common/vi.json";
import enCommon from "./common/en.json";
import viPractice from "./practice/vi.json";
import enPractice from "./practice/en.json";
import viAdmin from "./admin/vi.json";
import enAdmin from "./admin/en.json";
import viJourney from "./journey/vi.json";
import enJourney from "./journey/en.json";
const vi = { ...viCommon, ...viPractice, ...viAdmin, ...viJourney };
const en = { ...enCommon, ...enPractice, ...enAdmin, ...enJourney };
export type Language = "en" | "vi";
export function deviceLanguage(): Language {
  return (
    localRecovery.getItem("bandup_guide_language") ??
    (typeof navigator !== "undefined" ? navigator.language : "en")
  ).startsWith("vi")
    ? "vi"
    : "en";
}
export function applyLanguage(language: Language) {
  document.documentElement.lang = language;
  void i18n.changeLanguage(language);
}
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: deviceLanguage(),
  fallbackLng: "en",
  initAsync: false,
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
});
export const tr = (key: string) => i18n.t(key, { defaultValue: key });
export default i18n;
