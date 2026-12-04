// toa-quy-uoc-nhom.test.mjs — hồ sơ ghi-suy-ra-tu-quy-uoc-nhom (GCQ2) E1 · AC-1: hàm thuần toaTuQuyUoc, ma trận viết trước.
//   cd pipeline && node --test tests/toa-quy-uoc-nhom.test.mjs
// Mỗi ô một assert về (quyết định, lý do); số assert = số ô. Bốn đột biến (bỏ kiểm ghép toà, bỏ kiểm dat, bỏ kiểm vùng, bỏ kiểm dự
// án của thẻ) mỗi cái đỏ đúng ô với thông điệp nêu tên ô; cùng ma trận không đột biến thì xanh.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { bamMuc } from "../lib/quy-uoc-nhom.mjs";
import { BAM_DA_DUYET, kiemDaDuyet, THONG_DIEP } from "../scripts/toa-quy-uoc-do.mjs";
import { docBoDoc } from "../scripts/do-quy-uoc-nhom.mjs";
import { LY_DO, LY_DO_RUT, METHOD_VERSION, RULE_ID, TI_LE_DIEM_TOI_THIEU, toaTuQuyUoc } from "../lib/toa-quy-uoc-nhom.mjs";

const U = (k) => `urn:onehub:upi:1:VN:VN-HN:bld_${k.padEnd(26, "0")}`;
const toa = (k, chuoiVung, { status = "active", merged_into = null } = {}) => ({ upi: U(k), status, merged_into, chuoiVung });
// Dự án 1 (vùng 11, 12 con): R2 ở 11, R3 ở 12, N1 nghỉ, M1 đã gộp. Dự án 2: R2 khác (trùng tên — Review Focus 1), Q2.
const UPI_THEO_TEN = new Map([
  ["1", new Map([["r2", toa("R2A", [11, 1])], ["r3", toa("R3A", [12, 1])], ["n1", toa("N1A", [11, 1], { status: "retired" })],
    ["m1", toa("M1A", [11, 1], { merged_into: "bld_KHAC" })]])],
  ["2", new Map([["r2", toa("R2B", [2])], ["q2", toa("Q2B", [2])]])],
]);
const DB1 = { duAn: ["1"], upiTheoTen: UPI_THEO_TEN };
const DB12 = { duAn: ["1", "2"], upiTheoTen: UPI_THEO_TEN };

const DAT = { trang_thai: "dat", n_doi: 40, n_dung: 40 };
const quy = (muc, trangThai = DAT) => ({ muc: { card_code: "TN-901", ...muc }, trangThai, version: 1, content_hash: "a".repeat(64) });
const QU_R = { bi_danh_toa: [{ viet: "tòa R", toa: "R2" }] };
const CHU = "Cho thuê căn tòa R đẹp, gọi em lần thứ 1"; // bộ đọc không đọc ra toà (ca nền GCQ1, soát ở test dưới)

