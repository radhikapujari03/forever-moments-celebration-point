import { useCallback, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from './languageContext';
import { resolveMessage } from '../i18n/messages';

const LANGUAGE_STORAGE_KEY = 'fm_language';

function readInitialLanguage() {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'mr') return saved;
  } catch {
    // Ignore storage errors.
  }
  return document.documentElement.lang === 'mr' ? 'mr' : 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(readInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors.
    }
  }, [language]);

  const setLanguage = useCallback((nextLang) => {
    setLanguageState(nextLang === 'mr' ? 'mr' : 'en');
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'mr' ? 'en' : 'mr'));
  }, []);

  const tr = useCallback(
    (enText, mrText) => (language === 'mr' && mrText ? mrText : enText),
    [language]
  );

  const t = useCallback(
    (key) => resolveMessage(language, key),
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      isMarathi: language === 'mr',
      setLanguage,
      toggleLanguage,
      tr,
      t,
    }),
    [language, setLanguage, toggleLanguage, tr, t]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export default LanguageProvider;
