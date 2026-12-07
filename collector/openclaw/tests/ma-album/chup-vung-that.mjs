// Chụp và so vùng OpenClaw thật trước/sau một lượt đo (ma-album-s03, GS 03/12). Chỉ đọc. Mạnh cho dùng 03/12 («GT0 theo khuyên»).
//   node chup-vung-that.mjs chup <gốc .openclaw> <tệp ra>     node chup-vung-that.mjs so <tệp trước> <tệp sau>
// ĐỎ khi đổi: PID gateway; openclaw.json; extensions/; hooks/; runtime/ — theo đường dẫn, loại, kích thước, băm (lối tắt: đích của nó).
// CHỈ BÁO: số mục và giờ sửa mới nhất của phần còn lại. Không bước vào logs, spool, agents, media, credentials.
// Không in nội dung hay tên tệp: chỉ số mục, tổng kích thước và một mã băm gộp cho mỗi mục.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createReadStream, lstatSync, readFileSync, readdirSync, readlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MUC = ["openclaw.json", "extensions", "hooks", "runtime"];
const BO = new Set(["logs", "spool", "agents", "media", "credentials"]);
const bam = (p) => new Promise((ok, loi) => { const h = createHash("sha256"); createReadStream(p).on("error", loi).on("data", (d) => h.update(d)).on("end", () => ok(h.digest("hex"))); });

async function chupMuc(goc, ten) {
  const h = createHash("sha256"); let n = 0, byte = 0;
  const di = async (p, r) => {
    const s = lstatSync(p); n++;
    if (s.isSymbolicLink()) h.update(`l\0${r}\0${readlinkSync(p)}\n`);
    else if (s.isDirectory()) { h.update(`d\0${r}\n`); for (const e of readdirSync(p).sort()) await di(join(p, e), `${r}/${e}`); }
    else if (s.isFile()) { byte += s.size; h.update(`f\0${r}\0${s.size}\0${await bam(p)}\n`); }
    else h.update(`?\0${r}\n`);
  };
  await di(join(goc, ten), ten);
  return { so_muc: n, byte, bam: h.digest("hex") };
}
function phanConLai(goc) {
  let n = 0, moi = 0;
  const di = (d, dau) => {
    let es; try { es = readdirSync(d); } catch { return; }
    for (const e of es) {
      if (dau && (MUC.includes(e) || BO.has(e))) continue;
      const p = join(d, e); let s; try { s = lstatSync(p); } catch { continue; }
      n++; moi = Math.max(moi, Math.floor(s.mtimeMs / 1000));
      if (s.isDirectory()) di(p, false);
    }
  };
  di(goc, true);
  return { so_muc: n, gio_sua_moi_nhat: moi };
}
const pid = () => execFileSync("launchctl", ["list"], { encoding: "utf8" }).split("\n").map((d) => d.split(/\s+/)).find((c) => c[2] === "ai.openclaw.gateway")?.[0] ?? "";

// lỗi đọc tệp của node mang đường dẫn: chỉ in mã lỗi
process.on("uncaughtException", (e) => { console.log(`KHONG DO DUOC: lỗi đọc (${e.code ?? e.name})`); process.exit(3); });
const [lenh, a, b] = process.argv.slice(2);
if (lenh === "chup" && a && b) {
  const t = Date.now(), kq = { pid: pid() };
  for (const m of MUC) kq[m] = await chupMuc(a, m);
  kq.con_lai = phanConLai(a);
  const thieu = [];
  if (!/^\d+$/.test(kq.pid)) thieu.push("pid");
  for (const m of MUC) if (kq[m].byte === 0) thieu.push(m);   // rỗng thì không đo được gì, không coi là «không đổi»
  if (thieu.length) { console.log(`KHONG DO DUOC: ${thieu.join(", ")}`); process.exit(3); }
  writeFileSync(b, JSON.stringify(kq));
  console.log(`chup: pid ${kq.pid} · ${MUC.map((m) => `${m} ${kq[m].so_muc} mục ${kq[m].byte} byte`).join(" · ")} · ${((Date.now() - t) / 1000).toFixed(1)}s`);
} else if (lenh === "so" && a && b) {
  const [x, y] = [a, b].map((p) => JSON.parse(readFileSync(p, "utf8")));
  const doi = ["pid", ...MUC].filter((m) => JSON.stringify(x[m]) !== JSON.stringify(y[m]));
  if (JSON.stringify(x.con_lai) !== JSON.stringify(y.con_lai)) console.log(`CHI BAO: phần còn lại đổi ${JSON.stringify(x.con_lai)} → ${JSON.stringify(y.con_lai)}`);
  for (const m of doi) console.log(`DO: ${m} đổi trong lượt`);
  if (doi.length) process.exit(1);
  console.log(`ok: ${1 + MUC.length} mục không đổi (pid, ${MUC.join(", ")})`);
} else { console.log("dùng: chup <gốc> <tệp ra> | so <trước> <sau>"); process.exit(2); }
