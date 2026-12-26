// lich.mjs [ZC33-AC-n] — ZC33 S05 tạm dừng có công tắc: đo script lịch của S05 bằng chính tệp ấy, chạy trong một cây giả ở thư mục tạm.
// Bộ thu, bộ nạp, ba bước chế biến là bản giả ghi sổ lời gọi; job-step.sh là bản thật. Không DB, không mạng, không đụng snapshot hay state thật.
// Mỗi ca so bản mới với BẢN CŨ (script ở sha gốc của vòng) trên cùng một cây giả. Tham số vắng = chạy mọi AC.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const KHO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SHA_CU = "b94ffcba4f72aad33cabc724a44809a9ff96be19"; // điểm chung với main trước vòng
const TEP = "scripts/apify-facebook-daily.sh";
const MOI = readFileSync(path.join(KHO, TEP), "utf8");
const CU = execFileSync("git", ["-C", KHO, "show", `${SHA_CU}:${TEP}`], { encoding: "utf8" });
const MOC_CU = "2026-12-20T010101000";
const MOC_MOI = "2026-12-21T010101000";
const CHE_BIEN = ["transform-fb", "refresh-bait-gap", "xep-hang-gia"];

function pha(chu, tu, thanh) {
  assert.equal(chu.split(tu).length, 2, `bản phá: không thấy đúng một chỗ «${tu}»`);
  return chu.replace(tu, () => thanh);
}

/** Một lượt lịch trong cây giả. `ma`: mã bộ thu. `khoa`: khoá nạp chung đang do một tiến trình SỐNG khác giữ. `s03`: sau lượt S05, chạy
 *  tiếp script nạp S03 THẬT (lượt nhanh) trên cùng cây. */
function luot(script, { ma = 0, khoa = false, hong = null, s03 = false } = {}) {
  const d = mkdtempSync(path.join(os.tmpdir(), "zc33-"));
  const nguGia = path.join(d, "nha/.local/node-v24.21.0/bin");
  const so = path.join(d, "loi-goi.txt");
  const state = path.join(d, "pipeline/logs/apify-daily.state");
  let giuKhoa = null;
  try {
    for (const t of ["scripts/lib", "pipeline/logs", `collector/snapshots/hanoi/hanoi__zalo-agent__${MOC_MOI}`]) mkdirSync(path.join(d, t), { recursive: true });
    mkdirSync(nguGia, { recursive: true });
    // Script đặt thư mục này đầu PATH: sleep giả để vòng chờ khoá 5 phút chạy hết trong giây.
    writeFileSync(path.join(nguGia, "sleep"), "#!/bin/sh\nexit 0\n");
    chmodSync(path.join(nguGia, "sleep"), 0o755);
    writeFileSync(path.join(d, TEP), script);
    copyFileSync(path.join(KHO, "scripts/lib/job-step.sh"), path.join(d, "scripts/lib/job-step.sh"));
    writeFileSync(path.join(d, `collector/snapshots/hanoi/hanoi__zalo-agent__${MOC_MOI}/manifest.json`), "{}");
    writeFileSync(state, MOC_CU);
    const gia = (ten, m) => writeFileSync(path.join(d, `pipeline/${ten}.mjs`),
      `import { appendFileSync } from "node:fs";\nappendFileSync(${JSON.stringify(so)}, ${JSON.stringify(ten)} + " bien=" + (process.env.S05_MA_TAM_DUNG ?? "vang") + "\\n");\n` +
      (ten === "apify-facebook-collector" ? `const ma = ${m};\nprocess.exit(ma === "tam-dung" ? (process.env.S05_MA_TAM_DUNG === "1" ? 42 : 0) : ma);\n` : `process.exit(${m});\n`));
    gia("apify-facebook-collector", JSON.stringify(ma));
    for (const t of ["import-airbnb", ...CHE_BIEN]) gia(t, t === hong ? 1 : 0);
    mkdirSync(path.join(d, "pipeline/scripts"));
    for (const t of ["transform-zalo", "transform-media", "scripts/phuong-tu-du-an"]) gia(t, 0);
    copyFileSync(path.join(KHO, "scripts/zalo-import-daily.sh"), path.join(d, "scripts/zalo-import-daily.sh"));
    if (khoa) {
      giuKhoa = spawn(process.execPath, ["-e", "setInterval(()=>{},1000)"], { stdio: "ignore" });
      mkdirSync(`${state}.lock`);
      writeFileSync(`${state}.lock/pid`, `${giuKhoa.pid}\n`);
      writeFileSync(`${state}.lock/luc`, `${Math.floor(Date.now() / 1000)}\n`);
    }
    const t0 = Date.now();
    const kq = spawnSync("bash", [path.join(d, TEP)], { encoding: "utf8", timeout: 60_000, env: { PATH: process.env.PATH, HOME: path.join(d, "nha") } });
    const pidKhoa = existsSync(`${state}.lock/pid`) ? Number(readFileSync(`${state}.lock/pid`, "utf8")) : null;
    const sauS05 = existsSync(so) ? readFileSync(so, "utf8") : "";
    const mocSauS05 = readFileSync(state, "utf8").trim();
    let luotS03 = null;
    if (s03) {
      const k = spawnSync("bash", [path.join(d, "scripts/zalo-import-daily.sh"), "--luot-nhanh"], { encoding: "utf8", timeout: 60_000, env: { PATH: process.env.PATH, HOME: path.join(d, "nha") } });
      luotS03 = { ma: k.status, goi: readFileSync(so, "utf8").slice(sauS05.length).trim().split("\n").map((l) => l.split(" ")[0]), state: readFileSync(state, "utf8").trim(), ra: k.stdout + k.stderr };
    }
    return {
      luotS03,
      ma: kq.status, ra: kq.stdout + kq.stderr, giay: (Date.now() - t0) / 1000,
      goi: sauS05.trim() === "" ? [] : sauS05.trim().split("\n"),
      state: mocSauS05,
      khoa: pidKhoa === null ? "khong" : pidKhoa === giuKhoa?.pid ? "cua-job-khac" : "la",
    };
  } finally {
    giuKhoa?.kill("SIGKILL");
    rmSync(d, { recursive: true, force: true });
  }
}
const ten = (kq) => kq.goi.map((g) => g.split(" ")[0]);
const buoc = (kq) => kq.ra.split("\n").filter((l) => l.startsWith("JOB STEP ")).map((l) => l.match(/bước (\S+) mã (\d+)/).slice(1, 3).join("="));
/** Phần của một lượt phải y như bản cũ: mã thoát, thứ tự lời gọi, state, khoá, dòng bước, dòng hỏng. */
const hinh = (kq) => ({ ma: kq.ma, goi: ten(kq), state: kq.state, khoa: kq.khoa, buoc: buoc(kq), hong: kq.ra.split("\n").filter((l) => l.startsWith("JOB FAIL ")).map((l) => l.replace(/ luc \S+$/, "").replace(/giây \d+/, "giây _")) });

