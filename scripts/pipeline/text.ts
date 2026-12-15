/** Ethiopic, Ethiopic Supplement, Ethiopic Extended and Ethiopic Extended-A. */
const ETHIOPIC_LETTER = /[ሀ-ፚᎀ-᎟ⶀ-⷟꬀-꬯]/u;

/** True when the text contains at least one Ge'ez letter. */
export function hasEthiopicText(text: string): boolean {
  return ETHIOPIC_LETTER.test(text);
}
