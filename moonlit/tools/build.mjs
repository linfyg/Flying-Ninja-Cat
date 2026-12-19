import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const path = name => fileURLToPath(new URL("../" + name, import.meta.url));
const read = name => readFileSync(path(name), "utf8").replaceAll("\r\n","\n");
const source = ["src/item-data.js","assets/music.js","src/motion.js","assets/night.js","src/offline.js","src/game.js"]
  .map(file => "// ---- " + file + " ----\n" + read(file))
  .join("\n;\n");
if (/<\/script/i.test(source)) throw new Error("Escape script terminators in source strings");
const html = read("src/shell.html")
  .replace("/* @style */", () => read("src/style.css"))
  .replace("/* @scripts */", () => '(() => {\n"use strict";\n' + source + '\n})();');
if (process.argv.includes("--check")) {
  if (read("index.html") !== html) throw new Error("Run npm run build to update the offline copy.");
} else {
  writeFileSync(path("index.html"),html);
}
console.log("Standalone HTML · " + Buffer.byteLength(html) + " bytes");
