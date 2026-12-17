// vocab.test.mjs — PL6 sổ từ vựng một nguồn: bộ đọc sổ, bộ sinh, kiểm lệch, khoá tên trường G3.
// Ca VB-AC-n ↔ _acceptance/so-tu-vung-mot-nguon/evals.yaml. Fixture dựng bằng cách nạp mappings.yaml THẬT rồi đột biến
// một chỗ (round-trip từ sổ thật, không viết tay khuôn của bộ đọc). Đường tính từ vị trí tệp này.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { loadRegister, validateRegister, VocabError } from "../lib/vocab-core.mjs";

const PIPE = join(dirname(fileURLToPath(import.meta.url)), "..");
const SO_THAT = readFileSync(join(PIPE, "mappings.yaml"), "utf8");

const AXES = [
  "kind", "property_type", "confidence", "price_tier", "enrich_field", "assertion_field", "evidence_tier", "assertion_method",
  "living_area_source", "registry_status", "alias_kind", "catalog_tier", "registry_event_kind", "party_role", "contact_kind", "contact_rule",
  "listing_intent", "offer_status", "change_type", "data_level", "capability_level",
  "furnished", "direction_faces", "furnished_level", "documents_available", "floor_band", "view", "media_check_result", "rent_includes", "price_basis",
  "project_scale", "sales_status", "land_use_term", "delivery_standard",
  "development_status", "common_interest", "project_documents",
];

