#!/usr/bin/env node
// s06-thu-so-goc-co-dinh — phép đo của bốn vòng zt trên bộ thu số S06 (claudedp-0512-2, -4, -10, -11).
// Mọi chế độ trừ --raw chạy trên bản chép `git archive HEAD pipeline collector/docs` dưới os.tmpdir(), không DB
// (xoá DATABASE_URL), không mạng, không ghi vào cây kho; node_modules của pipeline nối bằng symlink.
//
//   --duong-ra  (E1, AC-1) tệp test bộ thu ở HEAD: đúng 64 ca qua, 0 đỏ; năm ca có tên ✔ (lượt lành thoát 0 có [nấc],
//               ghi một lần nạp một lần, ca đỏ ReferenceError, gocThuSo, tiến trình thật từ hai chỗ). Chiều đỏ trên bản
//               chép: (a) bỏ dòng rút batch của 0512-4 → đúng ca «ghi một lần» ✖; (b) trả gốc về ROOT của checkout → ca
//               tĩnh 0512-10 ✖.
//   --gom       (E2, AC-2) tệp test công cụ ghép 10/10; rồi chạy công cụ thật trên hai state giả: chạy thử không tạo đích;
//               --ghi tạo đích đúng số mục; --ghi lần hai thoát 3, đích không đổi; sha256 hai nguồn trước = sau mọi bước.
//   --raw       (E3, AC-3) CHỈ máy thu, chỉ đọc. Chụp danh sách tệp + sha256 của bốn chỗ dữ liệu cũ, chạy công cụ ghép ở chế
//               độ chạy thử trên hai tệp state thật, chụp lại, so: mọi tệp có trước còn nguyên đường và sha256. Chỉ in số
//               tệp và băm gộp, không in đường tệp. Không thấy thư mục ZV → thoát 2 (máy khác, không đo được).
//   --ap        (E6, AC-6) tờ áp có đủ năm thứ và đúng thứ tự bước triển khai.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { maxBuffer: 1 << 28 });
const tam = [];
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

function banChep() {
  const d = mkdtempSync(join(tmpdir(), "s06gc-")); tam.push(d);
  execFileSync("tar", ["x", "-C", d], { input: git("archive", "HEAD", "pipeline", "collector/docs"), maxBuffer: 1 << 28 });
  const nm = join(ROOT, "pipeline/node_modules");
  if (!existsSync(nm)) throw new Error(`thiếu ${nm} — cài phụ thuộc pipeline trước`);
  symlinkSync(nm, join(d, "pipeline/node_modules"));
  return d;
}
function chayTest(goc, tep) {
  const env = { ...process.env }; delete env.DATABASE_URL;
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=spec", tep],
    { cwd: join(goc, "pipeline"), env, encoding: "utf8", maxBuffer: 1 << 26, timeout: 600_000 });
  const out = (r.stdout || "") + (r.stderr || "");
  const so = (k) => Number((out.match(new RegExp(`ℹ ${k} (\\d+)`)) || [])[1] ?? NaN);
  const than = out.split("✖ failing tests:")[0];
  const ten = (dau) => [...new Set([...than.matchAll(new RegExp(`^\\s*${dau} (.+?) \\([0-9.]+m?s\\)$`, "gm"))].map((m) => m[1]))];
  return { code: r.status, out, pass: so("pass"), fail: so("fail"), ok: ten("✔"), hong: ten("✖") };
}
const tom = (k) => `exit ${k.code} · pass ${k.pass} · fail ${k.fail}`;
function thay(goc, tep, cu, moi) {
  const p = join(goc, tep); const s = readFileSync(p, "utf8");
  if (!s.includes(cu)) throw new Error(`không thấy đoạn cần cấy trong ${tep}: ${cu.slice(0, 60)}`);
  writeFileSync(p, s.replace(cu, moi));
}

const arg = process.argv.slice(2);
let loi = 0;
const bao = (dk, dongDo) => { if (!dk) { loi++; console.log(dongDo); } };
const coCa = (k, dau) => k.ok.some((t) => t.startsWith(dau));
const hongCa = (k, dau) => k.hong.some((t) => t.startsWith(dau));

const TEP_THU = "scripts/thu-so-s06.test.mjs";
const CA_AC1 = [
  "0512-2 main() chạy tới hết · lượt lành",
  "0512-4 main() chạy tới hết · lượt lành: batch cuối lượt ghi raw đúng MỘT lần",
  "0512-2 CA ĐỎ",
  "0512-10 gocThuSo",
  "0512-10 tiến trình thật",
];
const DONG_RUT = "    batch.length = 0; // 0512-4";
const DONG_GOC = "const { STATE_DIR, SNAP_ROOT } = gocThuSo();";
const GOC_CU = 'const STATE_DIR = join(ROOT, "state", "thu-so-s06"); const SNAP_ROOT = join(ROOT, "state", "seller-v5");';

