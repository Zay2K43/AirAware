export type Exception = { key: string; word: string; reason: string };

/** Blocked words found as whole words, in any letter case. */
export function findBlocked(text: string, words: string[]): string[] {
  return words.filter((word) => new RegExp(`(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])`, "iu").test(text));
}

export function validateExceptions(exceptions: Partial<Exception>[]): string[] {
  return exceptions
    .filter((e) => !e.key || !e.word || !e.reason?.trim())
    .map((e) => `Exception for "${e.key}" / "${e.word}" needs a key, a word and a written reason`);
}

/** Words on a built page that are not allowed there. An exception covers only its own message's text. */
export function pageProblems(text: string, words: string[], exceptions: Exception[], messages: Record<string, string>): string[] {
  const rest = exceptions.reduce((left, e) => (messages[e.key] ? left.replaceAll(messages[e.key]!, " ") : left), text);
  return findBlocked(rest, words);
}

export function pageText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** A rough U.S. school grade (Flesch-Kincaid), for warnings only. */
export function gradeLevel(text: string): number {
  const words = text.match(/[A-Za-z']+/g) ?? [];
  if (!words.length) return 0;
  const sentences = Math.max(1, (text.match(/[.!?]+/g) ?? []).length);
  const syllables = words.reduce((total, word) => {
    const groups = word.toLowerCase().replace(/e$/, "").match(/[aeiouy]+/g);
    return total + Math.max(1, groups?.length ?? 0);
  }, 0);
  return 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
}
