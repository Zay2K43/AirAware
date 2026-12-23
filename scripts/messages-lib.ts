import ts from "typescript";

const allowedBlanks = ["time", "start", "end", "area", "value", "date", "source"];
type Spanish = Record<string, { text: string; status: string }>;

const blanksIn = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

export function checkCatalogs(
  en: Record<string, string>,
  es: Spanish,
  declared: Record<string, readonly string[]>,
): string[] {
  const errors: string[] = [];
  for (const key of Object.keys(es)) if (!(key in en)) errors.push(`"${key}" is missing from en.json`);
  for (const [key, text] of Object.entries(en)) {
    const spanish = es[key];
    if (!spanish) {
      errors.push(`"${key}" is missing from es.json`);
      continue;
    }
    const found = blanksIn(text);
    if (found.join() !== blanksIn(spanish.text).join()) errors.push(`"${key}": blanks differ between languages`);
    for (const name of found) if (!allowedBlanks.includes(name)) errors.push(`"${key}": {${name}} is not allowed`);
    if (found.join() !== [...(declared[key] ?? [])].sort().join()) errors.push(`"${key}": update src/lib/blanks.ts`);
    if (spanish.status !== "draft" && spanish.status !== "approved") errors.push(`"${key}": status must be draft or approved`);
  }
  return errors;
}

const readableAttributes = ["aria-label", "alt", "title", "placeholder", "label", "heading", "summary"];

/** Words typed straight into a component instead of coming from the catalog. */
export function findHardcodedText(file: string, source: string): string[] {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const report = (node: ts.Node, text: string) => {
    if (!/\p{L}/u.test(text)) return;
    const line = tree.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    found.push(`${file}:${line} "${text.trim()}"`);
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) report(node, node.text);
    if (ts.isJsxAttribute(node) && readableAttributes.includes(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer)) {
      report(node, node.initializer.text);
    }
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent) && node.expression && ts.isStringLiteralLike(node.expression)) {
      report(node, node.expression.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}