// Ma trận nhãn viết trước (71 dòng). Năm trục cũ: nguyên văn ops-labels.ts / FIELD_LABEL của review-card.tsx trước
// vòng; bậc: nguyên văn FRAMING §3.4; listing_intent + offer_status: Hỏi-1 của PL6 (Mạnh duyệt 26/10);
// evidence_tier + assertion_method: PL15 (bảng phát biểu, design §3.7); `wanted` → `inquiry` «Yêu cầu»: Mạnh 27/10
// (hồ sơ wanted-thanh-inquiry); bốn trục danh bạ: DB2b
// ho-nguoi-theo-nguon (Mạnh duyệt 30/10); assertion_field + change_type: PL19 (trường phát biểu; loại thay đổi RESO ChangeType).
const NHAN = [
  ["kind", "sale", "Bán"], ["kind", "rent_lt", "Cho thuê"],
  ["property_type", "apartment", "Căn hộ"], ["property_type", "house", "Nhà riêng"], ["property_type", "land", "Đất"],
  ["property_type", "room", "Phòng"], ["property_type", "commercial", "Mặt bằng"], ["property_type", "unknown", "Chưa rõ"],
  ["confidence", "high", "cao"], ["confidence", "medium", "trung bình"], ["confidence", "low", "thấp"],
  ["price_tier", "P0", "giá giao dịch (P0)"], ["price_tier", "P1", "giá nội bộ (P1)"], ["price_tier", "P2", "giá công khai (P2)"],
  ["enrich_field", "property_type", "Loại hình"], ["enrich_field", "bedrooms", "Phòng ngủ"], ["enrich_field", "bathrooms", "WC"],
  ["enrich_field", "street_raw", "Đường"], ["enrich_field", "block_raw", "Toà"],
  ["assertion_field", "property_type", "Loại hình"], ["assertion_field", "bedrooms", "Phòng ngủ"],
  ["assertion_field", "bathrooms", "WC"], ["assertion_field", "street_raw", "Đường"], ["assertion_field", "block_raw", "Toà"],
  ["assertion_field", "offer_status", "Trạng thái chào"],
  // HD5 (dac-trung-nha-s06-len-canonical, 061; giám sát duyệt P1-87): bảy đặc trưng nhà S06.
  ["assertion_field", "street_number", "Số nhà"], ["assertion_field", "unit_number", "Mã căn"],
  ["assertion_field", "frontage_length", "Mặt tiền"], ["assertion_field", "lot_size_dimensions", "Ngang × dài"],
  ["assertion_field", "stories", "Số tầng"], ["assertion_field", "latitude", "Vĩ độ"], ["assertion_field", "longitude", "Kinh độ"],
  // danh-ba-toa-truc-can (082): hai trường của toà, phương pháp kế thừa, bí danh mã tại nguồn, bậc dòng danh mục.
  ["assertion_field", "builder_name", "Chủ đầu tư"], ["assertion_field", "area_id", "Phường"],
  ["assertion_field", "floor_raw", "Tầng"], ["assertion_field", "floor_band", "Dải tầng"],
  ["assertion_field", "project_node_id", "Dự án"], ["assertion_field", "subzone_node_id", "Phân khu"],
  ["assertion_field", "living_area", "Diện tích thông thuỷ"], ["assertion_field", "building_area_total", "Diện tích tim tường"],
  ["assertion_field", "direction_faces", "Hướng"], ["assertion_field", "lot_size_area", "Diện tích đất"], ["assertion_field", "universal_property_id", "Toà của tin"], ["assertion_field", "universal_property_sub_id", "Trục, căn của tin"],
  ["assertion_field", "furnished", "Nội thất"], ["assertion_field", "documents_available", "Pháp lý"], ["assertion_field", "view", "View"],
  // kho-thuoc-tinh-du-an (171): 20 trường của dự án, phân khu, toà; documents_available dùng chung dòng «Pháp lý» của TS1 (169).
  ["assertion_field", "unparsed_address", "Địa chỉ đầy đủ"],
  ["assertion_field", "number_of_units_total", "Tổng số căn"],
  ["assertion_field", "number_of_buildings_total", "Tổng số toà"],
  ["assertion_field", "development_status", "Tiến độ"],
  ["assertion_field", "building_id", "Mã công trình"],
  ["assertion_field", "short_term_rental_allowed_yn", "Được cho thuê ngắn hạn"],
  ["assertion_field", "lease_restrictions_yn", "Hạn chế cho thuê"],
  ["assertion_field", "certificate_of_occupancy_yn", "Đủ điều kiện ở"],
  ["assertion_field", "parcel_number", "Số thửa đất"],
  ["assertion_field", "zoning", "Quy hoạch"],
  ["assertion_field", "common_interest", "Hình thức sở hữu"],
  ["assertion_field", "association_name", "Ban quản trị"],
  ["assertion_field", "project_scale", "Quy mô dự án"],
  ["assertion_field", "sales_status", "Tình trạng bán"],
  ["assertion_field", "handover_date", "Ngày bàn giao"],
  ["assertion_field", "construction_start_date", "Ngày khởi công"],
  ["assertion_field", "land_use_term", "Thời hạn sử dụng đất"],
  ["assertion_field", "land_use_expiration_date", "Ngày hết hạn sử dụng đất"],
  ["assertion_field", "delivery_standard", "Chuẩn bàn giao"],
  ["assertion_field", "building_coverage_ratio", "Mật độ xây dựng"],
  ["evidence_tier", "fact", "Sự thật"], ["evidence_tier", "observed", "Quan sát có trích dẫn"],
  ["evidence_tier", "inferred", "Suy luận"],
  ["assertion_method", "hitl", "Người quyết"], ["assertion_method", "source_field", "Trường có cấu trúc của nguồn"],
  ["assertion_method", "parser", "Bộ đọc tin"], ["assertion_method", "e1_rule", "Luật E1"],
  ["assertion_method", "e2_llm", "LLM E2"], ["assertion_method", "legacy", "Giá trị có trước"],
  ["assertion_method", "registry_inherit", "Kế thừa từ danh bạ"],
  ["living_area_source", "estimated", "Ước tính (máy suy)"],   // GC2 (154): RESO AreaSource, field LivingAreaSource
  ["registry_status", "active", "Đang dùng"], ["registry_status", "merged", "Đã gộp"],
  ["registry_status", "split", "Đã tách"], ["registry_status", "retired", "Đã nghỉ"],
  ["alias_kind", "tai_khoan_nguon", "Tài khoản tại nguồn"], ["alias_kind", "sdt_bam", "SĐT băm"], ["alias_kind", "ten", "Tên hiển thị"], ["alias_kind", "sdt", "SĐT số gốc"], ["alias_kind", "ma_nguon", "Mã tại nguồn"],
  ["catalog_tier", "xac_minh", "Xác minh"], ["catalog_tier", "suy_ra_manh", "Suy ra mạnh"], ["catalog_tier", "mot_loi_khai", "Một lời khai"],
  ["registry_event_kind", "gop", "Gộp"], ["registry_event_kind", "tach", "Tách"], ["registry_event_kind", "nghi", "Nghỉ"],
  ["party_role", "nguoi_dang", "Người đăng"],
  // enrich-nguoi-s03 (079): sổ liên lạc của Người.
  ["contact_kind", "sdt", "Số điện thoại"], ["contact_kind", "chat_profile", "Hồ sơ chat"],
  ["contact_rule", "so_tren_tin", "Số trên tin của chính người đăng"], ["contact_rule", "so_trong_bai", "Số trong bài khác của người đăng"],
  // link-nguoi-ban-s03 (080): liên lạc hồ sơ chat theo mã tài khoản.
  ["contact_rule", "s03_ho_so_theo_tai_khoan", "Hồ sơ chat theo mã tài khoản"],
  ["listing_intent", "offer", "Tin rao"], ["listing_intent", "inquiry", "Yêu cầu"],
  ["listing_intent", "not_listing", "Không phải tin rao"], ["listing_intent", "unknown", "Chưa rõ"],
  ["offer_status", "active", "Đang chào"], ["offer_status", "active_under_contract", "Đã cọc"],
  ["offer_status", "closed", "Đã bán"], ["offer_status", "withdrawn", "Đã gỡ"], ["offer_status", "unknown", "Chưa rõ"],
  ["change_type", "new_listing", "Tin mới"], ["change_type", "price_change", "Đổi giá"], ["change_type", "withdrawn", "Gỡ tin"],
  ["change_type", "back_on_market", "Chào lại"], ["change_type", "active_under_contract", "Đã cọc"],
  ["change_type", "closed", "Đã bán"],
  // thang-bac-moi-b0-b5 (087): thang FRAMING §3.4 viết lại 08/11.
  ["data_level", "B0", "Có lời khai"], ["data_level", "B1", "Tin"], ["data_level", "B2", "Định vị"],
  ["data_level", "B3", "Gắn căn"], ["data_level", "B4", "Làm giàu"], ["data_level", "B5", "Sống"],
  ["capability_level", "N0", "Thu được"], ["capability_level", "N1", "Đọc được"], ["capability_level", "N2", "Đo được"],
  ["capability_level", "N3", "Tự động ở ngưỡng"], ["capability_level", "N4", "Tự duy trì"],
  // truong-nhan-s03-081 (GN1): năm trục nhãn mới, nhãn theo thiết kế đã duyệt 07/11.
  ["furnished", "furnished", "Đủ nội thất"], ["furnished", "partially", "Nội thất cơ bản"],
  ["furnished", "unfurnished", "Nhà trống"], ["furnished", "negotiable", "Thoả thuận"],
  ["direction_faces", "east", "Đông"], ["direction_faces", "west", "Tây"], ["direction_faces", "south", "Nam"],
  ["direction_faces", "north", "Bắc"], ["direction_faces", "northeast", "Đông Bắc"], ["direction_faces", "southeast", "Đông Nam"],
  ["direction_faces", "northwest", "Tây Bắc"], ["direction_faces", "southwest", "Tây Nam"],
  // thuoc-tinh-nguon-s06 (169): hai trục giá trị nội thất, pháp lý — chữ nguyên văn bảng «Giá trị viết trước» của hồ sơ.
  ["furnished_level", "noi_that_cao_cap", "Nội thất cao cấp"], ["furnished_level", "noi_that_day_du", "Nội thất đầy đủ"],
  ["furnished_level", "hoan_thien_co_ban", "Hoàn thiện cơ bản"], ["furnished_level", "ban_giao_tho", "Bàn giao thô"],
  ["furnished_level", "nha_trong", "Nhà trống"],
  ["documents_available", "da_co_so", "Đã có sổ"], ["documents_available", "dang_cho_so", "Đang chờ sổ"],
  ["documents_available", "so_hong_rieng", "Sổ hồng riêng"], ["documents_available", "hop_dong_dat_coc", "Hợp đồng đặt cọc"],
  ["documents_available", "hop_dong_mua_ban", "Hợp đồng mua bán"], ["documents_available", "khong_co_so", "Không có sổ"],
  ["documents_available", "so_chung_vi_bang", "Sổ chung / công chứng vi bằng"],
  ["documents_available", "giay_to_viet_tay", "Giấy tờ viết tay"], ["documents_available", "giay_to_khac", "Giấy tờ khác"],
  ["floor_band", "lower", "Tầng thấp"], ["floor_band", "middle", "Tầng trung"], ["floor_band", "upper", "Tầng cao"],
  ["view", "city", "Thành phố"], ["view", "lake", "Hồ"], ["view", "river", "Sông"], ["view", "park_greenbelt", "Công viên"],
  ["view", "garden", "Vườn, nội khu"], ["view", "pool", "Bể bơi"], ["view", "panoramic", "Toàn cảnh"], ["view", "other", "Khác"],
  ["media_check_result", "cong_khai", "Công khai"], ["media_check_result", "giay_to", "Giấy tờ"],
  ["media_check_result", "lo_nguon", "Lộ dấu nguồn"], ["media_check_result", "loi_doc", "Lỗi đọc tệp"],
  ["media_check_result", "loi_model", "Lỗi model"], ["media_check_result", "qua_nho", "Ảnh quá nhỏ"],
  ["rent_includes", "management", "Phí quản lý"], ["rent_includes", "electricity", "Điện"], ["rent_includes", "water", "Nước"],
  ["rent_includes", "internet", "Internet"], ["rent_includes", "none", "Không gồm gì"], ["rent_includes", "other", "Khác"],
  ["price_basis", "net", "Thu về (NET)"], ["price_basis", "gom_phi", "Đã gồm phí"], ["price_basis", "chua_gom_phi", "Chưa gồm phí"],
  // kho-thuoc-tinh-du-an (171): bảy trục của dự án, phân khu (giấy tờ dự án là trục project_documents).
  ["project_scale", "dai_do_thi", "Đại đô thị"],
  ["project_scale", "khu_do_thi", "Khu đô thị"],
  ["project_scale", "cum_toa", "Cụm toà"],
  ["project_scale", "toa_don", "Toà đơn"],
  ["sales_status", "sap_mo_ban", "Sắp mở bán"],
  ["sales_status", "dang_mo_ban", "Đang mở bán"],
  ["sales_status", "da_ban_het", "Đã bán hết"],
  ["land_use_term", "lau_dai", "Lâu dài"],
  ["land_use_term", "co_thoi_han", "Có thời hạn"],
  ["delivery_standard", "tho", "Thô"],
  ["delivery_standard", "co_ban", "Cơ bản"],
  ["delivery_standard", "hoan_thien", "Hoàn thiện"],
  ["delivery_standard", "day_du_noi_that", "Đầy đủ nội thất"],
  ["development_status", "proposed", "Đề xuất"],
  ["development_status", "site_plan_filed", "Đã nộp quy hoạch"],
  ["development_status", "site_plan_approved", "Đã duyệt quy hoạch"],
  ["development_status", "under_construction", "Đang xây"],
  ["development_status", "completed", "Đã hoàn thành"],
  ["common_interest", "condominium", "Sở hữu căn hộ"],
  ["common_interest", "planned_development", "Khu quy hoạch chung"],
  ["common_interest", "community_apartment", "Căn hộ sở hữu cộng đồng"],
  ["project_documents", "so_hong", "Sổ hồng"],
  ["project_documents", "so_do", "Sổ đỏ"],
  ["project_documents", "hop_dong_mua_ban", "Hợp đồng mua bán"],
  ["project_documents", "cho_so", "Chờ sổ"],
  ["project_documents", "quyet_dinh_chu_truong", "Quyết định chủ trương"],
  ["project_documents", "giay_phep_xay_dung", "Giấy phép xây dựng"],
  ["project_documents", "du_dieu_kien_ban", "Đủ điều kiện bán"],
];

