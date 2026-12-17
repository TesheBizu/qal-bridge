/** Hand-picked words for the home screen, as stable entry keys. */

/** A word of the day in both languages, as entry keys. */
export type DailyWord = { en: string; am: string };

/**
 * One of these is the word of the day, in turn. They are words a learner may
 * not know yet, each with a translation that says the same thing.
 */
export const DAILY_WORDS: readonly DailyWord[] = [
  { en: 'beseech|verb', am: 'ለመነ|verb' },
  { en: 'gravity|noun', am: 'ስበት|noun' },
  { en: 'uproot|verb', am: 'ነቃቀለ|verb' },
  { en: 'commentary|noun', am: 'ሐተታ|noun' },
  { en: 'nightmare|noun', am: 'ቅዠት|noun' },
  { en: 'grotesque|adjective', am: 'አስቀያሚ|adjective' },
  { en: 'subtle|adjective', am: 'ረቂቅ|adjective' },
  { en: 'rival|noun', am: 'ተወዳዳሪ|noun' },
  { en: 'talkative|adjective', am: 'ለፍላፊ|adjective' },
  { en: 'witty|adjective', am: 'ቀልደኛ|adjective' },
  { en: 'froth|noun', am: 'አረፋ|noun' },
  { en: 'chisel|noun', am: 'መሮ|noun' },
  { en: 'abundance|noun', am: 'ብዛት|noun' },
  { en: 'victor|noun', am: 'አሸናፊ|noun' },
  { en: 'agony|noun', am: 'ስቃይ|noun' },
  { en: 'coalition|noun', am: 'ኅብረት|noun' },
  { en: 'lineage|noun', am: 'ሐረግ|noun|3' },
  { en: 'excavation|noun', am: 'ቁፋሮ|noun' },
  { en: 'prolong|verb', am: 'አስረዘመ|verb' },
  { en: 'hearth|noun', am: 'ምድጃ|noun' },
  { en: 'stammer|verb', am: 'ተንተባተበ|verb' },
  { en: 'discern|verb', am: 'ለየ|verb' },
  { en: 'aroma|noun', am: 'ሽታ|noun' },
  { en: 'corroborate|verb', am: 'አረጋገጠ|verb' },
  { en: 'essence|noun', am: 'መሠረት|noun' },
  { en: 'solitude|noun', am: 'ብቸኛነት|noun' },
  { en: 'indispensable|adjective', am: 'አስፈላጊ|adjective' },
  { en: 'concord|noun', am: 'ስምምነት|noun' },
  { en: 'prophecy|noun', am: 'ትንቢት|noun' },
  { en: 'bridle|noun', am: 'ልጓም|noun' },
  { en: 'gloomy|adjective', am: 'ቀፋፊ|adjective' },
  { en: 'adorn|verb', am: 'አሳመረ|verb' },
  { en: 'envious|adjective', am: 'ምቀኛ|adjective' },
  { en: 'orator|noun', am: 'ተናጋሪ|noun' },
  { en: 'knead|verb', am: 'ለወሰ|verb' },
  { en: 'commotion|noun', am: 'ሽብር|noun' },
  { en: 'agile|adjective', am: 'ንቁ|adjective' },
  { en: 'courier|noun', am: 'መልእክተኛ|noun' },
  { en: 'blessing|noun', am: 'ቡራኬ|noun' },
  { en: 'esteem|verb', am: 'አስከበረ|verb' },
  { en: 'chariot|noun', am: 'ሰረገላ|noun' },
  { en: 'beware|verb', am: 'ተጠነቀቀ|verb' },
  { en: 'divergence|noun', am: 'ልዩነት|noun' },
  { en: 'candid|adjective', am: 'ቀና|adjective|2' },
  { en: 'disseminate|verb', am: 'አሰራጨ|verb' },
  { en: 'gratitude|noun', am: 'ምስጋና|noun' },
  { en: 'congregate|verb', am: 'ተሰበሰበ|verb' },
  { en: 'relinquish|verb', am: 'ለቀቀ|verb' },
  { en: 'abolish|verb', am: 'ሻረ|verb' },
  { en: 'pluck|verb', am: 'ነጨ|verb' },
  { en: 'edifice|noun', am: 'ሕንጻ|noun' },
  { en: 'sever|verb', am: 'ቆረጠ|verb' },
  { en: 'interpreter|noun', am: 'አስተርጓሚ|noun' },
  { en: 'compassion|noun', am: 'ርኅራኄ|noun' },
  { en: 'rejoice|verb', am: 'ተደሰተ|verb' },
  { en: 'elite|noun', am: 'ልሂቃን|noun' },
  { en: 'rainbow|noun', am: 'ቀስተ ደመና|noun' },
  { en: 'patriot|noun', am: 'አርበኛ|noun' },
  { en: 'calamity|noun', am: 'መቅሠፍት|noun' },
  { en: 'aspire|verb', am: 'ተመኘ|verb' },
];

/** Picks an item for a calendar day, so it changes at local midnight. */
export function pickForDay<T>(items: readonly T[], date: Date): T {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (24 * 60 * 60 * 1000),
  );
  return items[day % items.length];
}

/** The first meaning without its aside, for small tiles: "river, stream; nature" → "river, stream". */
export function shortMeaning(english: string): string {
  return english
    .split(';')[0]
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
