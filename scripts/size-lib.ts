/** Scripts and styles a page asks for. Old-browser fallbacks (noModule) are never downloaded by supported ones. */
export function pageFiles(html: string): string[] {
  const tags = html.match(/<(script|link)\b[^>]*>/g) ?? [];
  const files = tags.flatMap((tag) => {
    if (/\snomodule/i.test(tag)) return [];
    if (tag.startsWith("<link") && !tag.includes('rel="stylesheet"')) return [];
    return /\s(?:src|href)="([^"]+\.(?:js|css))"/.exec(tag)?.[1] ?? [];
  });
  return [...new Set(files)];
}

export type Size = { name: string; bytes: number; limit: number };
export const overBudget = (sizes: Size[]) => sizes.filter((s) => s.bytes > s.limit).map((s) => `${s.name} is over its limit`);
