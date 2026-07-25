"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "en" | "kn";

/** Static UI dictionary. AI-generated content (co-pilot, chat) is translated
 *  by asking GLM to respond in Kannada directly — see api.ts `lang` param. */
const DICT: Record<string, { en: string; kn: string }> = {
  dashboard: { en: "Dashboard", kn: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್" },
  askPrahari: { en: "Ask PRAHARI", kn: "ಪ್ರಹರಿ ಕೇಳಿ" },
  networkGraph: { en: "Network Graph", kn: "ಜಾಲ ನಕ್ಷೆ" },
  crimeMap: { en: "Crime Map", kn: "ಅಪರಾಧ ನಕ್ಷೆ" },
  riskRegistry: { en: "Risk Registry", kn: "ಅಪಾಯ ನೋಂದಣಿ" },
  executiveIntelligence: { en: "Executive Intelligence", kn: "ಕಾರ್ಯಕಾರಿ ಗುಪ್ತಚರ" },
  totalFirs: { en: "Total FIRs", kn: "ಒಟ್ಟು ಎಫ್‌ಐಆರ್‌ಗಳು" },
  underInvestigation: { en: "Under Investigation", kn: "ತನಿಖೆಯಲ್ಲಿದೆ" },
  undetected: { en: "Undetected", kn: "ಪತ್ತೆಯಾಗಿಲ್ಲ" },
  policeStations: { en: "Police Stations", kn: "ಪೊಲೀಸ್ ಠಾಣೆಗಳು" },
  recentCases: { en: "Recent cases", kn: "ಇತ್ತೀಚಿನ ಪ್ರಕರಣಗಳು" },
  analyzeCase: { en: "Analyze case", kn: "ಪ್ರಕರಣ ವಿಶ್ಲೇಷಿಸಿ" },
  investigationCopilot: { en: "Investigation Co-pilot", kn: "ತನಿಖಾ ಸಹಾಯಕ" },
  recommendedActions: { en: "Recommended actions", kn: "ಶಿಫಾರಸು ಮಾಡಿದ ಕ್ರಮಗಳು" },
  similarCases: { en: "Similar cases", kn: "ಇದೇ ರೀತಿಯ ಪ್ರಕರಣಗಳು" },
  investigationChecklist: { en: "Investigation checklist", kn: "ತನಿಖಾ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ" },
  accused: { en: "Accused", kn: "ಆರೋಪಿ" },
  victimsAndSections: { en: "Victims & sections", kn: "ಬಲಿಪಶುಗಳು ಮತ್ತು ಕಲಂಗಳು" },
  briefFacts: { en: "Brief facts", kn: "ಸಂಕ್ಷಿಪ್ತ ಸಂಗತಿಗಳು" },
  officerSignIn: { en: "Officer sign in", kn: "ಅಧಿಕಾರಿ ಸೈನ್ ಇನ್" },
  signOut: { en: "Sign out", kn: "ಸೈನ್ ಔಟ್" },
  lightMode: { en: "Light mode", kn: "ಬೆಳಕಿನ ಮೋಡ್" },
  darkMode: { en: "Dark mode", kn: "ಡಾರ್ಕ್ ಮೋಡ್" },
  quickSearch: { en: "Quick search", kn: "ತ್ವರಿತ ಹುಡುಕಾಟ" },
  whyThisRiskScore: { en: "Why this risk score", kn: "ಈ ಅಪಾಯದ ಅಂಕ ಏಕೆ" },
  linkedCases: { en: "linked cases", kn: "ಸಂಬಂಧಿತ ಪ್ರಕರಣಗಳು" },
  jurisdictions: { en: "jurisdictions", kn: "ಅಧಿಕಾರ ವ್ಯಾಪ್ತಿಗಳು" },
  knownAssociates: { en: "Known associates", kn: "ತಿಳಿದಿರುವ ಸಹಚರರು" },
  noAssociates: { en: "No known associates in the database.", kn: "ದತ್ತಾಂಶದಲ್ಲಿ ಯಾವುದೇ ಸಹಚರರು ಇಲ್ಲ." },
  noAccusedSelected: { en: "No accused selected.", kn: "ಯಾವುದೇ ಆರೋಪಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ." },
  age: { en: "Age", kn: "ವಯಸ್ಸು" },
  maritalStatus: { en: "Marital Status", kn: "ವೈವಾಹಿಕ ಸ್ಥಿತಿ" },
  phone: { en: "Phone", kn: "ಫೋನ್" },
  address: { en: "Address", kn: "ವಿಳಾಸ" },
  height: { en: "Height", kn: "ಎತ್ತರ" },
  marks: { en: "ID Marks", kn: "ಗುರುತಿನ ಗುರುತುಗಳು" },
  vehicle: { en: "Vehicle", kn: "ವಾಹನ" },
  build: { en: "Build", kn: "ಶರೀರ ವಿನ್ಯಾಸ" },
};

export function t(lang: Lang, key: keyof typeof DICT): string {
  return DICT[key]?.[lang] ?? key;
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx>({ lang: "en", setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = (localStorage.getItem("prahari-lang") as Lang) || "en";
    setLangState(saved);
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("prahari-lang", l);
  };
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
