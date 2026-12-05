#!/usr/bin/env node
// s06-duoi-test-chap-chon — phép đo của tệp test thu đuôi S06 (pipeline/scripts/collect-s06-duoi.test.mjs).
// Không DB (xoá DATABASE_URL khỏi môi trường con), không mạng, không ghi vào cây kho: mọi bản chép là
// `git archive HEAD pipeline` dưới os.tmpdir(), node_modules của pipeline nối bằng symlink.
//
//   --lap <N>  (E1) chạy tệp test ở HEAD N lần; mỗi lần đòi «pass 56 · fail 0 · skipped 5». Phép đo hồi quy tổng ca,
//              KHÔNG đo độ chập chờn (bản cũ chỉ đỏ 0,15% mỗi lượt). Tự kiểm: bộ đếm phải coi bản cũ dưới ép 0,5 là đỏ.
//   --ca       (E2) ba ca có tên phải ✔ ở HEAD: ca tái tạo CI (tiêm ngauNhien 0,5 trong tệp), ca lỗi mạng, ca 429/403.
//              Chiều đỏ trên cùng bản chép: thay hàm nhận diện lần lùi về bản lọc THEO GIÁ TRỊ → đúng một ca ✖ là ca tái
//              tạo, với thông điệp «trong đó bốn lần ngủ đúng bằng 3000 ms, nhưng chỉ hai lần là lùi».
//   --ep-cu    (E3) bản test CŨ (blob 4cf355a0d) dưới ép Math.random = 0,5 (mọi lần nghỉ trước lời gọi đúng 3000 ms):
//              đúng hai ca ✖ — ca lỗi mạng với dãy lùi [3000,1500,3000,3000,3000] và ca 429/403 với [3000] — cùng cơ chế
//              lỗi CI (lần nghỉ trước lời bằng 3000 ms bị đếm là lần lùi). Đối chứng: bản HEAD dưới cùng phép ép xanh.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEP = "pipeline/scripts/collect-s06-duoi.test.mjs";
const BLOB_CU = "4cf355a0d18df91bf9a33463918bcabfba0e287c";
const CA_TAI_TAO = "nghỉ trước lời gọi rơi đúng 3 000 ms (trong khoảng 2–4 s nên có thể xảy ra) → vẫn chỉ có hai lần lùi [1500, 3000]";
const CA_MANG = "lỗi mạng → thử lại tới đủ 3 lần rồi ném lỗi thường (không phải bị chặn)";
const CA_CHAN = "429 và 403 → ném dungLuot ngay sau đúng 1 lời, không thử lại";
const TD_TAI_TAO = "trong đó bốn lần ngủ đúng bằng 3000 ms, nhưng chỉ hai lần là lùi";
const LUI_VI_TRI = "const luiThuLai = (g) => g.nghi.filter((x) => x.sauGoi).map((x) => x.ms);";
const LUI_GIA_TRI = "const luiThuLai = (g) => g.nghi.map((x) => x.ms).filter((ms) => ms === 1500 || ms === 3000);";
const MONG = { pass: 56, fail: 0, skipped: 5 };

const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { maxBuffer: 1 << 28 });
const tam = [];
function banChep() {
  const d = mkdtempSync(join(tmpdir(), "s06dtc-")); tam.push(d);
  execFileSync("tar", ["x", "-C", d], { input: git("archive", "HEAD", "pipeline"), maxBuffer: 1 << 28 });
  const nm = join(ROOT, "pipeline/node_modules");
  if (!existsSync(nm)) throw new Error(`thiếu ${nm} — cài phụ thuộc pipeline trước`);
  symlinkSync(nm, join(d, "pipeline/node_modules"));
  return d;
}
function chay(goc, { ep = false } = {}) {
  const env = { ...process.env }; delete env.DATABASE_URL;
  const args = ["--test", "--test-reporter=spec"];
  if (ep) args.unshift("--import", "data:text/javascript,Math.random=()=>0.5");
  const r = spawnSync(process.execPath, [...args, "scripts/collect-s06-duoi.test.mjs"],
    { cwd: join(goc, "pipeline"), env, encoding: "utf8", maxBuffer: 1 << 26 });
  const out = (r.stdout || "") + (r.stderr || "");
  const so = (k) => Number((out.match(new RegExp(`ℹ ${k} (\\d+)`)) || [])[1] ?? NaN);
  // Tên ca ✔/✖ ở phần chạy (trước khối «failing tests»), bỏ đuôi thời gian «(0.1ms)».
  const than = out.split("✖ failing tests:")[0];
  const ten = (dau) => [...new Set([...than.matchAll(new RegExp(`^\\s*${dau} (.+?) \\([0-9.]+ms\\)$`, "gm"))].map((m) => m[1]))];
  return { code: r.status, out, pass: so("pass"), fail: so("fail"), skipped: so("skipped"), ok: ten("✔"), hong: ten("✖") };
}
const dung = (k) => k.code === 0 && k.pass === MONG.pass && k.fail === MONG.fail && k.skipped === MONG.skipped;
const tom = (k) => `exit ${k.code} · pass ${k.pass} · fail ${k.fail} · skipped ${k.skipped}`;
const cungTap = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
/** Dãy «actual» của khối lỗi ngay sau dòng ✖ <ca> trong phần failing tests. */
function actualCua(out, ca) {
  const khoi = out.split("✖ failing tests:")[1] || "";
  const i = khoi.indexOf(`✖ ${ca}`); if (i < 0) return null;
  const m = khoi.slice(i).match(/actual: (\[[^\]]*\])/); return m ? m[1].replace(/\s+/g, "") : null;
}

