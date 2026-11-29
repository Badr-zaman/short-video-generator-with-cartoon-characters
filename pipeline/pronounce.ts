// Spoken-text fixes. The voice engine reads stretched words letter by letter ("Hiii" → "hih-ih-EYE",
// "Waaah" → "wa-ah-uh", "Shh" → "S-H-H"). Captions keep the original text; only what is spoken changes.

// Whole-word replacements, applied after stretched letters are collapsed. Keys are lowercase.
const WORDS: Record<string, string> = {
  hii: "hi",
  heyy: "hey",
  eww: "ew",
  sh: "shush",
  shh: "shush",
  m: "hmm",
  mm: "hmm",
  mhm: "mm hmm",
  pwease: "pleeze", // "pw" makes the engine say "pee-weez"
  pweeze: "pleeze",
};

function keepCase(original: string, replacement: string) {
  if (original === original.toUpperCase() && original.length > 1) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

export function fixPronunciation(text: string): string {
  // Whole words, contractions included ("I'm" stays one word so its "m" is never touched).
  return text.replace(/[A-Za-z]+(?:['’][A-Za-z]+)*/g, (word) => {
    // "Hiiii" → "Hi", "Waaaah" → "Wah", "Noooo" → "No": any letter repeated 3+ times becomes one.
    const collapsed = word.replace(/([a-z])\1{2,}/gi, "$1"); // case-insensitive: "Mmm", "Oooh" too
    if (word.length === 1) return word; // a lone letter like the "m" in "a.m." is left alone
    const mapped = WORDS[collapsed.toLowerCase()];
    return mapped ? keepCase(collapsed, mapped) : collapsed;
  });
}
