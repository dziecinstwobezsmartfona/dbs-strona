/** "KUJAWSKO-POMORSKIE" / "warszawski zachodni" → "Kujawsko-Pomorskie" / "Warszawski Zachodni" (each word and each hyphenated part). */
export function toTitleCase(name: string): string {
  return name.toLocaleLowerCase('pl-PL').replace(/(^|[\s-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toLocaleUpperCase('pl-PL'));
}

/** Polish number format: 12 345 */
export const formatNumber = (n: number): string => n.toLocaleString('pl-PL');
