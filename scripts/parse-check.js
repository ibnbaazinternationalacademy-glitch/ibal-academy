/* Parse a TSX file and report where JSX balance breaks. */
const ts = require("/home/z/my-project/node_modules/typescript/lib/typescript.js");
const fs = require("fs");
const path = process.argv[2];
const src = fs.readFileSync(path, "utf8");
const sf = ts.createSourceFile(path, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX);

let stack = [];
function visit(node) {
  if (ts.isJsxOpeningElement(node)) {
    stack.push({ tag: node.tagName.getText(), line: sf.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
  } else if (ts.isJsxClosingElement(node)) {
    const tag = node.tagName.getText();
    const top = stack[stack.length - 1];
    if (top && top.tag === tag) stack.pop();
    else {
      console.log(`MISMATCH at line ${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}: closing </${tag}> but stack top is <${top ? top.tag + ":" + top.line : "empty"}>`);
      stack.pop();
    }
  }
  ts.forEachChild(node, visit);
}
visit(sf);
console.log("UNCLOSED:", stack.map(s => `${s.tag}:${s.line}`).join(", ") || "(none)");