/** Nạp sổ thật, đột biến khối enums bằng `fn`, trả lại chuỗi YAML. */
function dotBien(fn) {
  const doc = YAML.parse(SO_THAT);
  fn(doc.enums);
  return YAML.stringify(doc);
}

test("VB-AC-1 sổ thật: đủ 37 trục, đúng code + nhãn từng byte", () => {
  const reg = loadRegister(SO_THAT);
  validateRegister(reg); // đối chứng dương: sổ thật không ném
  assert.deepEqual(reg.axes.map((a) => a.name), AXES);
  assert.equal(NHAN.length, 205); // huong-view-noi-that (170): +1 mã assertion_field (view); anh-tin-cong-khai (157): trục media_check_result 6 mã; kho-thuoc-tinh-du-an (171): +20 mã assertion_field, +28 mã của bảy trục mới (project_documents thay documents_available của 162); thuoc-tinh-nguon-s06 (169): +2 mã assertion_field (furnished, documents_available), trục furnished_level 5 mã, documents_available 9 mã; dien-tich-suy-ra-toa-truc (154): +1 trục living_area_source (estimated); ghep-tin-vao-truc-can (131): +1 mã assertion_field (universal_property_sub_id); ghep-tin-vao-danh-muc (117): +1 mã assertion_field (universal_property_id); thuoc-tinh-can-s16 (113): +4 mã assertion_field (living_area, building_area_total, direction_faces, lot_size_area); truong-du-an-tren-tin (096): +2 mã assertion_field, area_id «Phường»; tang-tren-tin-s03 (095): +2 mã assertion_field, trục floor_band 3 mã; HD5 (061; giám sát duyệt P1-87): +7 mã assertion_field; SD3 thêm alias_kind sdt; enrich-nguoi-s03 (079) +4 mã liên lạc; link-nguoi-ban-s03 (080) +1 luật; truong-nhan-s03-081 +29 mã nhãn; danh-ba-toa-truc-can (082): +7 (builder_name, area_id, registry_inherit, ma_nguon, ba bậc catalog_tier)
  // wanted-thanh-inquiry AC-1: yêu cầu là bên mua, đối xứng với listing bên bán.
  const li = reg.axes.find((a) => a.name === "listing_intent");
  assert.deepEqual(li.values.map((v) => v.code), ["offer", "inquiry", "not_listing", "unknown"]);
  assert.match(li.rationale, /bên mua/);
  assert.match(li.rationale, /SavedSearch/);
  for (const a of reg.axes) {
    assert.ok(a.term_vi, `${a.name} thiếu term_vi`);
    assert.ok("dd_field" in a, `${a.name} thiếu dd_field`);
    assert.ok(Array.isArray(a.columns), `${a.name} thiếu columns`);
    for (const v of a.values) {
      assert.ok(v.label_vi, `${a.name}.${v.code} thiếu label_vi`);
      assert.ok(Boolean(v.dd_lookup) || (v.local && v.rationale && v.checked_on), `${a.name}.${v.code}: cần dd_lookup hoặc local`);
    }
  }
  const thuc = reg.axes.flatMap((a) => a.values.map((v) => [a.name, v.code, v.label_vi]));
  assert.deepEqual(thuc, NHAN);
});