/** Ma trận ô của contract AC-1 + Review Focus 1, 3. */
const O = [
  { ten: "ghi: dat, khớp một toà active, không ghép toà", bai: { chu: CHU }, q: quy(QU_R), db: DB1, mong: [true, LY_DO.ghi, U("R2A")] },
  { ten: "chu-bai-thang cùng toà", bai: { chu: CHU, coGhepToa: true }, q: quy(QU_R), db: DB1, mong: [false, LY_DO.chuBaiThang] },
  { ten: "chu-bai-thang khác toà", bai: { chu: "Cho thuê căn tòa R, ghép toà ra R3", coGhepToa: true }, q: quy(QU_R), db: DB1,
    mong: [false, LY_DO.chuBaiThang] },
  { ten: "chỉ vùng, toà trong vùng", bai: { chu: CHU, vungNode: "11" }, q: quy(QU_R), db: DB1, mong: [true, LY_DO.ghi, U("R2A")] },
  { ten: "chỉ vùng, toà ngoài vùng", bai: { chu: CHU, vungNode: "12" }, q: quy(QU_R), db: DB1, mong: [false, LY_DO.traiVung] },
  { ten: "tắt: chua_do", bai: { chu: CHU }, q: quy(QU_R, { trang_thai: "chua_do", n_doi: 0, n_dung: 0 }), db: DB1, mong: [false, LY_DO.tatQuyUoc] },
  { ten: "tắt: duoi_nguong", bai: { chu: CHU }, q: quy(QU_R, { trang_thai: "duoi_nguong", n_doi: 40, n_dung: 30 }), db: DB1,
    mong: [false, LY_DO.tatQuyUoc] },
  { ten: "tắt: thieu_mau", bai: { chu: CHU }, q: quy(QU_R, { trang_thai: "thieu_mau", n_doi: 5, n_dung: 5 }), db: DB1, mong: [false, LY_DO.tatQuyUoc] },
  { ten: "dat dưới 95% điểm", bai: { chu: CHU }, q: quy(QU_R, { trang_thai: "dat", n_doi: 100, n_dung: 94 }), db: DB1, mong: [false, LY_DO.duoi95] },
  { ten: "bí danh khớp hai toà", bai: { chu: "Cho thuê căn tòa R căn góc đẹp" },
    q: quy({ bi_danh_toa: [{ viet: "tòa R", toa: "R2" }, { viet: "căn góc", toa: "R3" }] }), db: DB1, mong: [false, LY_DO.moHo] },
  { ten: "tên toà trùng ở hai dự án của thẻ (Review Focus 1)", bai: { chu: CHU }, q: quy(QU_R), db: DB12, mong: [false, LY_DO.moHo] },
  { ten: "không khớp bí danh", bai: { chu: "Cho thuê căn 2PN đẹp, gọi em" }, q: quy(QU_R), db: DB1, mong: [false, LY_DO.khongKhop] },
  { ten: "bài khớp ngoại lệ", bai: { chu: "Chuyển nhượng căn tòa R đẹp" },
    q: quy({ ...QU_R, ngoai_le: [{ mau: "chuyển nhượng", ly_do: "suat-ngoai-giao" }] }), db: DB1, mong: [false, LY_DO.ngoaiLe] },
  { ten: "toà đích đã nghỉ", bai: { chu: "Cho thuê căn tòa N đẹp" }, q: quy({ bi_danh_toa: [{ viet: "tòa N", toa: "N1" }] }), db: DB1,
    mong: [false, LY_DO.toaNghi] },
  { ten: "toà đích đã gộp, merged_into khác rỗng (Review Focus 3)", bai: { chu: "Cho thuê căn tòa M đẹp" },
    q: quy({ bi_danh_toa: [{ viet: "tòa M", toa: "M1" }] }), db: DB1, mong: [false, LY_DO.toaNghi] },
  { ten: "toà đích ngoài dự án của thẻ", bai: { chu: "Cho thuê căn tòa Q đẹp" }, q: quy({ bi_danh_toa: [{ viet: "tòa Q", toa: "Q2" }] }),
    db: DB1, mong: [false, LY_DO.ngoaiDuAn] },
];

/** Chạy cả ma trận, mỗi ô một assert; trả số assert đã làm. Có ô sai → ném MỘT lỗi gom mọi ô sai, mỗi dòng nêu tên ô. */
function kiemMaTran(opts) {
  let soAssert = 0;
  const sai = [];
  for (const o of O) {
    const r = toaTuQuyUoc(o.bai, o.q, o.db, opts);
    const [ghi, lyDo, upi] = o.mong;
    soAssert++;
    try {
      assert.deepEqual([r.ghi, r.ly_do, r.upi], [ghi, lyDo, upi]);
    } catch {
      sai.push(`ô «${o.ten}»: ra ${JSON.stringify(r)}`);
    }
  }
  if (sai.length) throw new assert.AssertionError({ message: sai.join("\n") });
  return soAssert;
}

test("GCQ2-AC-1 ma trận: mỗi ô một assert, số assert = số ô", () => {
  assert.equal(kiemMaTran({}), O.length);
  assert.equal(O.length, 16);
});

test("GCQ2-AC-1 ô ghi mang bí danh đã khớp làm `viet` (evidence)", () => {
  const r = toaTuQuyUoc({ chu: CHU }, quy(QU_R), DB1);
  assert.deepEqual([r.viet, r.ten], ["tòa R", "r2"]);
});

for (const [dotBien, o] of [
  ["bo-kiem-ghep-toa", "chu-bai-thang cùng toà"],
  ["bo-kiem-dat", "tắt: chua_do"],
  ["bo-kiem-vung", "chỉ vùng, toà ngoài vùng"],
  ["bo-kiem-du-an", "toà đích ngoài dự án của thẻ"],
]) {
  test(`GCQ2-AC-1 đột biến ${dotBien}: đỏ đúng ô «${o}»`, () => {
    assert.throws(() => kiemMaTran({ _dotBien: dotBien }), (e) => e.message.split("\n").some((d) => d.startsWith(`ô «${o}»`)));
  });
}

test("GCQ2-AC-1 nền: bộ đọc không đọc ra toà ở chữ của các ô (ô thật sự đi qua bí danh quy ước)", () => {
  for (const o of O) {
    if (o.bai.coGhepToa) continue;
    assert.equal(docBoDoc(o.bai.chu).building, null, `ô «${o.ten}»: bộ đọc đọc ra toà, ô không còn là ca bí danh`);
  }
});

