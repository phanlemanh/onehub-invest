// BT22 thước vòng phút — ca thuần (không DB): E6 (phán, mã thoát, nửa đêm, JSON, bốn ca CLI lỗi) và lõi (kẹp mốc, phân vị).
//   node --test --test-name-pattern='^E6 ' scripts/thuoc-vong-phut/thuoc-vong-phut.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { ngayVN } from "../thuoc-dang-den-invest.mjs";
import {
  CHANG,
  DICH,
  NHOM,
  PHAN,
  dauTienTu,
  docCau,
  cauMocTin,
  dungBang,
  gioChay,
  inBang,
  maThoat,
  mocTin,
  phan,
  phanVi,
  raNgoai,
  tongNgay,
  viTuNhan461,
} from "./thuoc-vong-phut.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "../..");
const SCRIPT = path.join(DIR, "thuoc-vong-phut.mjs");
const LOG_TT1 = path.join(ROOT, "scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt");

// ---------- E6: phán ----------

// Một ô p50/p90 theo trạng thái: đạt (= đích, biên là xanh), vượt (đích + 0,1′), chưa tới.
const P = {
  dat: (dich) => ({ so: dich }),
  vuot: (dich) => ({ so: dich + 0.1 }),
  chua: () => ({ chuaToi: 999 }),
};
const NGAY = { tron: "tron", homNay: "homNay", rong: "rong" };

/** Đáp án viết trước cho 27 ca: hôm nay luôn dở ngày; ngày rỗng → không có số; còn lại đỏ khi một vế vượt hoặc chưa tới. */
function dapAn(s50, s90, ng) {
  if (ng === NGAY.homNay) return PHAN.doNgay;
  if (ng === NGAY.rong) return PHAN.khongSo;
  return s50 === "dat" && s90 === "dat" ? PHAN.xanh : PHAN.do;
}

test("E6 ma trận phán 27 ca {p50 đạt/vượt/chưa tới} × {p90 đạt/vượt/chưa tới} × {trọn, hôm nay, rỗng}", () => {
  let dem = 0;
  for (const s50 of ["dat", "vuot", "chua"]) {
    for (const s90 of ["dat", "vuot", "chua"]) {
      for (const ng of Object.values(NGAY)) {
        const d = { n: ng === NGAY.rong ? 0 : 5, _p: { p50: P[s50](DICH.p50), p90: P[s90](DICH.p90) } };
        const nhan = phan(d, ng === NGAY.homNay);
        assert.equal(nhan, dapAn(s50, s90, ng), `ca p50=${s50} p90=${s90} ngày=${ng}`);
        const ma = maThoat([{ phan: nhan }]);
        assert.equal(ma, nhan === PHAN.do || nhan === PHAN.khongSo ? 1 : 0, `mã thoát ca p50=${s50} p90=${s90} ngày=${ng}`);
        dem++;
      }
    }
  }
  assert.equal(dem, 27);
});

test("E6 biên bằng đích là xanh; nhích 0,1′ là đỏ", () => {
  assert.equal(phan({ n: 1, _p: { p50: { so: 10 }, p90: { so: 30 } } }, false), PHAN.xanh);
  assert.equal(phan({ n: 1, _p: { p50: { so: 10.1 }, p90: { so: 30 } } }, false), PHAN.do);
  assert.equal(phan({ n: 1, _p: { p50: { so: 10 }, p90: { so: 30.1 } } }, false), PHAN.do);
});

/** Kiểm «dở ngày không tính»: ô hôm nay vượt đích không được kéo mã thoát lên 1. */
function kiemDoNgay(fnMaThoat) {
  const dongs = [{ phan: PHAN.xanh }, { phan: PHAN.doNgay }];
  if (fnMaThoat(dongs) !== 0) throw new assert.AssertionError({ message: "dở ngày không tính: ô hôm nay làm mã thoát ra 1" });
}

test("E6 dở ngày không tính vào mã thoát (hai chiều)", () => {
  kiemDoNgay(maThoat);
  // chiều đỏ: bản lỗi tính cả dở ngày
  const maThoatLoi = (dongs) => (dongs.some((d) => d.phan !== PHAN.xanh) ? 1 : 0);
  assert.throws(() => kiemDoNgay(maThoatLoi), /dở ngày không tính/);
});

test("E6 giờ chạy 23:59 và 00:01 giờ VN nhận đúng hôm nay", () => {
  assert.equal(ngayVN(gioChay({ THUOC_VONG_PHUT_LUC: "2026-12-15T16:59:00Z" })), "2026-12-15");
  assert.equal(ngayVN(gioChay({ THUOC_VONG_PHUT_LUC: "2026-12-15T17:01:00Z" })), "2026-12-16");
  assert.throws(() => gioChay({ THUOC_VONG_PHUT_LUC: "không phải giờ" }), /THUOC_VONG_PHUT_LUC/);
});