const SAI_KHUON = [
  ["(a) thiếu label_vi", (e) => { delete e.kind.values[0].label_vi; }, "kind", "sale"],
  ["(b) code trùng", (e) => { e.confidence.values.push({ code: "high", label_vi: "cao 2" }); }, "confidence", "high"],
  ["(c) code sai khuôn", (e) => { e.property_type.values[0].code = "Căn_hộ"; }, "property_type", "Căn_hộ"],
  ["(d) local thiếu rationale", (e) => { delete e.property_type.values[3].rationale; }, "property_type", "room"],
  ["(e) vừa dd_lookup vừa local", (e) => { e.kind.values[1].local = true; e.kind.values[1].rationale = "x"; }, "kind", "rent_lt"],
  ["(f) một cột ở hai trục", (e) => { e.confidence.columns.push("sale_offers.kind"); }, "confidence", "sale_offers.kind"],
  ["(g) nhãn NFD", (e) => { e.property_type.values[0].label_vi = "Căn hộ".normalize("NFD"); }, "property_type", "apartment"],
];

for (const [ten, fn, truc, code] of SAI_KHUON) {
  test(`VB-AC-1 sai khuôn ${ten}: ném, nêu trục và code`, () => {
    const reg = loadRegister(dotBien(fn));
    assert.throws(() => validateRegister(reg), (err) => {
      assert.ok(err instanceof VocabError, "phải là VocabError");
      assert.match(err.message, new RegExp(truc));
      assert.ok(err.message.includes(code), `thông điệp thiếu «${code}»: ${err.message}`);
      return true;
    });
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// VB-AC-2 / VB-AC-3 — bộ sinh và kiểm lệch, chạy CLI thật trên một kho tối thiểu trong thư mục tạm.
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = join(PIPE, "..");
const CLI = join(PIPE, "vocab.mjs");
const CONTEXT_THAT = readFileSync(join(ROOT, "CONTEXT.md"), "utf8");
const DICH_SINH = ["pipeline/lib/vocab.generated.mjs", "agent/src/vocab.generated.ts", "app/src/lib/vocab.generated.ts"];
const BEGIN = "<!-- VOCAB:BEGIN -->";
const END = "<!-- VOCAB:END -->";

function khoTam({ so = SO_THAT, context = CONTEXT_THAT } = {}) {
  const d = mkdtempSync(join(tmpdir(), "vocab-"));
  mkdirSync(join(d, "pipeline"), { recursive: true });
  writeFileSync(join(d, "pipeline", "mappings.yaml"), so);
  writeFileSync(join(d, "CONTEXT.md"), context);
  return d;
}
const chay = (root, ...args) => spawnSync(process.execPath, [CLI, "--root", root, ...args], { encoding: "utf8" });
const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const ngoaiMoc = (t) => [t.slice(0, t.indexOf(BEGIN)), t.slice(t.indexOf(END) + END.length)];

test("VB-AC-2 --write hai lần ra cùng byte, nạp lại bằng sổ, CONTEXT.md ngoài mốc không đổi", async () => {
  const d = khoTam();
  const r1 = chay(d, "--write");
  assert.equal(r1.status, 0, r1.stderr);
  const dich = [...DICH_SINH, "CONTEXT.md"].map((p) => join(d, p));
  const lan1 = dich.map(sha);
  assert.equal(chay(d, "--write").status, 0);
  assert.deepEqual(dich.map(sha), lan1, "lần --write thứ hai đổi byte");
  for (const p of DICH_SINH) {
    const dong1 = readFileSync(join(d, p), "utf8").split("\n")[0];
    assert.ok(dong1.includes("MÁY SINH từ pipeline/mappings.yaml"), `${p} thiếu dòng đầu MÁY SINH`);
  }
  const reg = loadRegister(SO_THAT);
  const gen = await import(pathToFileURL(join(d, "pipeline/lib/vocab.generated.mjs")).href);
  assert.deepEqual(Object.keys(gen.VOCAB), reg.axes.map((a) => a.name));
  for (const a of reg.axes) assert.deepEqual([...gen.VOCAB[a.name]], a.values.map((v) => v.code));
  assert.deepEqual([...gen.CANONICAL_FIELDS], reg.canonicalFields);
  const ctx = readFileSync(join(d, "CONTEXT.md"), "utf8");
  assert.deepEqual(ngoaiMoc(ctx), ngoaiMoc(CONTEXT_THAT), "CONTEXT.md đổi ngoài hai mốc");
  const khoi = ctx.slice(ctx.indexOf(BEGIN), ctx.indexOf(END));
  for (const a of reg.axes) {
    assert.ok(khoi.includes(a.term_vi), `khối CONTEXT thiếu ${a.term_vi}`);
    for (const v of a.values) assert.ok(khoi.includes(v.label_vi), `khối CONTEXT thiếu nhãn ${a.name}.${v.code}`);
  }
  // đối chứng: đổi một nhãn trong sổ → tệp app đổi đúng chuỗi đó
  const d2 = khoTam({ so: dotBien((e) => { e.kind.values[0].label_vi = "Bán ra"; }) });
  assert.equal(chay(d2, "--write").status, 0);
  assert.ok(readFileSync(join(d2, "app/src/lib/vocab.generated.ts"), "utf8").includes('"Bán ra"'));
});

test("VB-AC-2 thiếu mốc VOCAB: --write thoát 1, CONTEXT.md không đổi", () => {
  const ctx = CONTEXT_THAT.replace(BEGIN, "").replace(END, "");
  const d = khoTam({ context: ctx });
  const r = chay(d, "--write");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /thiếu mốc VOCAB/);
  assert.equal(readFileSync(join(d, "CONTEXT.md"), "utf8"), ctx);
});

test("VB-AC-3 --check: sạch thoát 0; sửa tay từng đích hoặc sửa sổ chưa --write thì thoát 1, nêu tệp", () => {
  const d = khoTam();
  assert.equal(chay(d, "--write").status, 0);
  const r0 = chay(d, "--check");
  assert.equal(r0.status, 0, r0.stderr);
  assert.match(r0.stdout, /vocab --check: 5\/5 đích khớp sổ/);
  for (const p of [...DICH_SINH, "CONTEXT.md"]) {
    const f = join(d, p);
    const goc = readFileSync(f, "utf8");
    const sua = p === "CONTEXT.md" ? goc.replace("«Căn hộ»", "«Căn họ»") : goc.replace('"sale"', '"salf"');
    assert.notEqual(sua, goc, `không tìm được chỗ sửa trong ${p}`);
    writeFileSync(f, sua);
    const r = chay(d, "--check");
    assert.equal(r.status, 1, `${p}: --check phải thoát 1`);
    assert.ok(r.stderr.includes(p), `${p}: stderr không nêu tệp: ${r.stderr}`);
    writeFileSync(f, goc);
  }
  writeFileSync(join(d, "pipeline", "mappings.yaml"),
    dotBien((e) => { e.data_level.values.push({ code: "B6", label_vi: "Thử" }); }));
  const r5 = chay(d, "--check");
  assert.equal(r5.status, 1);
  for (const p of [...DICH_SINH, "CONTEXT.md"]) assert.ok(r5.stderr.includes(p), `(5) stderr thiếu ${p}`);
  assert.ok(!existsSync(join(d, "x")));
});

// ---------------------------------------------------------------------------------------------------------------------
// PB7 (data-api-tin-hien-thi) — nguon_khong_hien_thi: một chỗ viết danh sách nguồn ẩn, bốn đích mã mang SOURCE_HIDDEN.
const DICH_NGUON_AN = [...DICH_SINH, "data-api/src/contract/vocab.generated.ts"];
const doiNguonAn = (fn) => { const doc = YAML.parse(SO_THAT); fn(doc); return YAML.stringify(doc); };

test("PB7-VB nguồn ẩn: sổ thật S02, S08 có căn cứ; bốn đích mang SOURCE_HIDDEN; sửa tay đích hay sổ chưa --write thì --check đỏ", () => {
  const reg = loadRegister(SO_THAT);
  assert.deepEqual(reg.sourceHidden.map((x) => x.code), ["S02", "S08"]);
  const d = khoTam();
  assert.equal(chay(d, "--write").status, 0);
  for (const p of DICH_NGUON_AN) {
    assert.match(readFileSync(join(d, p), "utf8"), /export const SOURCE_HIDDEN = (Object\.freeze\()?\["S02", "S08"\]/, `${p} thiếu SOURCE_HIDDEN khớp sổ`);
  }
  // sửa tay từng đích → --check nêu đúng tệp
  for (const p of DICH_NGUON_AN) {
    const f = join(d, p);
    const goc = readFileSync(f, "utf8");
    writeFileSync(f, goc.replace('["S02", "S08"]', '["S02"]'));
    const r = chay(d, "--check");
    assert.equal(r.status, 1, `${p}: --check phải thoát 1`);
    assert.ok(r.stderr.includes(p), `${p}: stderr không nêu tệp`);
    writeFileSync(f, goc);
  }
  // sổ thêm nguồn mà chưa --write → bốn đích mã lệch
  writeFileSync(join(d, "pipeline", "mappings.yaml"), doiNguonAn((doc) => doc.nguon_khong_hien_thi.push({ code: "S06", can_cu: "thử" })));
  const r = chay(d, "--check");
  assert.equal(r.status, 1);
  for (const p of DICH_NGUON_AN) assert.ok(r.stderr.includes(p), `sổ đổi: stderr thiếu ${p}`);
});

test("PB7-VB nguồn ẩn: mục thiếu căn cứ, mã sai khuôn, mã trùng → sổ ném có tên", () => {
  for (const [fn, mau] of [
    [(doc) => { delete doc.nguon_khong_hien_thi[0].can_cu; }, /PB7 nguồn ẩn thiếu căn cứ/],
    [(doc) => { doc.nguon_khong_hien_thi[0].code = "s02"; }, /code phải là mã nguồn/],
    [(doc) => { doc.nguon_khong_hien_thi.push({ ...doc.nguon_khong_hien_thi[0] }); }, /mã trùng/],
  ]) {
    assert.throws(() => validateRegister(loadRegister(doiNguonAn(fn))), (e) => e instanceof VocabError && mau.test(e.message));
  }
  validateRegister(loadRegister(SO_THAT)); // đối chứng: sổ thật không ném
});

// ---------------------------------------------------------------------------------------------------------------------
// VB-AC-9 — khoá tên trường FIELD_TARGET (G3) theo canonical.fields của mappings.yaml. Khuôn đọc: khoá cấp một là mã
// nguồn S0x, dưới đó `fields:` là danh sách mục có `canonical`. Tệp thật của ZCode chưa có (revisit trong sổ).
import { readdirSync, statSync } from "node:fs";

function bamCay(dir) {
  const h = createHash("sha256");
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== "dist") walk(p); }
      else h.update(`${p}:${statSync(p).size}:${statSync(p).mtimeMs}`);
    }
  };
  walk(dir);
  return h.digest("hex");
}

