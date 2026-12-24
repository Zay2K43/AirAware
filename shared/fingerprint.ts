// A short code for exact texts. An approval counts only while the code still matches. Used when building, never in the browser.
import { createHash } from "node:crypto";

export const fingerprint = (...texts: string[]) => createHash("sha256").update(JSON.stringify(texts)).digest("hex").slice(0, 16);