// Ba tin dựng tay cho ca JSON: một xong nhanh, một chưa đọc (đỏ vì p90 chưa tới), một ngày rỗng.
const T0 = Date.parse("2026-12-10T02:00:00Z");
const LUOT = [{ bat_dau: new Date(T0 + 20 * 60_000), xong: new Date(T0 + 22 * 60_000) }];
const dongTho = (ngay, phutThanhTin, phutDoc) => ({
  ngay,
  len_api: true,
  m0: new Date(T0),
  m1: new Date(T0 + 60_000),
  m2: new Date(T0 + phutThanhTin * 60_000),
  m3l: phutDoc == null ? null : new Date(T0 + phutDoc * 60_000),
  m3a: phutDoc == null ? null : new Date(T0 + (phutDoc + 1) * 60_000),
});

test("E6 --json đọc được, đủ trường, cùng mã thoát với bảng (cả ca đỏ)", () => {
  const ngays = ["2026-12-09", "2026-12-10", "2026-12-11"];
  const rows = [dongTho("2026-12-10", 3, 5), dongTho("2026-12-10", 4, null)];
  const dongs = dungBang(rows, { ngays, luot: LUOT, gioTransform: [], luc: T0 + 600 * 60_000, homNay: "2026-12-11" });
  const json = JSON.parse(JSON.stringify(raNgoai(dongs)));
  assert.equal(json.length, 3);
  for (const d of json) {
    for (const k of ["nguon", "ngay", "n", "chang", "dau_cuoi", "nhom", "kiem_tong", "khong_len_api", "phan"]) assert.ok(k in d, `thiếu trường ${k}`);
    assert.deepEqual(d.chang.map((c) => c.ten), [...CHANG]);
    assert.equal(d.nguon, "S03");
    assert.ok(!("_p" in d));
  }
  assert.deepEqual(json.map((d) => d.phan), [PHAN.khongSo, PHAN.do, PHAN.doNgay]);
  assert.equal(maThoat(json), maThoat(dongs));
  assert.equal(maThoat(json), 1);
  assert.match(json[1].dau_cuoi.p90, /^> \d+′ \(chưa tới\)$/);
  assert.match(inBang(dongs), /S03 {2}2026-12-10 {2}n=2 {2}đỏ/);
});

// ---------- E6: bốn ca CLI lỗi ----------

const TAM = mkdtempSync(path.join(tmpdir(), "bt22-e6-"));
const LOG_FAIL = path.join(TAM, "chi-fail.log");
writeFileSync(LOG_FAIL, "SYNC FAIL [stage] 2026-11-28T05:56:21.081Z: mgmt 502\nsync xong: 240502 dòng, 17 bảng; leak gate PASS\n");

function chay(args, env) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env },
    timeout: 60_000,
  });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}

/** Kiểm «không đo được»: thoát 2, đúng một dòng stderr, stdout rỗng. */
function kiemKhongDoDuoc(r, ca) {
  if (r.ma !== 2 || r.out !== "" || r.err.trim().split("\n").length !== 1) {
    throw new assert.AssertionError({ message: `không đo được (${ca}): thoát ${r.ma}, stdout ${r.out.length} ký tự, stderr «${r.err.trim()}»` });
  }
}

