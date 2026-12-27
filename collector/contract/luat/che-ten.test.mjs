// che-ten.test.mjs — E11 BT4 lần 1 (claudedp-2512-8): cheTen miễn che CHỈ khi tên
// là khoá của HOP_DONG.nguon hay HOP_DONG.khongThu; tên lạ dạng sNN-<việc> thay TRỌN tên.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cheTen } from "../kiem.mjs";
import { HOP_DONG, KHOA_SNN } from "../hop-dong.mjs";

const bang = new Map([
  ["bo-thu-gia-thu-nhat", "S01"], // tên máy-kiểm thứ nhất của S01 (khoá bảng)
  ["bo-thu-gia-thu-hai", "S01"],
  ["ten-tu-dau-cua-thu-nhat", "S01"], // kiểm từ-đầu ≥3 chữ
]);

test("khoá bảng dạng sNN-… vẫn GIỮ NGUYÊN (miễn che)", () => {
  const cacTen = new Map([...bang, ...Object.keys(HOP_DONG.nguon).map((k) => [k, null]), ["s99-khong-trong-bang", null]]);
  const chu = "wrapper đọc state s09-danh-ba rồi gọi nguồn s99-khong-trong-bang";
  const kq = cheTen(chu, cacTen);
  assert.ok(kq.includes("s09-danh-ba"), `khoá bảng không bị che:\n${kq}`);
  assert.ok(!kq.includes("s99-khong-trong-bang"), "tên lạ sNN phải bị thay trọn tên");
});

test("tên lạ sNN-… KHÔNG trong bảng → thay trọn tên bằng «nguồn ẩn»", () => {
  const cacTen = new Map([["s42-gia-het", null]]);
  const kq = cheTen("đọc bản của s42-gia-het trong kho", cacTen);
  assert.ok(!kq.includes("s42-gia-het"), `tên lạ phải bị thay:\n${kq}`);
  assert.ok(kq.includes("nguồn ẩn"), `phải thay bằng «nguồn ẩn»:\n${kq}`);
});

test("tên lạ sNN-… trong sổ có mã → thay trọn tên bằng mã S0x", () => {
  const cacTen = new Map([["s42-gia-het", "S42"]]);
  const kq = cheTen("đọc bản của s42-gia-het trong kho", cacTen);
  assert.ok(!kq.includes("s42-gia-het"), "tên lạ phải bị thay");
  assert.ok(kq.includes("S42"), `phải thay bằng mã sổ:\n${kq}`);
});

test("tên thật có mã S0x vẫn che như cũ; từ-đầu ba chữ chỉ khớp khi đứng riêng", () => {
  const cacTen = new Map([
    ["ten-chua-tu-dau-dai", "S05"],
    ["tu-dau", "S05"],
  ]);
  const kq = cheTen("bản của ten-chua-tu-dau-dai và tu-dau ở đây", cacTen);
  assert.ok(!kq.includes("ten-chua-tu-dau-dai"), "tên dài phải bị che");
  assert.ok(kq.includes("S05"), `phải thay bằng mã:\n${kq}`);
  void KHOA_SNN;
});

test("mọi khoá hợp lệ hiện nguyên, kể cả khi có tên lạ cùng mã nguồn", () => {
  const khoa = [...Object.keys(HOP_DONG.nguon), ...Object.keys(HOP_DONG.khongThu)];
  for (const k of ["s16-thuoc-tinh", "s09-danh-ba", "s07-danh-muc"]) assert.ok(khoa.includes(k), k);
  const la = [...new Set(khoa.map((k) => `${k.slice(0, 3).toLowerCase()}-xyz`))];
  const cacTen = new Map([...khoa, ...la].map((k) => [k, null]));
  const cau = khoa.map((k) => `nguồn ${k} · mã ${k.slice(0, 3).toUpperCase()}`).join(" | ");
  assert.equal(cheTen(cau, cacTen), cau);
  assert.equal(cheTen(la.join(" "), cacTen), la.map(() => "nguồn ẩn").join(" "));
});

