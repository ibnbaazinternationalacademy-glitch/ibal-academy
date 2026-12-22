/* Full push/pop trace for a line range. */
const ts = require("/home/z/my-project/node_modules/typescript/lib/typescript.js");
const fs = require("fs");
const path = process.argv[2];
const from = Number(process.argv[3]), to = Number(process.argv[4]);
const src = fs.readFileSync(path, "utf8");
const sf = ts.createSourceFile(path, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);

function visit(node) {
  const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  if (ts.isJsxOpeningElement(node)) console.log(`OPEN  <${node.tagName.getText()}> @${line}`);
  else if (ts.isJsxClosingElement(node)) console.log(`CLOSE </${node.tagName.getText()}> @${line}`);
  else if (ts.isJsxSelfClosingElement(node)) console.log(`SELF  <${node.tagName.getText()}/> @${line}`);
  ts.forEachChild(node, visit);
}
visit(sf);