try {
  if (arg[0] === "--duong-ra") {
    const k = chayTest(banChep(), TEP_THU);
    console.log(`HEAD: ${tom(k)}`);
    bao(k.code === 0 && k.pass === 64 && k.fail === 0, `DR-HEAD-DO: ${tom(k)}\n${k.out.slice(-3000)}`);
    for (const ca of CA_AC1) bao(coCa(k, ca), `DR-THIEU-CA: ${ca}`);
    if (CA_AC1.every((ca) => coCa(k, ca))) console.log(`✔ có đủ ${CA_AC1.length} ca có tên`);
    // (a) bỏ dòng rút batch
    const a = banChep();
    thay(a, "pipeline/thu-so-s06.mjs", DONG_RUT, "    // (cấy) bỏ rút batch //");
    const ka = chayTest(a, TEP_THU);
    console.log(`cấy bỏ rút batch: ${tom(ka)} · ✖ ${ka.hong.length} ca`);
    bao(ka.code !== 0 && ka.hong.length === 1 && hongCa(ka, CA_AC1[1]), `DR-CAY-A-KHONG-DO: ✖ ${JSON.stringify(ka.hong)}`);
    // (b) trả gốc về ROOT của checkout
    const b = banChep();
    thay(b, "pipeline/thu-so-s06.mjs", DONG_GOC, GOC_CU);
    const kb = chayTest(b, TEP_THU);
    console.log(`cấy gốc theo checkout: ${tom(kb)} · ✖ ${kb.hong.length} ca`);
    bao(kb.code !== 0 && hongCa(kb, "0512-10 tĩnh"), `DR-CAY-B-KHONG-DO: ✖ ${JSON.stringify(kb.hong)}`);
    if (!loi) console.log("DUONG-RA OK");
  } else if (arg[0] === "--gom") {
    const goc = banChep();
    const k = chayTest(goc, "scripts/gom-state-thu-so-s06.test.mjs");
    console.log(`tệp test công cụ ghép: ${tom(k)}`);
    bao(k.code === 0 && k.pass === 10 && k.fail === 0, `GOM-TEST-DO: ${tom(k)}\n${k.out.slice(-3000)}`);
    // Công cụ thật trên state giả: cũ 3 mục (1 có số, 1 het-han, 1 trùng cũ hơn), mới 2 mục (1 trùng mới hơn, 1 riêng)
    const d = mkdtempSync(join(tmpdir(), "s06gc-gom-")); tam.push(d);
    const cu = join(d, "cu.json"); const moi = join(d, "moi.json"); const dich = join(d, "goc", "state.json");
    writeFileSync(cu, JSON.stringify({ da_thu: {
      1: { phone: "+84900000001", status: "co-so", at: "2026-11-02T00:00:00Z" },
      2: { phone: null, status: "het-han", at: "2026-11-03T00:00:00Z" },
      3: { phone: null, status: "timeout", at: "2026-11-04T00:00:00Z" } } }));
    writeFileSync(moi, JSON.stringify({ da_thu: {
      3: { phone: "+84900000003", status: "co-so", at: "2026-12-05T00:00:00Z" },
      4: { phone: "+84900000004", status: "co-so", at: "2026-12-05T01:00:00Z" } } }));
    const shaNguon = () => sha(readFileSync(cu)) + sha(readFileSync(moi));
    const truoc = shaNguon();
    const env = { ...process.env, HOME: d }; delete env.DATABASE_URL; delete env.S06_GOC; delete env.S06_STATE_DIR;
    const cong = (...x) => spawnSync(process.execPath, [join(goc, "pipeline/gom-state-thu-so-s06.mjs"), "--cu", cu, "--moi", moi, "--dich", dich, ...x],
      { env, encoding: "utf8" });
    const r1 = cong();
    console.log(`chạy thử: exit ${r1.status} · đích ${existsSync(dich) ? "CÓ" : "không có"}`);
    bao(r1.status === 0 && !existsSync(join(d, "goc")), `GOM-THU-GHI: chạy thử đã tạo đích hay thư mục đích\n${r1.stdout}${r1.stderr}`);
    const r2 = cong("--ghi");
    const ghep = existsSync(dich) ? JSON.parse(readFileSync(dich, "utf8")).da_thu : {};
    const soMuc = Object.keys(ghep).length;
    console.log(`ghi: exit ${r2.status} · ${soMuc} mục · khoá 3 lấy ${ghep[3]?.status ?? "?"}`);
    bao(r2.status === 0 && soMuc === 4 && ghep[3]?.phone === "+84900000003", `GOM-GHI-SAI: exit ${r2.status}, ${soMuc} mục\n${r2.stdout}${r2.stderr}`);
    const shaDich = existsSync(dich) ? sha(readFileSync(dich)) : "";
    const r3 = cong("--ghi");
    const shaDich2 = existsSync(dich) ? sha(readFileSync(dich)) : "";
    console.log(`ghi lần hai: exit ${r3.status} · đích ${shaDich2 === shaDich ? "không đổi" : "ĐỔI"}`);
    bao(r3.status === 3 && shaDich2 === shaDich, `GOM-GHI-DE: exit ${r3.status}`);
    const sau = shaNguon();
    console.log(`sha256 hai nguồn trước = sau: ${truoc === sau ? "có" : "KHÔNG"}`);
    bao(truoc === sau, "GOM-NGUON-DOI");
    const sot = readdirSync(join(d, "goc")).filter((t) => t !== "state.json");
    bao(sot.length === 0, `GOM-SOT-TAM: ${sot.length} tệp`);
    if (!loi) console.log("GOM OK");
  } else if (arg[0] === "--raw") {
    const nha = homedir();
    const ZV = process.env.S06GC_ZV ?? join(nha, "dev/onehub-invest-zcode");
    const CHINH = process.env.S06GC_CHINH ?? join(nha, "dev/onehub-invest");
    if (!existsSync(join(ZV, "state/thu-so-s06/state.json"))) {
      console.log("RAW-KHONG-DO-DUOC: không thấy state cũ của worktree ZV — phép đo chỉ chạy trên máy thu"); process.exit(2);
    }
    const CHO = [
      { ten: "ZV state cũ", goc: join(ZV, "state/thu-so-s06"), chi: ["state.json"] },
      { ten: "ZV bản thu", goc: join(ZV, "state/seller-v5") },
      { ten: "chính bản thu", goc: join(CHINH, "state/seller-v5") },
    ];
    const liet = (goc, chi) => {
      const ra = new Map();
      const di = (p) => { for (const t of readdirSync(p)) { const q = join(p, t); const s = statSync(q);
        if (s.isDirectory()) di(q); else ra.set(relative(goc, q), sha(readFileSync(q))); } };
      if (chi) for (const t of chi) ra.set(t, sha(readFileSync(join(goc, t)))); else di(goc);
      return ra;
    };
    const chup = () => CHO.map((c) => liet(c.goc, c.chi));
    const truoc = chup();
    const goc = banChep();
    const env = { ...process.env, HOME: mkdtempSync(join(tmpdir(), "s06gc-home-")) }; tam.push(env.HOME);
    delete env.DATABASE_URL; delete env.S06_GOC; delete env.S06_STATE_DIR;
    const r = spawnSync(process.execPath, [join(goc, "pipeline/gom-state-thu-so-s06.mjs"),
      "--cu", join(ZV, "state/thu-so-s06/state.json"), "--moi", join(CHINH, "state/thu-so-s06/state.json")], { env, encoding: "utf8" });
    const dong = (r.stdout || "").split("\n").filter((l) => /mục|khoá|ghép|CHẠY THỬ|sha256/.test(l) && !l.includes("/"));
    console.log(`công cụ ghép chạy thử trên state thật: exit ${r.status}`); for (const l of dong) console.log(`  ${l}`);
    bao(r.status === 0, `RAW-GOM-DO: exit ${r.status}\n${(r.stderr || "").replace(/\/\S+/g, "<đường>")}`);
    const sau = chup();
    CHO.forEach((c, i) => {
      const a = truoc[i]; const b = sau[i];
      const mat = [...a.keys()].filter((k) => !b.has(k)).length;
      const doi = [...a.keys()].filter((k) => b.has(k) && b.get(k) !== a.get(k)).length;
      const gop = sha([...a.entries()].sort().map((e) => e.join(" ")).join("\n")).slice(0, 16);
      console.log(`${c.ten}: ${a.size} tệp trước · ${b.size} sau · mất ${mat} · đổi ${doi} · băm gộp trước ${gop}`);
      bao(mat === 0 && doi === 0 && a.size > 0, `RAW-DOI: ${c.ten} mất ${mat}, đổi ${doi}, trước ${a.size}`);
    });
    if (!loi) console.log("RAW OK");
  } else if (arg[0] === "--ap") {
    const ap = readFileSync(join(ROOT, "_acceptance/s06-thu-so-goc-co-dinh/ap.md"), "utf8");
    for (const m of ["## Lệnh áp", "## Số chạy thử", "## Sao lưu trước", "## Cách lùi", "## Lệnh kiểm sau"]) bao(ap.includes(m), `AP-THIEU: ${m}`);
    bao(ap.includes("Thứ tự: PR vào main → zt chép state → báo GS → GS kéo main."), "AP-THU-TU: thiếu dòng thứ tự bốn bước");
    bao(ap.includes("15.194") && ap.includes("15.288"), "AP-THIEU-SO-CHAY-THU");
    if (!loi) console.log("AP OK: đủ năm mục, đúng thứ tự bốn bước");
  } else {
    console.error("dùng: do.mjs --duong-ra | --gom | --raw | --ap"); process.exit(64);
  }
} finally {
  for (const d of tam) rmSync(d, { recursive: true, force: true });
}
process.exit(loi ? 1 : 0);
