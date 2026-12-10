// dac-diem-chu.test.mjs — hồ sơ huong-view-noi-that (CG12) E3 · AC-3: ma trận câu viết trước cho docDacDiemChu.
// Mỗi câu một ô: kỳ vọng là tập {trường: giá trị} đúng (rỗng = không ra gì). Chiều đỏ: bản sao mô-đun bỏ luật phủ định.
import { strict as assert } from "node:assert";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { docDacDiemChu } from "./dac-diem-chu.mjs";

const MA_TRAN = [
  // view: mỗi mã ít nhất một câu
  ["Căn góc view hồ Tây cực thoáng", { view: "lake" }],
  ["view sông Hồng trực diện", { view: "river" }],
  ["Nhìn ra công viên 32ha", { view: "park_greenbelt" }],
  ["view vườn nội khu xanh mát", { view: "garden" }],
  ["view bể bơi tầng 5", { view: "pool" }],
  ["view hồ bơi vô cực", { view: "pool" }],
  ["view thành phố về đêm", { view: "city" }],
  ["tầm nhìn toàn cảnh 360 độ", { view: "panoramic" }],
  ["view biển Bãi Cháy", { view: "other" }],
  ["view đẹp, nhà mới", { view: "other" }],
  // hai view → danh sách sắp xếp
  ["View sông và view hồ đều có", { view: "lake,river" }],
  // phủ định
  ["không có view hồ, tầng thấp", {}],
  ["bị chắn view sông bởi toà mới", {}],
  ["không có view hồ nhưng view công viên", { view: "park_greenbelt" }],
  // không phải lời rao view
  ["review dự án mới nhất", {}],
  ["anh chị hỏi view đẹp không?", {}],
  ["Bán căn hộ 2PN giá tốt", {}],
  // chữ hoa, không dấu
  ["CĂN HỘ VIEW HỒ", { view: "lake" }],
  ["can ho view ho tay", { view: "lake" }],
  // nội thất
  ["Full nội thất cao cấp", { furnished: "noi_that_cao_cap" }],
  ["nội thất đầy đủ, vào ở ngay", { furnished: "noi_that_day_du" }],
  ["noi that co ban", { furnished: "hoan_thien_co_ban" }],
  ["bàn giao thô", { furnished: "ban_giao_tho" }],
  ["nhà trống, vào ở ngay", { furnished: "nha_trong" }],
  ["nội thất cơ bản và full đồ", {}],
  ["nội thất tuỳ khách", {}],
  ["full nội thất, nhà trống cũng được", {}],
  // pháp lý
  ["sổ hồng chính chủ", { documents_available: "da_co_so" }],
  ["HĐMB công chứng", { documents_available: "hop_dong_mua_ban" }],
  ["đang chờ sổ hồng", { documents_available: "dang_cho_so" }],
  ["mua bán vi bằng", { documents_available: "so_chung_vi_bang" }],
  ["mua bán giấy tay", { documents_available: "giay_to_viet_tay" }],
  ["sổ đỏ riêng, SHR chính chủ", { documents_available: "so_hong_rieng" }],
  ["nhà không sổ giá rẻ", { documents_available: "khong_co_so" }],
  ["HĐMB, chờ sổ", { documents_available: "dang_cho_so" }],
  ["so do mat bang can ho", {}],
  // chưa có sổ, hay sổ chỉ là chuyện sau này → không phát biểu, không đoán «không sổ» (lấy từ 20 tin đọc tay, bỏ tên riêng và số)
  ["đang chờ cấp sổ hồng", { documents_available: "dang_cho_so" }],
  ["nhà ở ngay và chờ nhận sổ", { documents_available: "dang_cho_so" }],
  ["đang làm sổ hồng riêng", { documents_available: "dang_cho_so" }],
  ["chưa có sổ hồng", {}],
  ["hiện chưa có sổ đỏ, gọi để xem nhà", {}],
  ["chưa ra được sổ hồng", {}],
  ["thanh toán nốt khi nhận sổ hồng", {}],
  ["người mua chịu phí lấy sổ hồng", {}],
  ["đã nhận thông báo cấp sổ hồng", {}],
  ["Chua co so hong", {}],
  ["sổ hồng chưa có. Hợp đồng mua bán thì có", { documents_available: "hop_dong_mua_ban" }],
  ["hiện chưa có sổ hồng, chuyển nhượng HĐMB", { documents_available: "hop_dong_mua_ban" }],
  // phủ định ở mệnh đề khác không nuốt lời sổ thật
  ["không cần chờ, sổ hồng riêng", { documents_available: "so_hong_rieng" }],
  ["đã có sổ hồng, sang tên ngay", { documents_available: "da_co_so" }],
  // «cho thuê» không phải «chờ»
  ["Sổ hồng. Đang cho thuê giá tốt", { documents_available: "da_co_so" }],
  ["chủ cho nhận sổ hồng ngay khi ký", { documents_available: "da_co_so" }],
  // hướng ban công
  ["ban công hướng Đông Nam", { direction_faces: "southeast" }],
  ["ban cong huong tay bac", { direction_faces: "northwest" }],
  ["BC: Nam, cửa Bắc", { direction_faces: "south" }],
  ["ban công Đông, ban công Tây (căn góc)", {}],
  // gộp
  ["Căn hộ view hồ, full nội thất, sổ hồng, ban công Đông Nam",
    { view: "lake", furnished: "noi_that_day_du", documents_available: "da_co_so", direction_faces: "southeast" }],
];