function kiemTamDung(script) {
  for (const khoa of [true, false]) {
    const kq = luot(script, { ma: "tam-dung", khoa });
    if (kq.ma !== 0) throw new Error(`ZC33-AC-1 lượt tạm dừng thoát ${kq.ma} (khoá bận: ${khoa})`);
    if (ten(kq).length !== 1) throw new Error(`ZC33-AC-1 lượt tạm dừng vẫn chạy bước sau: ${ten(kq).join(", ")}`);
    if (/JOB FAIL/.test(kq.ra)) throw new Error("ZC33-AC-1 lượt tạm dừng in JOB FAIL");
    assert.deepEqual(buoc(kq), ["apify-facebook-collector=0"]);
    assert.equal(kq.state, MOC_CU);
    assert.equal(kq.khoa, khoa ? "cua-job-khac" : "khong");
    assert.equal(kq.ra.split("\n").filter((l) => l.startsWith("S05 tạm dừng theo vòng đời")).length, 1);
  }
}
function kiemNhuCu(script, tuy, ac) {
  const cu = hinh(luot(CU, tuy));
  const moi = hinh(luot(script, tuy));
  if (JSON.stringify(moi) !== JSON.stringify(cu)) throw new Error(`${ac} lượt lịch khác bản cũ: ${JSON.stringify({ tuy, cu, moi })}`);
  return moi;
}
const do_ = (f, mau) => assert.throws(f, mau);
const KHOI_THOAT = 'if [ "$TAM_DUNG" = "1" ]; then';

