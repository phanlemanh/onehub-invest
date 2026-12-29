// Chiều đỏ của soat-ten.sh trên bản chép, từ điển GIẢ (lưới thật): bốn ca phải đỏ, bản sạch xanh, thiếu lưới đỏ.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const O = dirname(fileURLToPath(import.meta.url));
const LUOI = process.env.TIN_SOAT ?? join(homedir(), "dev/onehub-coord/bin/tin-soat.mjs");
const g = mkdtempSync(join(tmpdir(), "soat-manh-"));
const sh = (d, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: d, encoding: "utf8", maxBuffer: 1 << 28 });
const goc = sh(O, "rev-parse", "--show-toplevel").trim();
const baseThat = sh(goc, "merge-base", "HEAD", "origin/main").trim();
const td = join(g, "td.json"), nk = join(g, "nk"); mkdirSync(nk);
writeFileSync(td, JSON.stringify({ brands: [{ t: "alphatin", code: "S91" }, { t: "betanha", code: "S92" }, { t: "gam,maweb", code: "S93" }], domains: [], khoIn: "", files: [], envVars: [], noiDung: "" }));

let hong = 0;
function ca(ten, tep, sua, muon, luoi = LUOI) {
  const d = join(g, `k${Math.random().toString(36).slice(2)}`); mkdirSync(join(d, "p"), { recursive: true }); cpSync(O, join(d, "p"), { recursive: true });
  // Base thật + một tên giả có sẵn nằm TRONG dòng dài nhất (như nợ cũ trên main).
  const that = sh(goc, "show", `${baseThat}:${tep}`).split("\n");
  const i = that.reduce((m, x, j) => (x.length > that[m].length ? j : m), 0);
  const ghep = (cum) => { const r = [...that]; r[i] += cum; return r.join("\n"); };
  sh(d, "init", "-q"); writeFileSync(join(d, tep), ghep(',"alphatin",')); writeFileSync(join(d, "khac.txt"), "a\n"); sh(d, "add", "-A"); sh(d, "commit", "-qm", "nen");
  sh(d, "update-ref", "refs/remotes/origin/main", "HEAD");
  writeFileSync(join(d, tep), ghep(sua)); sh(d, "add", "-A"); sh(d, "commit", "-qm", "nhanh");
  const r = spawnSync("bash", [join(d, "p/soat-ten.sh")], { cwd: d, encoding: "utf8", env: { ...process.env, PHAM_VI_KHOANG: "origin/main..HEAD", TIN_SOAT: luoi, ONEHUB_TIN_TU_DIEN_THU: td, ONEHUB_COORD_DIR: nk } });
  const dung = muon(r); if (!dung) hong++;
  console.log(`${dung ? "ĐẠT " : "HỎNG"} ${tep} · ${ten} · thoát ${r.status}`);
}
const xanh = (r) => r.status === 0 && /SOAT TEN OK/.test(r.stdout);
const do_ = (ma) => (r) => r.status === 1 && new RegExp(`trúng ${ma}/`).test(r.stdout);
for (const tep of ["LO-TRINH.html", "PRODUCT-MAP.md"]) {
  ca("chỉ thêm chữ sạch cạnh tên cũ → xanh", tep, ',"alphatin","chu-sach",', xanh);
  ca("thêm tên → đỏ", tep, ',"alphatin","betanha",', do_("S92"));
  ca("thay tên cũ bằng tên khác → đỏ", tep, ',"betanha",', do_("S92"));
  ca("thêm lần thứ hai của tên đã có → đỏ", tep, ',"alphatin","alphatin",', do_("S91"));
  ca("tên vắt qua chỗ cắt → đỏ", tep, ',"alphatin","gam,maweb",', do_("S93"));
  ca("thiếu lưới → đỏ", tep, ',"alphatin","chu-sach",', (r) => r.status === 2, join(g, "khong-co.mjs"));
}
rmSync(g, { recursive: true, force: true });
console.log(hong ? `CHIEU DO HONG (${hong})` : "CHIEU DO OK"); process.exit(hong ? 1 : 0);