const CA_LOI = {
  "DB cổng chết": [[], { DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest_suite_bt22", CLOUD_SYNC_LOG: LOG_TT1 }],
  "nhật ký sync vắng": [[], { DATABASE_URL: "postgres://x:x@127.0.0.1:1/x", CLOUD_SYNC_LOG: path.join(TAM, "khong-co.log") }],
  "nhật ký chỉ SYNC FAIL": [[], { DATABASE_URL: "postgres://x:x@127.0.0.1:1/x", CLOUD_SYNC_LOG: LOG_FAIL }],
  "cờ lạ": [["--khong-co"], { CLOUD_SYNC_LOG: LOG_TT1 }],
};

for (const [ca, [args, env]] of Object.entries(CA_LOI)) {
  test(`E6 CLI lỗi «${ca}» → thoát 2, một dòng lý do, stdout rỗng`, () => {
    const r = chay(args, env);
    kiemKhongDoDuoc(r, ca);
    assert.match(r.err, /^thuoc-vong-phut: /);
  });
}

test("E6 chiều đỏ: log rỗng mà thoát 0 → «không đo được»", () => {
  assert.throws(() => kiemKhongDoDuoc({ ma: 0, out: "", err: "" }, "log rỗng"), /không đo được/);
});

// ---------- lõi: kẹp mốc, chọn lượt, phân vị ----------

test("lõi: mốc kẹp tăng dần, đếm kẹp, nhóm theo mốc đầu tiên vắng", () => {
  const luot = [{ bat_dau: new Date(T0 + 30 * 60_000), xong: new Date(T0 + 33 * 60_000) }];
  // nhãn trước thành tin: chặng 3 kẹp về 0
  const t = mocTin({ m0: new Date(T0), m1: new Date(T0 + 60_000), m2: new Date(T0 + 10 * 60_000), m3l: new Date(T0 + 5 * 60_000), m3a: new Date(T0 + 6 * 60_000) }, { luot });
  assert.deepEqual(t.kep, [false, false, true, false]);
  assert.equal(t.moc[3], T0 + 10 * 60_000);
  assert.equal(t.moc[4], T0 + 33 * 60_000);
  assert.equal(t.nhom, NHOM.xong);
  assert.equal(mocTin({ m0: new Date(T0), m1: new Date(T0), m2: null, m3l: null, m3a: null }, { luot }).nhom, NHOM.chuaThanhTin);
  assert.equal(mocTin({ m0: new Date(T0), m1: new Date(T0), m2: new Date(T0), m3l: null, m3a: null }, { luot }).nhom, NHOM.chuaDoc);
  const choCloud = mocTin({ m0: new Date(T0), m1: new Date(T0), m2: new Date(T0), m3l: new Date(T0 + 40 * 60_000), m3a: new Date(T0 + 41 * 60_000) }, { luot });
  assert.equal(choCloud.nhom, NHOM.choCloud);
});

test("lõi: không phát biểu model sau nhãn → lượt transform kế sau nhãn, chưa có lượt → chưa đọc", () => {
  const base = { m0: new Date(T0), m1: new Date(T0), m2: new Date(T0), m3l: new Date(T0 + 100), m3a: null };
  assert.equal(mocTin(base, { luot: [], gioTransform: [T0 - 5, T0 + 50, T0 + 200] }).moc[3], T0 + 200);
  assert.equal(mocTin(base, { luot: [], gioTransform: [T0 - 5, T0 + 50] }).nhom, NHOM.chuaDoc);
  assert.equal(dauTienTu([1, 3, 5], 3), 3);
  assert.equal(dauTienTu([1, 3, 5], 6), null);
});

test("lõi: phân vị trên cả mẫu, tin chưa tới đứng sau", () => {
  assert.equal(phanVi([], [], 0.5), null);
  assert.deepEqual(phanVi([1, 2, 3], [], 0.5), { so: 2 });
  assert.deepEqual(phanVi([1, 2], [50, 40], 0.5), { chuaToi: 40 }); // h=1,5 nội suy với tin chưa tới
  assert.deepEqual(phanVi([1, 2, 3], [50], 0.5), { so: 2.5 });
  assert.deepEqual(phanVi([10, 20], [7], 0.5), { so: 20 }); // h=1 đúng tin đã tới cuối
});

test("lõi: tổng bốn chặng bằng đầu cuối trên tin xong, kể cả tin kẹp", () => {
  const luot = [{ bat_dau: new Date(T0 + 30 * 60_000), xong: new Date(T0 + 33 * 60_000) }];
  const tins = [
    mocTin({ m0: new Date(T0), m1: new Date(T0 + 60_000), m2: new Date(T0 + 10 * 60_000), m3l: new Date(T0 + 5 * 60_000), m3a: new Date(T0 + 6 * 60_000) }, { luot }),
    mocTin({ m0: new Date(T0), m1: new Date(T0 + 2 * 60_000), m2: new Date(T0 + 4 * 60_000), m3l: new Date(T0 + 20 * 60_000), m3a: new Date(T0 + 21 * 60_000) }, { luot }),
  ];
  const d = tongNgay("2026-12-10", tins, T0 + 99 * 60_000);
  assert.equal(d.kiem_tong.lech, 0);
  assert.equal(d.kiem_tong.tb_dau_cuoi, d.kiem_tong.tb_tong_chang);
  assert.deepEqual(d.chang.map((c) => c.kep), [0, 0, 1, 0]);
});

test("lõi: 461 có đúng hai câu, vị từ sync gắn đúng một chỗ", () => {
  const cau = docCau();
  assert.deepEqual(Object.keys(cau).sort(), ["moc-tin", "moc-transform"]);
  assert.match(cauMocTin(cau["moc-tin"], ' WHERE "offer_id" NOT IN (SELECT 1)'), /coalesce\(\("offer_id" NOT IN \(SELECT 1\)\), false\)/);
  assert.match(cauMocTin(cau["moc-tin"], ""), /coalesce\(\(true\), false\)/);
  assert.throws(() => cauMocTin("SELECT 1", ""), /LOC_SYNC/);
});

test("lõi: vị từ nhãn rút từ 461 cho thước máy thu — đủ bốn điều kiện đọc gộp, không còn vế nối tin", () => {
  const vt = viTuNhan461();
  assert.equal(vt, "s.source_code = 'S03' AND s.prompt_version = $1 AND s.json_ok AND s.probabilities->>'nguon' = 'doc-gop'");
  assert.throws(() => viTuNhan461("SELECT 1"), /không thấy câu nhãn/);
});
