// Đo bộ nén Next dùng ở `next start` (router-server.js gọi next/dist/compiled/compression() không đối số).
const http = require("node:http");
const zlib = require("node:zlib");
const APP = process.argv[2];
const compression = require(require.resolve("next/dist/compiled/compression", { paths: [APP] }));
const ver = require(require.resolve("next/package.json", { paths: [APP] })).version;
const body = JSON.stringify({ stats: Array.from({ length: 300 }, (_, i) => ({ areaId: `a-${i}`, n: i })) });
const compress = compression();
const srv = http.createServer((req, res) => { compress(req, res, () => {}); res.setHeader("content-type", "application/json"); res.end(body); });
srv.listen(0, async () => {
  const port = srv.address().port;
  for (const ae of ["identity", "br", "gzip", "gzip, deflate, br", "br, gzip", "gzip, deflate, br, zstd"]) {
    const r = await new Promise((ok) => http.get({ port, headers: { "accept-encoding": ae } }, (m) => { const c = []; m.on("data", (b) => c.push(b)); m.on("end", () => ok({ h: m.headers, b: Buffer.concat(c) })); }));
    const e = r.h["content-encoding"];
    const giai = e === "gzip" ? zlib.gunzipSync(r.b) : e === "deflate" ? zlib.inflateSync(r.b) : e === "br" ? zlib.brotliDecompressSync(r.b) : r.b;
    console.log(`next ${ver} · accept-encoding «${ae}» → content-encoding «${e ?? "(không nén)"}» · ${r.b.length} byte · giải nén đúng JSON: ${giai.toString() === body}`);
  }
  srv.close();
});
