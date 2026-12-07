// Language configurations with custom letter sets
export const LANGUAGE_CONFIGS: Record<string, {
  name: string;
  customLetters?: Record<string, { value: number; count: number }>;
}> = {
  en: { name: 'English' },
  de: { 
    name: 'German', 
    customLetters: {
      'Ä': { value: 6, count: 1 },
      'Ö': { value: 8, count: 1 },
      'Ü': { value: 6, count: 1 },
      'ß': { value: 10, count: 1 },
    }
  },
  fr: { 
    name: 'French', 
    customLetters: {
      'É': { value: 2, count: 2 },
      'È': { value: 4, count: 1 },
      'Ê': { value: 4, count: 1 },
      'Ë': { value: 4, count: 1 },
      'À': { value: 4, count: 1 },
      'Â': { value: 4, count: 1 },
      'Î': { value: 4, count: 1 },
      'Ï': { value: 4, count: 1 },
      'Ô': { value: 4, count: 1 },
      'Ù': { value: 4, count: 1 },
      'Û': { value: 4, count: 1 },
      'Ç': { value: 4, count: 1 },
      'Œ': { value: 10, count: 1 },
    }
  },
  es: { 
    name: 'Spanish', 
    customLetters: {
      'Ñ': { value: 8, count: 1 },
      'Á': { value: 4, count: 1 },
      'É': { value: 4, count: 1 },
      'Í': { value: 4, count: 1 },
      'Ó': { value: 4, count: 1 },
      'Ú': { value: 4, count: 1 },
      'Ü': { value: 6, count: 1 },
    }
  },
};
