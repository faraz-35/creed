import { readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

const read = path => readFileSync("dist/" + path);
const shell = ["index.html", "books.json", ...readdirSync("dist/assets").map(name => "assets/" + name)];
const hash = createHash("sha256");
for (const file of shell) hash.update(read(file));
for (const {id} of JSON.parse(read("books.json")).books) {
  const folder = "books/" + id + "/";
  const files = ["search/" + id + ".json", folder + "manifest.json"];
  for (const name of readdirSync("dist/" + folder, {recursive:true})) {
    if (/^(chapters|annotations|urdu|images|audio)\/.*\.(json|png|jpg|mp3)$/.test(name)) files.push(folder + name);
  }
  const bytes = files.reduce((sum, path) => sum + statSync("dist/" + path).size, 0);
  writeFileSync("dist/" + folder + "offline.json", JSON.stringify({files, bytes}));
}
const worker = readFileSync("scripts/worker.js", "utf8");
writeFileSync("dist/sw.js", "const assets = " + JSON.stringify(shell) + ";\nconst version = '" + hash.digest("hex") + "';\n" + worker);