test("VB-AC-9 --check-field-targets: khớp 0 · tên ngoài sổ 1 · tệp vắng 0 · khuôn lạ 1 · không ghi collector/", () => {
  const reg = loadRegister(SO_THAT);
  const d = mkdtempSync(join(tmpdir(), "vocab-ft-"));
  const tep = join(d, "field-targets.yaml");
  const muc = (c) => ({ canonical: c, raw_path: "$.x", ceiling: 1, target: 0.8, weight: 1 });
  const hop = { S03: { fields: reg.canonicalFields.slice(0, 6).map(muc) }, S06: { fields: reg.canonicalFields.slice(6, 12).map(muc) } };
  const truoc = bamCay(join(ROOT, "collector"));

  writeFileSync(tep, YAML.stringify(hop));
  const ra = chay(ROOT, "--check-field-targets", tep);
  assert.equal(ra.status, 0, ra.stderr);

  const sai = structuredClone(hop);
  sai.S03.fields.push(muc("gia_khoang"));
  writeFileSync(tep, YAML.stringify(sai));
  const rb = chay(ROOT, "--check-field-targets", tep);
  assert.equal(rb.status, 1);
  assert.ok(rb.stderr.includes("S03") && rb.stderr.includes("gia_khoang"), rb.stderr);

  const rc = chay(ROOT, "--check-field-targets", join(d, "khong-co.yaml"));
  assert.equal(rc.status, 0);
  assert.match(rc.stdout, /chưa có tệp/);

  for (const la of [{ nguon: { S03: hop.S03 } }, { S03: { muc_tieu: [{ cot: "price_vnd" }] } }]) {
    writeFileSync(tep, YAML.stringify(la));
    const re = chay(ROOT, "--check-field-targets", tep);
    assert.equal(re.status, 1, `khuôn lạ phải thoát 1: ${JSON.stringify(la).slice(0, 40)}`);
    assert.match(re.stderr, /không nhận khuôn/);
  }
  assert.equal(bamCay(join(ROOT, "collector")), truoc, "lệnh đã ghi vào collector/");
});

