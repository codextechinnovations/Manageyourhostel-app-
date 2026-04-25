import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { I18n } from "i18n-js";
import translations from "./translations";

const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिंदी" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
];

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState("en");
  const [i18n, setI18n] = useState(new I18n(translations));

  useEffect(() => {
    loadSavedLanguage();
  }, []);

  const loadSavedLanguage = async () => {
    try {
      const savedLang = await AsyncStorage.getItem("appLanguage");
      if (savedLang) {
        changeLanguage(savedLang);
      }
    } catch (error) {
      console.log("Error loading saved language:", error);
    }
  };

  const changeLanguage = async (langCode) => {
    try {
      if (translations[langCode]) {
        const newI18n = new I18n(translations);
        newI18n.locale = langCode;
        newI18n.enableFallback = true;
        
        setLocale(langCode);
        setI18n(newI18n);
        await AsyncStorage.setItem("appLanguage", langCode);
      }
    } catch (error) {
      console.log("Error changing language:", error);
    }
  };

  const t = (key) => {
    return i18n.t(key) || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        locale,
        changeLanguage,
        t,
        i18n,
        languages: LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}

export default LanguageContext;
