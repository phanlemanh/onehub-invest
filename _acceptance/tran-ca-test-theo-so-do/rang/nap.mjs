// nap.mjs — nạp trước (node --import) một tệp test ĐÚNG NHƯ TRONG CÂY, thay đúng ba thứ quanh nó, theo tệp cấu hình RANG_CFG:
//   · mã nguồn của tệp đích, khi cấu hình nêu bản khác (bản gốc trước HT78, hay bản sao hỏng của chiều đỏ);
//   · `test` của node:test: ghi trần đã khai, chia trần cho `chia`; ca không khai trần thì chỉ ghi, không chạy;
//   · `spawnSync` gọi db-thu.sh: ghi trần lượt con, chia cho `chia`, và thay lệnh kiểm thật bằng kiem-gia.mjs.
// Cấu hình: { dich, nguon?, ghi, chia, than: "khong"|"cho"|"that", choMs?, chiCa?, kiemGia? }. `ghi` nhận mỗi dòng một JSON.
import { appendFileSync, readFileSync } from "node:fs";
import { createRequire, registerHooks, syncBuiltinESMExports } from "node:module";
import { pathToFileURL } from "node:url";

const cfg = JSON.parse(readFileSync(process.env.RANG_CFG, "utf8"));
const ghi = (o) => appendFileSync(cfg.ghi, `${JSON.stringify(o)}\n`);
const DICH = pathToFileURL(cfg.dich).href;
registerHooks({
  load(url, ctx, next) {
    if (url === DICH && cfg.nguon) return { format: "module", source: readFileSync(cfg.nguon, "utf8"), shortCircuit: true };
    return next(url, ctx);
  },
});

const req = createRequire(import.meta.url);
const nt = req("node:test");
const cp = req("node:child_process");
const testThat = nt.test;
const spawnThat = cp.spawnSync;
let caDang = null;
const conSong = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const pidDaGhi = (ca) => readFileSync(cfg.ghi, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  .filter((o) => o.k === "song" && o.ca === ca).flatMap((o) => [o.con, o.chau]);

nt.test = (ten, opt, fn) => {
  if (typeof opt === "function") { fn = opt; opt = {}; }
  ghi({ k: "ca", ten, tran: opt.timeout ?? null });
  if (cfg.than === "khong" || opt.timeout == null || (cfg.chiCa && !cfg.chiCa.some((c) => ten.startsWith(`${c} `)))) return undefined;
  const than = cfg.than === "cho" ? () => new Promise((r) => { setTimeout(r, cfg.choMs); }) : fn;
  return testThat(ten, { ...opt, timeout: opt.timeout / cfg.chia }, async (t) => {
    caDang = ten;
    try { return await than(t); } finally { ghi({ k: "xong", ten, conSong: pidDaGhi(ten).filter(conSong).length }); }
  });
};
cp.spawnSync = (lenh, doi, opt) => {
  if (!cfg.kiemGia || !doi?.[0]?.endsWith("/db/db-thu.sh")) return spawnThat(lenh, doi, opt);
  const i = doi.findIndex((a) => String(a).endsWith("/scripts/kiem-tin-rao-gan-khu-vuc.mjs"));
  if (i < 0) throw new Error("nap.mjs: lượt con không gọi kiem-tin-rao-gan-khu-vuc.mjs");
  ghi({ k: "luot", ca: caDang, lenh: doi.slice(i + 1).join(" "), tran: opt?.timeout ?? null });
  return spawnThat(lenh, doi.with(i, cfg.kiemGia), { ...opt, timeout: opt.timeout / cfg.chia, env: { ...process.env, RANG_CA: caDang } });
};
syncBuiltinESMExports();