// ---- truong-nhan-s03-081 AC-8: năm trục nhãn mới tra RESO DD 2.1 ----
// Danh sách lookup chép từ research-local/reso/dd-2.1.json (bản ghim 23/10): Furnished 4, View 38, RentIncludes 13.
const DD21 = {
  Furnished: ["Furnished", "Negotiable", "Partially", "Unfurnished"],
  View: ["Bay", "Beach", "Bridges", "Canal", "Canyon", "City", "CityLights", "CreekStream", "Desert", "Downtown", "Forest", "Garden",
    "GolfCourse", "Hills", "Lake", "Marina", "Meadow", "Mountains", "Neighborhood", "None", "Ocean", "Orchard", "Other", "Panoramic",
    "ParkGreenbelt", "Pasture", "Pond", "Pool", "Ridge", "River", "Rural", "SeeRemarks", "Skyline", "Territorial", "TreesWoods", "Valley",
    "Vineyard", "Water"],
  RentIncludes: ["AllUtilities", "CableTv", "Electricity", "Gardener", "Gas", "Internet", "Management", "None", "Other", "SeeRemarks",
    "Sewer", "TrashCollection", "Water"],
};
const DIRECTION_FACES = ["East", "North", "Northeast", "Northwest", "South", "Southeast", "Southwest", "West"];
const TRUC_RESO = { furnished: "Furnished", view: "View", rent_includes: "RentIncludes" };