const arg = process.argv.slice(2);
let loi = 0;
const bao = (dk, dongDo) => { if (!dk) { loi++; console.log(dongDo); } };
try {
  if (arg[0] === "--lap") {
    const n = Number(arg[1]);
    if (!Number.isInteger(n) || n < 1) { console.error("--lap cần số nguyên dương"); process.exit(2); }
    const tk = banChep();
    writeFileSync(join(tk, TEP), git("cat-file", "blob", BLOB_CU));
    const k = chay(tk, { ep: true });
    if (dung(k)) { console.log(`TU-KIEM-HONG: bản cũ ép 0,5 vẫn được đếm là xanh (${tom(k)})`); process.exit(1); }
    console.log(`tự kiểm: bản cũ ép 0,5 → bộ đếm nhận đỏ (${tom(k)})`);
    const goc = banChep(); let xanh = 0;
    for (let i = 1; i <= n; i++) {
      const r = chay(goc);
      if (dung(r)) xanh++; else console.log(`LAP-DO lần ${i}: ${tom(r)}\n${r.out.slice(-3000)}`);
    }
    console.log(`lặp ${n} lần: ${xanh}/${n} xanh (mỗi lần đòi pass ${MONG.pass} · fail 0 · skipped ${MONG.skipped})`);
    process.exit(xanh === n ? 0 : 1);
  } else if (arg[0] === "--ca") {
    const goc = banChep();
    const moi = chay(goc);
    console.log(`HEAD: ${tom(moi)}`);
    bao(dung(moi), `CA-HEAD-DO\n${moi.out.slice(-3000)}`);
    for (const ca of [CA_TAI_TAO, CA_MANG, CA_CHAN]) {
      const co = moi.ok.includes(ca); console.log(`✔ ${co ? "có" : "KHÔNG"}: ${ca}`); bao(co, `CA-THIEU: «${ca}» không ✔ ở HEAD`);
    }
    // Chiều đỏ trên cùng bản chép: đổi hàm nhận diện lần lùi về lọc theo giá trị.
    const p = join(goc, TEP); const s = readFileSync(p, "utf8");
    if (!s.includes(LUI_VI_TRI)) { console.log("CAY-KHONG-TRUNG: không thấy dòng luiThuLai theo vị trí để thay — tệp test đã đổi"); process.exit(1); }
    writeFileSync(p, s.replace(LUI_VI_TRI, LUI_GIA_TRI));
    const pha = chay(goc);
    const dungMotCa = cungTap(pha.hong, [CA_TAI_TAO]) && pha.out.includes(TD_TAI_TAO);
    console.log(`cấy lọc theo giá trị: ${tom(pha)} · ✖ = [${pha.hong.join(" | ")}] · đúng một ca tái tạo, đúng thông điệp: ${dungMotCa ? "có" : "KHÔNG"}`);
    bao(dungMotCa, `CAY-KHONG-DO: cấy lọc theo giá trị không làm đúng ca tái tạo đỏ\n${pha.out.slice(-3000)}`);
    console.log(loi === 0 ? "CA OK" : `CA DO (${loi})`);
  } else if (arg[0] === "--ep-cu") {
    const goc = banChep();
    const moi = chay(goc, { ep: true });
    console.log(`HEAD, ép Math.random=0,5: ${tom(moi)}`);
    bao(dung(moi), `EP-HEAD-DO\n${moi.out.slice(-3000)}`);
    writeFileSync(join(goc, TEP), git("cat-file", "blob", BLOB_CU));
    const cu = chay(goc, { ep: true });
    const aMang = actualCua(cu.out, CA_MANG), aChan = actualCua(cu.out, CA_CHAN);
    console.log(`bản cũ ${BLOB_CU.slice(0, 9)}, ép Math.random=0,5: ${tom(cu)} · ✖ = [${cu.hong.join(" | ")}]`);
    console.log(`dãy lùi đếm được: lỗi mạng ${aMang} · 429/403 ${aChan}`);
    bao(cu.code !== 0 && cungTap(cu.hong, [CA_MANG, CA_CHAN]), `EP-CU-SAI-CA: bản cũ không đỏ đúng hai ca lỗi mạng và 429/403`);
    bao(aMang === "[3000,1500,3000,3000,3000]" && aChan === "[3000]", `EP-CU-SAI-DAY: dãy lùi không phải dạng «nghỉ trước lời 3000 ms bị đếm là lùi»`);
    console.log(loi === 0 ? "EP OK" : `EP DO (${loi})`);
  } else { console.error("dùng: do.mjs --lap <N> | --ca | --ep-cu"); process.exit(2); }
  process.exit(loi === 0 ? 0 : 1);
} finally {
  for (const d of tam) rmSync(d, { recursive: true, force: true });
}
