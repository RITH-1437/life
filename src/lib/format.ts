export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Small counts as words, larger ones as digits. */
export const countWord = (n: number) => WORDS[n] ?? String(n);

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