/** Nhánh Hỏi-2 người chọn ở Cổng Phạm vi: dòng sổ gate1 mới nhất mang «Hỏi-2». */
function nhanhHuong() {
  const so = readFileSync(join(PIPE, "..", "_acceptance", "truong-nhan-s03-081", "decisions.jsonl"), "utf8").trim().split("\n")
    .flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } })
    .filter((d) => d.stage === "gate1" && /^Hỏi-2:/.test(d.decision ?? ""));
  const d = so.at(-1)?.decision ?? "";
  return /ban công/.test(d) ? "ban-cong" : "cua";
}

/** Lỗi của năm trục theo AC-8; mảng rỗng là đạt. */
function kiemTrucNhan(doc, nhanh) {
  const loi = [];
  const e = doc.enums ?? {};
  for (const [truc, dd] of Object.entries(TRUC_RESO)) {
    const a = e[truc];
    if (!a || a.dd_field !== dd) { loi.push(`DD FIELD SAI ${truc}`); continue; }
    for (const v of a.values ?? []) if (!DD21[dd].includes(v.dd_lookup)) loi.push(`DD LOOKUP KHONG CO TRONG RESO ${truc}.${v.code}`);
  }
  const pb = e.price_basis;
  if (!pb || pb.local !== true || pb.dd_field !== null || !pb.rationale || !pb.checked_on || pb.alias !== "ListingAgreement.Net")
    loi.push("PRICE BASIS THIEU DIEU KIEN EXTENSION");
  const h = e.direction_faces;
  if (nhanh === "ban-cong") {
    if (h?.dd_field) loi.push("HUONG LECH NGHIA RESO");
    if (!(h?.local === true && h.rationale && h.checked_on && h.alias === "DirectionFaces")) loi.push("HUONG THIEU DIEU KIEN EXTENSION");
  } else if (h?.dd_field !== "DirectionFaces") loi.push("HUONG PHAI LA DirectionFaces");
  const maHuong = (h?.values ?? []).map((v) => v.code).sort();
  const maRESO = DIRECTION_FACES.map((x) => x.toLowerCase()).sort();
  if (JSON.stringify(maHuong) !== JSON.stringify(maRESO)) loi.push("HUONG KHONG DUNG TAM MA");
  return loi;
}