function chay(doc) {
  const sai = [];
  for (const [cau, ky] of MA_TRAN) {
    const kq = doc(cau);
    const nhan = Object.fromEntries(kq.map((x) => [x.field, x.value]));
    const ok = JSON.stringify(Object.entries(nhan).sort()) === JSON.stringify(Object.entries(ky).sort())
      && kq.every((x) => typeof x.rule_id === "string" && x.rule_id.startsWith("chu-")
        && x.evidence.trich.length > 0 && x.evidence.trich.length <= 120);
    if (!ok) sai.push(`«${cau}»: nhận ${JSON.stringify(nhan)}, cần ${JSON.stringify(ky)}`);
  }
  return sai;
}

test("HVN-AC-3 ma trận câu chữ bài: view, nội thất, pháp lý, hướng ban công — mỗi câu đúng phát biểu hoặc không ra gì", () => {
  const sai = chay(docDacDiemChu);
  assert.deepEqual(sai, [], `HVN-AC-3: câu sai — ${sai.join(" · ")}`);
});

test("HVN-AC-3 trích chứa chỗ khớp, ≤ 120 ký tự, cắt từ chữ gốc", () => {
  const dai = `${"Chung cư cao cấp trung tâm ".repeat(8)}view hồ Tây ${"tiện ích đầy đủ ".repeat(8)}`;
  const [v] = docDacDiemChu(dai);
  assert.equal(v.value, "lake");
  assert.ok(v.evidence.trich.length <= 120, "HVN-AC-3: trích dài quá 120");
  assert.ok(v.evidence.trich.includes("view hồ Tây"), `HVN-AC-3: trích không chứa chỗ khớp — «${v.evidence.trich}»`);
});

test("HVN-AC-3 trích không chẻ đôi emoji: không còn nửa cặp thay thế, ghi được JSON", () => {
  for (let lech = 0; lech < 6; lech++) {
    const dau = "🏠".repeat(30 + lech), cuoi = "🌳".repeat(30);
    const [v] = docDacDiemChu(`${dau} view hồ Tây ${cuoi}`);
    assert.equal(v?.value, "lake");
    assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(v.evidence.trich), `HVN-AC-3: trích còn nửa emoji (lệch ${lech})`);
    assert.ok(Array.from(v.evidence.trich).length <= 120, "HVN-AC-3: trích dài quá 120 ký tự");
  }
});

test("HVN-AC-3 chiều đỏ: bản sao bỏ luật phủ định thì câu «không có view hồ, tầng thấp» đỏ", async () => {
  const tam = mkdtempSync(join(tmpdir(), "hvn-ac3-"));
  try {
    const goc = dirname(new URL(import.meta.url).pathname);
    for (const t of ["dac-diem-chu.mjs", "vocab.generated.mjs"]) cpSync(join(goc, t), join(tam, t));
    const nguon = readFileSync(join(tam, "dac-diem-chu.mjs"), "utf8");
    const pha = nguon.replace("if (PHU_DINH.test(", "if (false && PHU_DINH.test(");
    assert.notEqual(pha, nguon, "chiều đỏ: không tìm thấy luật phủ định để phá — thước không chạm vật");
    writeFileSync(join(tam, "dac-diem-chu.mjs"), pha);
    const { docDacDiemChu: docPha } = await import(pathToFileURL(join(tam, "dac-diem-chu.mjs")).href);
    const sai = chay(docPha);
    assert.ok(sai.some((s) => s.startsWith("«không có view hồ, tầng thấp»")), `HVN-AC-3 chiều đỏ: câu phủ định không đỏ — ${sai.join(" · ")}`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

test("HVN-AC-3 chiều đỏ: bỏ luật «chưa có sổ» thì câu «chưa có sổ hồng» và «khi nhận sổ hồng» đọc nhầm thành đã có sổ", async () => {
  const tam = mkdtempSync(join(tmpdir(), "hvn-ac3-"));
  try {
    const goc = dirname(new URL(import.meta.url).pathname);
    for (const t of ["dac-diem-chu.mjs", "vocab.generated.mjs"]) cpSync(join(goc, t), join(tam, t));
    const nguon = readFileSync(join(tam, "dac-diem-chu.mjs"), "utf8");
    const pha = nguon.replace("if (MA_CO_SO.has(code) && (SO_CHUA_CO_TRUOC", "if (MA_CO_SO.has(code) && false && (SO_CHUA_CO_TRUOC");
    assert.notEqual(pha, nguon, "chiều đỏ: không tìm thấy luật chưa có sổ để phá — thước không chạm vật");
    writeFileSync(join(tam, "dac-diem-chu.mjs"), pha);
    const { docDacDiemChu: docPha } = await import(pathToFileURL(join(tam, "dac-diem-chu.mjs")).href);
    const sai = chay(docPha);
    for (const cau of ["«chưa có sổ hồng»", "«thanh toán nốt khi nhận sổ hồng»"]) assert.ok(sai.some((x) => x.startsWith(cau)), `HVN-AC-3 chiều đỏ: ${cau} không đỏ — ${sai.join(" · ")}`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});
