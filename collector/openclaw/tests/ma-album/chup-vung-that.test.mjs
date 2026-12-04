// Bài thử của chup-vung-that.mjs trên thư mục giả, launchctl giả — không đọc ~/.openclaw. Mỗi mục trong danh sách có một đối chứng đỏ.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TEP = join(dirname(fileURLToPath(import.meta.url)), "chup-vung-that.mjs");
const ghi = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s); };
function dung(t) {
  const g = mkdtempSync(join(tmpdir(), "vung-that-")); t.after(() => rmSync(g, { recursive: true, force: true }));
  const oc = join(g, "oc");
  ghi(join(oc, "openclaw.json"), '{"gateway":{"mode":"local"}}');
  ghi(join(oc, "extensions/zalouser/dist/a.mjs"), "aaaa");
  ghi(join(oc, "hooks/h/handler.js"), "hhhh");
  ghi(join(oc, "runtime/v1/bin/bun"), "bbbb"); symlinkSync("v1", join(oc, "runtime/current"));
  ghi(join(oc, "state/x.sqlite"), "x"); ghi(join(oc, "logs/l.log"), "l"); ghi(join(oc, "credentials/c.json"), "c");
  const pid = (p) => { ghi(join(g, "bin/launchctl"), `#!/bin/bash\nprintf -- '${p}\\t0\\tai.openclaw.gateway\\n'\n`); chmodSync(join(g, "bin/launchctl"), 0o755); };
  pid("4242");
  const chay = (...a) => { const r = spawnSync(process.execPath, [TEP, ...a], { encoding: "utf8", env: { PATH: `${join(g, "bin")}:/usr/bin:/bin` } }); return { rc: r.status, out: r.stdout + r.stderr }; };
  const chup = (ten) => chay("chup", oc, join(g, ten));
  const so = () => { const r = chup("sau"); assert.equal(r.rc, 0, r.out); return chay("so", join(g, "truoc"), join(g, "sau")); };
  const r = chup("truoc"); assert.equal(r.rc, 0, r.out);
  return { g, oc, pid, chup, so };
}
test("không đổi gì → xanh; gateway ghi state, logs, credentials → vẫn xanh, state được báo", (t) => {
  const f = dung(t);
  assert.equal(f.so().rc, 0);
  ghi(join(f.oc, "logs/l.log"), "l2"); ghi(join(f.oc, "credentials/c.json"), "c2");
  let r = f.so(); assert.equal(r.rc, 0, r.out); assert.doesNotMatch(r.out, /CHI BAO/);
  ghi(join(f.oc, "state/moi"), "2");
  r = f.so(); assert.equal(r.rc, 0, r.out); assert.match(r.out, /CHI BAO: phần còn lại đổi/);
});
const giuGio = (p, s) => { writeFileSync(p, s); utimesSync(p, 1, 1); }; // cùng kích thước, giờ sửa giả: chỉ băm mới thấy
for (const [ten, muc, doi] of [
  ["PID gateway", "pid", (f) => f.pid("4343")],
  ["nội dung cấu hình, cùng kích thước", "openclaw.json", (f) => giuGio(join(f.oc, "openclaw.json"), '{"gateway":{"mode":"LOCAL"}}')],
  ["nội dung extensions, cùng kích thước", "extensions", (f) => giuGio(join(f.oc, "extensions/zalouser/dist/a.mjs"), "aaab")],
  ["thêm tệp ở extensions", "extensions", (f) => ghi(join(f.oc, "extensions/zalouser/dist/b.mjs"), "")],
  ["nội dung hooks", "hooks", (f) => giuGio(join(f.oc, "hooks/h/handler.js"), "hhhi")],
  ["xoá tệp ở hooks", "hooks", (f) => { ghi(join(f.oc, "hooks/h/k.js"), "k"); f.chup("truoc"); unlinkSync(join(f.oc, "hooks/h/k.js")); }],
  ["nội dung runtime, kích thước khác", "runtime", (f) => giuGio(join(f.oc, "runtime/v1/bin/bun"), "bbbbb")],
  ["lối tắt runtime/current trỏ nơi khác", "runtime", (f) => { unlinkSync(join(f.oc, "runtime/current")); symlinkSync("v2", join(f.oc, "runtime/current")); }],
]) test(`đổi ${ten} → đỏ đúng mục ${muc}`, (t) => {
  const f = dung(t); doi(f);
  const r = f.so(); assert.equal(r.rc, 1, r.out);
  assert.deepEqual(r.out.split("\n").filter((d) => d.startsWith("DO:")), [`DO: ${muc} đổi trong lượt`]);
});
test("mục rỗng hay thiếu, không có PID → không đo được, không coi là xanh; không in tên tệp", (t) => {
  let f = dung(t); ghi(join(f.oc, "openclaw.json"), "");
  let r = f.chup("x"); assert.equal(r.rc, 3); assert.match(r.out, /KHONG DO DUOC: openclaw\.json/);
  f = dung(t); rmSync(join(f.oc, "hooks"), { recursive: true }); assert.notEqual(f.chup("x").rc, 0);
  f = dung(t); chmodSync(join(f.oc, "hooks/h/handler.js"), 0); r = f.chup("x"); assert.equal(r.rc, 3); assert.match(r.out, /KHONG DO DUOC: lỗi đọc \(EACCES\)/); assert.doesNotMatch(r.out, /handler|hooks/);
  f = dung(t); f.pid("-"); r = f.chup("x"); assert.equal(r.rc, 3); assert.match(r.out, /pid/);
  f = dung(t); r = f.chup("truoc"); assert.doesNotMatch(r.out + readFileSync(join(f.g, "truoc"), "utf8"), /zalouser|handler\.js|c\.json/);
});
