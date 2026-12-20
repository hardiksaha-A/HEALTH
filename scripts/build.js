// Copies src/ to www/ and stamps the service worker with a version hash of the files.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, ".."), src = path.join(root, "src"), out = path.join(root, "www");
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } })(out);
const h = crypto.createHash("sha1");
files.filter(f => path.basename(f) !== "sw.js").forEach(f => { h.update(path.relative(out, f)); h.update(fs.readFileSync(f)); });
const v = h.digest("hex").slice(0, 10), sw = path.join(out, "sw.js");
fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").split("__BUILD__").join(v));
console.log("Built www/ (" + files.length + " files), version " + v);
