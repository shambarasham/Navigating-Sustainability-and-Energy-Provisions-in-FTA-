const agreementNames: Readonly<Record<string, string>> = {
  CPTPP: "Comprehensive and Progressive Agreement for Trans-Pacific Partnership",
  MEEPA: "Malaysia–European Free Trade Association Economic Partnership Agreement",
  "Australia–EU FTA": "Australia–European Union Free Trade Agreement",
};

export function agreementName(agreement: string) {
  return agreementNames[agreement] ?? agreement;
}
