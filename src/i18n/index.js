import { I18n } from "i18n-js";
import * as Localization from "expo-localization";
import translations from "./translations";

// Create instance
const i18n = new I18n(translations);

// ✅ SAFE locale detection (works on web + mobile)
const getLocale = () => {
  // Web
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language;
  }

  // Mobile (Android / iOS)
  if (Localization.locale) {
    return Localization.locale;
  }

  // Fallback
  return "en";
};

i18n.locale = getLocale();
i18n.enableFallback = true;

export default i18n;