test("GCQ2 hằng: rule, phiên bản, ngưỡng, lý do", () => {
  assert.equal(RULE_ID, "quy-uoc-nhom-toa");
  assert.equal(METHOD_VERSION, "quy-uoc-nhom-toa@1");
  assert.equal(TI_LE_DIEM_TOI_THIEU, 0.95);
  assert.deepEqual(Object.values(LY_DO).sort(), ["chu-bai-thang", "duoi-95", "ghi", "khong-khop", "mo-ho", "ngoai-du-an", "ngoai-le",
    "tat-quy-uoc", "toa-nghi", "trai-vung"]);
  assert.deepEqual(Object.values(LY_DO_RUT).sort(), ["chu-bai-thang", "doi-phien-ban", "tat-quy-uoc"]);
});

// ---------- AC-9: thước chỉ đo bằng quy ước đã duyệt, không đo bằng nháp ----------
const DUYET = { card_code: "TN-012", version: 1, content_hash: BAM_DA_DUYET["TN-012"] };
const NHAP_GIA = { card_code: "TN-012", bi_danh_toa: [{ viet: "s1", toa: "s1" }, { viet: "s2", toa: "s2" }] };

test("GCQ2-AC-9 thước nhận quy ước đã duyệt; phiên bản sau do người nạp vẫn nhận khi bản 1 là bản đã duyệt", () => {
  assert.deepEqual(kiemDaDuyet([DUYET]), []);
  assert.deepEqual(kiemDaDuyet([DUYET, { ...DUYET, version: 2, content_hash: "b".repeat(64) }]), []);
  assert.deepEqual(kiemDaDuyet([DUYET, { card_code: "TN-999", version: 1, content_hash: "c".repeat(64) }]), []);
});

test("GCQ2-AC-9 chiều đỏ: thước lỡ dùng nháp → «thước đang đo bằng nháp»", () => {
  const do_ = kiemDaDuyet([{ ...DUYET, content_hash: bamMuc(NHAP_GIA) }]);
  assert.deepEqual(do_, [`${THONG_DIEP.nhap}: TN-012`]);
  assert.deepEqual(kiemDaDuyet([{ ...DUYET, content_hash: bamMuc(NHAP_GIA) }, { ...DUYET, version: 2 }]), [`${THONG_DIEP.nhap}: TN-012`],
    "nạp bản duyệt đè lên nháp: bản 1 vẫn là nháp, vẫn đỏ");
});

test("GCQ2-AC-9 chiều đỏ: bản chép không có quy ước, hay thiếu thẻ đã duyệt → «thiếu quy ước đã duyệt»", () => {
  assert.deepEqual(kiemDaDuyet([]), [`${THONG_DIEP.thieu}: TN-012`]);
  assert.deepEqual(kiemDaDuyet([{ ...DUYET, card_code: "TN-999" }]), [`${THONG_DIEP.thieu}: TN-012`]);
});

test("GCQ2-AC-9 kịch bản đo không dựng nháp rồi nạp: --nhap chỉ ở bước đối chứng, không đi vào khai-so-nhom", () => {
  const sh = readFileSync(join(import.meta.dirname, "../scripts/toa-quy-uoc-db.sh"), "utf8").split("\n").filter((d) => !d.trim().startsWith("#"));
  const nhap = sh.filter((d) => d.includes("--nhap "));
  assert.equal(nhap.length, 1, "đúng một lời gọi dựng nháp");
  assert.match(nhap[0], /doi-chung-nhap\.json/, "nháp chỉ dựng ra tệp của đối chứng");
  const nap = sh.filter((d) => d.includes("khai-so-nhom.mjs"));
  assert.equal(nap.length, 1);
  assert.match(nap[0], /"\$GCQ2_QUY_UOC"/, "lượt nạp chỉ nhận tệp quy ước đã duyệt");
});

test("GCQ2-AC-9 đối chứng nháp: lệnh đọc tệp nháp đỏ đúng thông điệp (thoát 1), tệp không đọc được thoát 2", () => {
  const lenh = join(import.meta.dirname, "../scripts/toa-quy-uoc-do.mjs");
  const chay = (tep) => spawnSync(process.execPath, [lenh, "--doi-chung-nhap", tep], { encoding: "utf8",
    env: { ...process.env, DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest_gia" } });
  const tep = join(import.meta.dirname, "fixtures/gcq2-nhap.json");
  const r = chay(tep);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /thước đang đo bằng nháp: TN-012/);
  assert.equal(chay(join(import.meta.dirname, "khong-co.json")).status, 2);
});
