/**
 * Online, the app lives under /AirAware. Next.js adds that to page links by itself,
 * but not to files that code downloads. Use this for those.
 */
export function withBasePath(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}/${path.replace(/^\//, "")}`;
}