// Đầu ra của hai lệnh thật trên một bản thu mang tên lạ, tệp mô tả hỏng. Không nối sổ nguồn.
// Kiểu «không có quyền đọc» là kiểu đi tới chỗ in tên: lỗi của hệ thống mang cả đường dẫn. Kiểu «không phải JSON» không mang.
const LA = "s16-xyz";
const HONG = { "không phải JSON": (t) => writeFileSync(t, "{ hong"), "không có quyền đọc": (t) => { writeFileSync(t, "{}"); chmodSync(t, 0); } };
function dauRa(contract, lam) {
  const nha = mkdtempSync(join(tmpdir(), "che-ten-")), dich = join(nha, "vn", `vn__${LA}__2001-01-01T000000001`);
  mkdirSync(dich, { recursive: true });
  lam(join(dich, "manifest.json"));
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  void NODE_TEST_CONTEXT;
  const chay = (doi) => { const r = spawnSync(process.execPath, doi, { cwd: nha, encoding: "utf8", env: { ...env, DATABASE_URL: "postgres://127.0.0.1:1/khong", ZK_SNAPSHOT_ROOT: nha } }); return r.stdout + r.stderr; };
  const ra = { lenh: chay([join(contract, "kiem.mjs"), dich]), kho: chay(["--test", join(contract, "contract-kho.test.mjs")]) };
  rmSync(nha, { recursive: true, force: true });
  return ra;
}
/** Ba tệp của lệnh ở lúc trước vòng, trong một thư mục tạm. */
function contractCu() {
  const cu = mkdtempSync(join(tmpdir(), "che-ten-cu-")), d = join(cu, "collector/contract");
  mkdirSync(d, { recursive: true });
  for (const f of ["kiem.mjs", "hop-dong.mjs", "contract-kho.test.mjs"]) writeFileSync(join(d, f), execFileSync("git", ["show", `a37af9331:collector/contract/${f}`], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" }));
  return { cu, d };
}
for (const [kieu, lam] of Object.entries(HONG)) test(`tệp mô tả ${kieu}: lệnh kiểm và lệnh kiểm kho không in tên lạ`, () => {
  const moi = dauRa(fileURLToPath(new URL("..", import.meta.url)), lam);
  assert.match(moi.lenh, /KẾT QUẢ: HỎNG/);
  assert.match(moi.kho, /^ℹ fail [1-9]/m);
  assert.ok(!moi.lenh.includes(LA) && !moi.kho.includes(LA), `còn in tên lạ:\n${moi.lenh}\n${moi.kho}`);
});

test("chiều đỏ: lệnh kiểm kho ở a37af9331 in tên lạ khi tệp mô tả không có quyền đọc; lệnh mới che đúng chỗ ấy", () => {
  const { cu, d } = contractCu(), lam = HONG["không có quyền đọc"];
  const truoc = dauRa(d, lam).kho, nay = dauRa(fileURLToPath(new URL("..", import.meta.url)), lam).kho;
  rmSync(cu, { recursive: true, force: true });
  assert.match(truoc, new RegExp(`EACCES.*vn__${LA}__`), "đối chứng mất nghĩa: bản cũ không in tên");
  assert.match(nay, /EACCES.*vn__nguồn ẩn__/, "lệnh mới không đi tới chỗ in");
});

test("chiều đỏ: hàm che ở a37af9331 để lọt tên lạ", async () => {
  const { cu, d } = contractCu();
  const { cheTen: cheCu } = await import(pathToFileURL(join(d, "kiem.mjs")));
  const cau = `đọc ${LA} ở đây`, ten = new Map([[LA, null]]);
  assert.equal(cheCu(cau, ten), cau);
  assert.equal(cheTen(cau, ten), "đọc nguồn ẩn ở đây");
  rmSync(cu, { recursive: true, force: true });
});

test("tên lạ cùng tiền tố với khoá hợp lệ: khoá giữ nguyên, tên lạ bị che ở mọi vị trí", () => {
  for (const la of ["s16-xyz", "s16-thuoc", "s16-thuoc-tinh-cu", "s16-thuoc-tinh2"]) {
    const ten = new Map([[la, "S16"], ["s16-thuoc-tinh", null]]);
    const viTri = (t) => `${t} đầu câu, giữa ${t}, «${t}», vn__${t}__2001, /kho/${t}/x, ${t.toUpperCase()}, cuối ${t}`;
    assert.equal(cheTen(viTri(la), ten), viTri("S16"), la);
    assert.equal(cheTen(`${viTri("s16-thuoc-tinh")} rồi ${la}`, ten), `${viTri("s16-thuoc-tinh")} rồi S16`, la);
  }
});

test("tên thật của nguồn bị che ở mọi vị trí, cả khi đứng sát khoá hợp lệ", () => {
  const that = "bothuthat-listing", ten = new Map([[that, "S01"], ["s16-xyz", null]]);
  const viTri = (t, d) => `${t} đầu, giữa ${t}, vn__${t}__2001, /kho/${t}/s16-thuoc-tinh, s09-danh-ba/${t}, từ đầu ${d}, https://${d}.example, cuối ${t}`;
  assert.equal(cheTen(viTri(that, "bothuthat"), ten), viTri("S01", "S01"));
});
