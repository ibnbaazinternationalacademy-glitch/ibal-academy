/* Report the FIRST parse diagnostics with context. */
const ts = require("/home/z/my-project/node_modules/typescript/lib/typescript.js");
const fs = require("fs");
const path = process.argv[2];
const src = fs.readFileSync(path, "utf8");
const sf = ts.createSourceFile(path, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);
const diags = sf.parseDiagnostics;
console.log("total:", diags.length);
for (const d of diags.slice(0, 8)) {
  const { line, character } = sf.getLineAndCharacterOfPosition(d.start);
  console.log(`L${line + 1}:${character + 1} TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  console.log("   |", src.split("\n")[line].slice(0, 160));
}
