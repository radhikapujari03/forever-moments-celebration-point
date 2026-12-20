import { createContext } from 'react';

export const LanguageContext = createContext({
  language: 'en',
  isMarathi: false,
  setLanguage: () => {},
  toggleLanguage: () => {},
  tr: (en) => en,
  t: (key) => key,
});