test("TN081-AC-8 năm trục nhãn mới khớp RESO DD 2.1 và nhánh Hỏi-2", () => {
  assert.equal(DD21.Furnished.length, 4);
  assert.equal(DD21.View.length, 38);
  assert.equal(DD21.RentIncludes.length, 13);
  const doc = YAML.parse(SO_THAT);
  const nhanh = nhanhHuong();
  assert.equal(nhanh, "ban-cong", "Hỏi-2 của GN1 chọn hướng ban công cho căn hộ");
  assert.deepEqual(kiemTrucNhan(doc, nhanh), []);
  validateRegister(loadRegister(SO_THAT));
  // Chiều đỏ trên cùng sổ.
  const sai = structuredClone(doc);
  sai.enums.view.values[0].dd_lookup = "Seaview";
  assert.ok(kiemTrucNhan(sai, nhanh).some((m) => m.startsWith("DD LOOKUP KHONG CO TRONG RESO")), "DD LOOKUP KHONG CO TRONG RESO");
  const lech = structuredClone(doc);
  lech.enums.direction_faces.dd_field = "DirectionFaces";
  assert.ok(kiemTrucNhan(lech, "ban-cong").includes("HUONG LECH NGHIA RESO"), "HUONG LECH NGHIA RESO");
  const thieu = structuredClone(doc);
  delete thieu.enums.price_basis.alias;
  assert.ok(kiemTrucNhan(thieu, nhanh).includes("PRICE BASIS THIEU DIEU KIEN EXTENSION"), "PRICE BASIS THIEU DIEU KIEN EXTENSION");
});

test("GC2-AC-9 trục living_area_source: field DD LivingAreaSource, lookup Estimated, không extension", async () => {
  const { readFileSync } = await import("node:fs");
  const yaml = (await import("yaml")).default;
  const so = yaml.parse(readFileSync(new URL("../mappings.yaml", import.meta.url), "utf8"));
  const a = so.enums.living_area_source;
  assert.ok(a, "sổ thiếu trục living_area_source");
  assert.ok(!so.enums.area_source, "còn trục area_source — tên phải theo field DD (living_area_source)");
  assert.equal(a.dd_field, "LivingAreaSource");
  assert.ok(!a.local, "living_area_source không được khai local (DD có sẵn)");
  assert.deepEqual(a.values.map((v) => [v.code, v.dd_lookup, v.local ?? false]), [["estimated", "Estimated", false]]);
});
