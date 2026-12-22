// Tiny static server for testing on a laptop, tablet or phone on the same Wi-Fi.
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const dir = path.join(__dirname, "..", "www"), port = process.env.PORT || 8080;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  const f = path.join(dir, path.normalize(p));
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(200, { "Content-Type": types[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(f).pipe(res);
}).listen(port, "0.0.0.0", () => {
  console.log("Laptop:  http://localhost:" + port);
  for (const l of Object.values(os.networkInterfaces()).flat()) if (l && l.family === "IPv4" && !l.internal) console.log("Phone/tablet on same Wi-Fi:  http://" + l.address + ":" + port);
});