const CA = {
  "ZC33-AC-1": () => {
    kiemTamDung(MOI);
    // Bản S03 mà lượt S05 không nạp hộ nữa: script nạp S03 thật lấy đúng bản ấy ở lượt kế, rồi chế biến thành tin.
    const { luotS03 } = luot(MOI, { ma: "tam-dung", s03: true });
    assert.deepEqual([luotS03.ma, luotS03.state], [0, MOC_MOI], luotS03.ra);
    assert.deepEqual(luotS03.goi.slice(0, 2), ["import-airbnb", "transform-zalo"]);
    // Bản cũ nạp hộ bản S03 nhưng không có bước chế biến tin S03: tin vẫn phải đợi lượt nạp S03, nên bỏ nạp hộ không làm tin nào muộn đi.
    const cuNapHo = luot(CU, { ma: "tam-dung", s03: true });
    assert.ok(ten(cuNapHo).includes("import-airbnb") && !ten(cuNapHo).includes("transform-zalo"));
    assert.deepEqual(cuNapHo.luotS03.goi[0], "transform-zalo");
    // Đối chứng: bản cũ, cùng cây giả. Khoá bận thì chờ hết hạn rồi thoát 1; khoá trống thì nạp hộ và chạy đủ ba bước.
    const cu = luot(CU, { ma: "tam-dung", khoa: true });
    assert.deepEqual([cu.ma, /bận >5′/.test(cu.ra), ten(cu)], [1, true, ["apify-facebook-collector"]]);
    assert.deepEqual(ten(luot(CU, { ma: "tam-dung" })), ["apify-facebook-collector", "import-airbnb", ...CHE_BIEN]);
    do_(() => kiemTamDung(CU), /ZC33-AC-1 lượt tạm dừng thoát 1 \(khoá bận: true\)/);
    do_(() => kiemTamDung(pha(MOI, KHOI_THOAT, "if false; then")), /ZC33-AC-1 lượt tạm dừng thoát 1 \(khoá bận: true\)/);
    do_(() => kiemTamDung(pha(MOI, "S05_MA_TAM_DUNG=1 node", "node")), /ZC33-AC-1 lượt tạm dừng thoát 1 \(khoá bận: true\)/);
    do_(() => kiemTamDung(pha(MOI, "TAM_DUNG=1; return 0;", "TAM_DUNG=1; return 42;")), /ZC33-AC-1 lượt tạm dừng in JOB FAIL/);
  },
  "ZC33-AC-2": () => {
    const du = ["apify-facebook-collector", "import-airbnb", ...CHE_BIEN];
    const xanh = kiemNhuCu(MOI, { ma: 0 }, "ZC33-AC-2");
    assert.deepEqual([xanh.ma, xanh.goi, xanh.state, xanh.khoa, xanh.hong], [0, du, MOC_MOI, "khong", []]);
    assert.equal(kiemNhuCu(MOI, { ma: 0, khoa: true }, "ZC33-AC-2").ma, 1);
    const hong = kiemNhuCu(MOI, { ma: 0, hong: "transform-fb" }, "ZC33-AC-2");
    assert.deepEqual([hong.ma !== 0, hong.goi, hong.hong.length], [true, du, 1]);
    const kq = luot(MOI, { ma: 0 });
    assert.deepEqual(kq.goi.map((g) => g.split("bien=")[1]), ["1", "vang", "vang", "vang", "vang"], "biến chỉ tới bộ thu, không rơi sang bước sau");
    do_(() => kiemNhuCu(pha(MOI, KHOI_THOAT, "if true; then"), { ma: 0 }, "ZC33-AC-2"), /ZC33-AC-2 lượt lịch khác bản cũ/);
  },
  "ZC33-AC-3": () => {
    for (const ma of [1, 2, 41, 137]) {
      const kq = kiemNhuCu(MOI, { ma }, "ZC33-AC-3");
      assert.deepEqual([kq.ma, kq.goi.length, kq.hong.length, kq.state], [ma, 5, 1, MOC_MOI]);
    }
    do_(() => kiemNhuCu(pha(MOI, '[ "$rc" = "42" ]', '[ "$rc" != "0" ]'), { ma: 1 }, "ZC33-AC-3"), /ZC33-AC-3 lượt lịch khác bản cũ/);
  },
};

const chon = process.argv[2];
if (chon !== undefined && !(chon in CA)) {
  console.error(`cách dùng: lich.mjs [${Object.keys(CA).join("|")}]`);
  process.exit(2);
}
for (const [ac, ca] of Object.entries(CA)) {
  if (chon !== undefined && ac !== chon) continue;
  ca();
  console.log(`${ac} đạt`);
}
