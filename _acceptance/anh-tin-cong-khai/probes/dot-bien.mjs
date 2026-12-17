#!/usr/bin/env node
// dot-bien.mjs — bảng vế × phép đo của anh-tin-cong-khai (vòng 3): mỗi vế một lỗi cấy, ca của vế phải ĐỎ với thông điệp ghim.
// Dựng một bản gương của mã (pipeline/, agent/, db/, tệp DDL cloud, tệp lùi 157) ngoài kho, chạy ca trên mã thật (phải xanh),
// rồi với từng đột biến: sửa đúng một chỗ trong bản gương → chạy ca → trả tệp về nguyên. Không sửa tệp nào của kho.
//
//   node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom thuan            # AC-3, AC-4, AC-5 (bộ soát), AC-6 — không DB
//   bash db/db-thu.sh oneinvest_suite_act --chay node _acceptance/anh-tin-cong-khai/probes/dot-bien.mjs --nhom db
//                                                                                   # AC-1, AC-2, AC-4 (lượt dựng), AC-5, AC-7 — DB của riêng lượt
//   thêm `--chi <mã>[,<mã>…]` để chạy vài đột biến (mã ở cột đầu bảng DB dưới).
// Thoát 0 = mọi ca xanh trên mã thật và mọi đột biến đỏ đúng thông điệp; 1 = có đột biến lọt hay ca thật đỏ; 2 = sai cách gọi.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const GOC = path.join(import.meta.dirname, "../../..");
const thamSo = (ten) => { const i = process.argv.indexOf(ten); return i > 0 ? process.argv[i + 1] : undefined; };
const NHOM = thamSo("--nhom");
const CHI = thamSo("--chi");
if (!["thuan", "db"].includes(NHOM ?? "")) { console.error("dùng: dot-bien.mjs --nhom thuan|db [--chi <mã>]"); process.exit(2); }
if (NHOM === "db" && !/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) {
  console.error("dot-bien --nhom db: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_* (chạy dưới db/db-thu.sh … --chay)"); process.exit(2);
}

/** Bộ chạy: [cwd tương đối trong gương, đối số node, cần DB]. */
const BO_CHAY = {
  lib: [".", ["--test", "pipeline/lib/anh-cong-khai.test.mjs"]],
  agent: ["agent", ["--import", "tsx", "--test", "tests/cong-anh.test.ts"]],
  sync: [".", ["--test", "--test-name-pattern=^ACT-AC-6 ", "pipeline/sync-cloud.test.mjs"]],
  itest: [".", ["--test", "--test-concurrency=1", "pipeline/scripts/anh-cong-khai.itest.mjs"]],
};
const LIB = "pipeline/lib/anh-cong-khai.mjs", MAIN = "pipeline/anh-cong-khai.mjs", DO = "pipeline/scripts/do-anh-cong-khai.mjs";
const MIG = "db/migrations/157_media_public.sql", LUI = "_acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql";
const GRANT = "docs/ops/cloud-grant-2026-12-02-media-public-sync-swap.sql";
const MIG163 = "db/migrations/163_media_anh_kiem_bo_khoa_ngoai.sql", LUI163 = "_acceptance/anh-tin-cong-khai/ap-may-thu/163-lui.sql";
const DDL = "docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql", SYNC = "pipeline/sync-cloud.mjs", DAY = "pipeline/lib/day-anh.mjs";
const CONG = "agent/src/agents/cong-anh.ts";

/** [mã, AC, vế hợp đồng, tệp, chuỗi tìm (null = nối cuối tệp), chuỗi thay, bộ chạy, mẫu tên ca, thông điệp ghim]. */
const DOT_BIEN = [
  // ---- nhóm thuần
  ["T1", "AC-3", "không còn khối EXIF/XMP/ICC", LIB, ".rotate()", ".rotate().keepMetadata()", "lib", "^ACT-AC-3 ", /ACT-AC-3: .*GPS còn/],
  ["T2", "AC-3", "WebP cạnh dài 480 px đúng tỉ lệ", LIB, "export const CANH_DAI = 480;", "export const CANH_DAI = 640;", "lib", "^ACT-AC-3 ", /ACT-AC-3: .*cần 480x360/],
  ["T3", "AC-3", "ảnh nhỏ → qua_nho", LIB, "if (Math.min(rong, cao) < CANH_NGAN_MIN) return { loi: KET_QUA.qua_nho };", "", "lib", "^ACT-AC-3 ", /150x150: .*cần qua_nho/],
  ["T4", "AC-3", "tên tệp 1.000 lần không trùng", LIB, 'export const tenTep = () => `${randomBytes(16).toString("base64url")}.webp`;',
    'export const tenTep = () => `${createHash("sha256").update("k").digest("base64url").slice(0, 22)}.webp`;', "lib", "^ACT-AC-3 ", /ACT-AC-3: tên tệp trùng/],
  ["T5", "AC-4", "lo_nguon không công khai", LIB, "  if (tra.lo_nguon) return dong(KET_QUA.lo_nguon, tra);\n", "", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*lo_nguon/],
  ["T6", "AC-4", "lỗi mạng → loi_model, đóng khi lỗi", LIB, "} catch {\n    return dong(KET_QUA.loi_model, null, CAN_CU_LOI.goi_loi);", "} catch {\n    return dong(KET_QUA.cong_khai);", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*loi_model/],
  ["T7", "AC-4", "thân gửi chỉ ảnh + câu cố định (phía pipeline)", LIB, "goiModel({ model, cau_hoi: CAU_HOI_CONG,", 'goiModel({ model, chu_bai: "x", cau_hoi: CAU_HOI_CONG,', "lib", "^ACT-AC-4 ", /ACT-AC-4: thân gửi có khoá lạ/],
  ["T8", "AC-4", "model ngoài ba model bị từ chối trước khi gọi (pipeline)", LIB, "if (!MODEL_DUOC_PHEP.includes(model)) throw", "if (false) throw", "lib", "^ACT-AC-4 ", /ACT-AC-4: model lạ (vẫn được gọi|không bị từ chối)/],
  ["T9", "AC-4", "thân gửi chỉ một tin người dùng (phía agent)", CONG, 'messages: [{ role: "user",', 'system: "chữ bài thêm", messages: [{ role: "user",', "agent", "^ACT-AC-4 ", /ACT-AC-4: thân có tin ngoài một tin người dùng/],
  ["T10", "AC-4", "ảnh gửi đi là ảnh thu nhỏ (phía agent)", CONG, 'Buffer.from(than.anh_webp_base64, "base64")', 'Buffer.from(than.anh_webp_base64, "base64").subarray(1)', "agent", "^ACT-AC-4 ", /ACT-AC-4: ảnh gửi đi khác ảnh thu nhỏ/],
  ["T11", "AC-4", "model ngoài ba model bị từ chối trước khi gọi (agent)", CONG, "if (!(MODEL_CONG as readonly string[]).includes(than.model)) throw", "if (false) throw", "agent", "^ACT-AC-4 ", /ACT-AC-4: model lạ (vẫn được gọi|không bị từ chối)/],
  ["T12", "AC-5", "khoá khác media.media_key (bộ soát)", LIB, '  suy("media.media_key", [media_key]);\n', "", "lib", "^ACT-AC-5 ", /ACT-AC-5: .*media\.media_key/],
  ["T13", "AC-5", "khoá khác băm sha256/md5 của media_url (bộ soát)", LIB, '["sha256", "sha1", "md5"]', '["sha1"]', "lib", "^ACT-AC-5 ", /ACT-AC-5: .*media\.media_url/],
  ["T14", "AC-5", "khoá khác noi_dung_sha256 (bộ soát)", LIB, "if (noi_dung_sha256) suy(", "if (false) suy(", "lib", "^ACT-AC-5 ", /ACT-AC-5: .*noi_dung_sha256/],
  ["T15", "AC-6", "media_anh_kiem không lên (chiều đỏ FILL)", SYNC, '  "media_public", // AC1 (157)', '  "media_public", "media_anh_kiem", // AC1 (157)', "sync", "", /(FILL chứa bảng cấm lên cloud: media_anh_kiem|ACT-AC-6: media_anh_kiem trong FILL)/],
  ["T16", "AC-6", "media_public lên cloud", SYNC, '  "media_public", // AC1 (157)', "  // AC1 (157)", "sync", "", /ACT-AC-6: FILL thiếu media_public/],
  ["T17", "AC-6", "DDL cloud đủ bảy cột + created_at, không URL", DDL, "  image_height            integer", "  media_url               text,\n  image_height            integer", "sync", "", /ACT-AC-6: (cột media_public trên cloud khác|DDL cloud nhắc URL)/],
  ["T18", "AC-6", "catch-up chỉ tạo media_public", DDL, null, "\nCREATE INDEX IF NOT EXISTS media_public_x ON media_public (object_key);\n", "sync", "", /ACT-AC-6: tệp catch-up phải có đúng hai câu/],
  ["T19", "AC-3", "tệp hỏng → loi_doc", LIB, "  } catch {\n    return { loi: KET_QUA.loi_doc };\n  }\n  const xoay", "  } catch {\n    return { loi: KET_QUA.qua_nho };\n  }\n  const xoay", "lib", "^ACT-AC-3 ", /tệp hỏng: .*cần loi_doc/],
  ["T20", "AC-4", "giay_to không công khai, thắng lo_nguon", LIB, "  if (tra.giay_to) return dong(KET_QUA.giay_to, tra);\n", "", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*cần giay_to/],
  ["T21", "AC-4", "trả sai khuôn → loi_model", LIB, "  if (!khuon) return dong(KET_QUA.loi_model, null, CAN_CU_LOI.sai_khuon);\n", "", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*cần loi_model/],
  ["T22", "AC-4", "sai khuôn: cờ phải là boolean thật", LIB, ' && typeof t.giay_to === "boolean" && typeof t.lo_nguon === "boolean"', "", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*sai khuôn: (rỗng|thiếu lo_nguon|cờ là chuỗi): cong_khai, cần loi_model/],
  ["T23", "AC-4", "sai khuôn: khoá lạ", LIB, '&& Object.keys(t).every((k) => [KET_QUA.giay_to, KET_QUA.lo_nguon, "quote"].includes(k))', "&& true", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*sai khuôn: khoá lạ: cong_khai, cần loi_model/],
  ["T24", "AC-4", "sai khuôn: thiếu quote (dòng kiểm phải có quote)", LIB, '&& typeof t.quote === "string"\n    && (t.quote.trim() !== "" || quoteRongHopLe(t))', '&& (t.quote === undefined || typeof t.quote === "string")', "lib", "^ACT-AC-4 ", /ACT-AC-4: .*sai khuôn: thiếu quote: cong_khai, cần loi_model/],
  ["T25", "AC-6", "sync gửi đủ bảy cột + created_at của media_public", SYNC, "export const SOURCE_EXCLUDE = {\n", 'export const SOURCE_EXCLUDE = {\n  media_public: ["object_key"],\n', "sync", "", /ACT-AC-6: sync gửi cột media_public khác/],
  ["T26", "AC-3", "không còn khối XMP", LIB, ".rotate()", ".rotate().keepXmp()", "lib", "^ACT-AC-3 ", /ACT-AC-3: .*XMP còn/],
  ["T27", "AC-4", "đúng ba model được phép (pipeline)", LIB, 'Object.freeze(["haiku", "deepseek", "glm"])', 'Object.freeze(["haiku", "deepseek", "glm", "gpt-4o"])', "lib", "^ACT-AC-4 ", /ACT-AC-4: danh sách model được phép khác đúng ba model/],
  ["T28", "AC-4", "đúng ba model được phép (agent)", CONG, 'export const MODEL_CONG = ["haiku", "deepseek", "glm"] as const;', 'export const MODEL_CONG = ["haiku", "deepseek", "glm", "sonnet"] as const;', "agent", "^ACT-AC-4 ", /ACT-AC-4: danh sách model của agent khác đúng ba model/],
  ["T29", "AC-4", "mỗi tên model trỏ đúng mã model (agent)", CONG, 'haiku: "gateway:anthropic/claude-haiku-5.5"', 'haiku: "gateway:anthropic/claude-sonnet-5.5"', "agent", "^ACT-AC-4 ", /ACT-AC-4: mã model của ba tên khác/],
  ["T30", "AC-6", "ràng buộc media_public trên cloud y hệt 157", DDL, " CONSTRAINT media_public_ma_nguon CHECK (originating_system_name ~ '^S[0-9]{2}$')", "", "sync", "", /ACT-AC-6: ràng buộc media_public trên cloud khác 157/],
  ["T31", "AC-4", "model thật nhận ảnh (DeepSeek, GLM) đúng mã gateway", CONG, 'return gw(m === "deepseek" ? DEEPSEEK_MODEL : GLM_MODEL);', 'return gw("openai/gpt-5");', "agent", "^ACT-AC-4 ", /ACT-AC-4: model thật nhận ảnh khác ba model đã ghim/],
  ["T32", "AC-4", "model thật nhận ảnh (Haiku) đúng mã gateway", CONG, 'if (m === "haiku") return getModel("haiku");', 'if (m === "haiku") return createGateway({})("anthropic/claude-sonnet-5.5");', "agent", "^ACT-AC-4 ", /ACT-AC-4: model thật nhận ảnh khác ba model đã ghim/],
  ["T33", "AC-5", "đích supabase tải lên lỗi thì day ném", DAY, "if (!r.ok) throw", "if (false) throw", "lib", "^ACT-AC-5 đích supabase: tải lên", /ACT-AC-5: supabase trả 500 mà day không ném/],
  ["T34", "AC-5", "đích supabase đòi đủ ba biến (thiếu riêng SUPABASE_URL)", DAY, '["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_BUCKET_ANH"]', '["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_BUCKET_ANH"]', "lib", "^ACT-AC-5 đích supabase thiếu riêng", /ACT-AC-5: (danh sách biến của đích supabase khác|thiếu SUPABASE_URL mà)/],
  ["T35", "AC-4", "sai khuôn ném (null) cũng thành loi_model — phép kiểm khuôn bọc try", LIB, "  let khuon;\n  try { khuon = dungKhuon(tra); } catch { khuon = false; }", "  const khuon = dungKhuon(tra);", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*sai khuôn: null: kiemCong ném/],
  ["T36", "AC-4", "dòng loi_model có quote căn cứ, đúng loại lỗi", LIB, "return dong(KET_QUA.loi_model, null, CAN_CU_LOI.goi_loi);", "return dong(KET_QUA.loi_model);", "lib", "^ACT-AC-4 ", /ACT-AC-4: .*lỗi mạng: thiếu quote/],
  ["T37", "AC-7", "lệnh đo in mỗi cột đúng số theo đầu bảng", DO, "${r.da_xet} | ${r.cong_khai}", "${r.cong_khai} | ${r.da_xet}", "lib", "^ACT-AC-7 dòng in", /ACT-AC-7: dòng in lệch đầu bảng — đã xét: 3/],
  ["T38", "AC-8", "trang soát hiện mọi ảnh đã xét bị loại của tin, không chỉ ảnh cuối", "pipeline/lib/anh-cong-khai-mau.mjs", "for (const a of (m.anh ?? []).filter((x) => x.ket_qua !== \"cong_khai\"))", "for (const a of (m.anh ?? []).filter((x) => x.ket_qua !== \"cong_khai\").slice(-1))", "lib", "^ACT-AC-8 trang soát", /ACT-AC-8: ảnh loại trên trang: giay_to,lo_nguon/],
  ["T39", "AC-4", "lệnh dựng từ chối model ngoài ba model trước khi chạm DB", MAIN, "  if (!MODEL_DUOC_PHEP.includes(o.model)) throw", "  if (false) throw", "lib", "^ACT-AC-4 lệnh dựng từ chối", /ACT-AC-4: lệnh dựng nhận model ngoài trước khi chạm DB — chạm DB/],
  ["T40", "Ngoài-2", "DDL cloud thu quyền anon, authenticated của media_public", DDL, "REVOKE ALL ON media_public FROM anon, authenticated;", "", "sync", "", /ACT-AC-6: tệp catch-up phải có đúng hai câu/],
  ["T41", "Ngoài-2", "tệp quyền cấp sync_swap trên media_public", GRANT, "GRANT SELECT, INSERT, DELETE ON media_public TO sync_swap;", "GRANT SELECT ON media_public TO sync_swap;", "sync", "", /ACT-AC-6: thiếu quyền sync_swap trên media_public/],
  ["T42", "Ngoài-3", "media_public chỉ lên cùng tin sống", SYNC, '  media_public: ["resource_record_key", "sale_offers", "offer_id"],\n', "", "sync", "", /ACT-AC-6: media_public không lọc theo tin sống/],
  // ---- nhóm DB
  ["D1", "AC-1", "CHECK object_key từ chối / : .. ?", MIG, "object_key ~ '^[A-Za-z0-9_-]{8,128}", "object_key ~ '^[A-Za-z0-9_/:.?-]{8,128}", "itest", "^ACT-AC-1 ", /✖ ACT-AC-1 CHECK từ chối/],
  ["D2", "AC-1", "CHECK mã nguồn ^S[0-9]{2}$", MIG, "originating_system_name ~ '^S[0-9]{2}$'", "originating_system_name ~ '^.+$'", "itest", "^ACT-AC-1 ", /✖ ACT-AC-1 CHECK từ chối/],
  ["D3", "AC-1", "áp lần hai không đổi gì", MIG, "CREATE TABLE IF NOT EXISTS media_public", "CREATE TABLE media_public", "itest", "^ACT-AC-1 ", /✖ ACT-AC-1 áp hai lần/],
  ["D4", "AC-1", "tệp lùi về đúng schema trước", LUI, "DROP TABLE IF EXISTS media_anh_kiem;", "", "itest", "^ACT-AC-1 ", /✖ ACT-AC-1 tệp lùi/],
  ["D5", "AC-2", "xét tối đa 3 ảnh mỗi tin", MAIN, "export const TRAN_ANH_MOI_TIN = 3;", "export const TRAN_ANH_MOI_TIN = 4;", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*ảnh thứ tư không được xét/],
  ["D6", "AC-2", "đường ngoài gốc kho thô bị từ chối", MAIN, "if (that !== gocThat && !that.startsWith(gocThat + sep)) return null;", "", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*đường ra ngoài gốc kho bị từ chối/],
  ["D7", "AC-2", "ảnh trùng nội dung chỉ một lần gọi model", MAIN, "let d = theoSha.get(sha);", "let d = undefined;", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*ảnh trùng nội dung một lần gọi model/],
  ["D8", "AC-2", "bỏ tin nghỉ, đếm theo lý do", MAIN, "WHERE r.retired_at IS NOT NULL", "WHERE r.retired_at IS NULL", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*tin_nghi = 1/],
  ["D9", "AC-2", "tin nghỉ không được xét", MAIN, "       FROM sale_offers o", "       FROM sale_offer_records o", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*tin nghỉ → không xét/],
  ["D10", "AC-4", "thân lượt dựng không chứa khoá tin", MAIN, "{ goiModel: o.goiModel, model: o.model, runId: o.runId }",
    "{ goiModel: (t) => o.goiModel({ ...t, cau_hoi: `${t.cau_hoi} ${a.offer_id}` }), model: o.model, runId: o.runId }", "itest", "^ACT-AC-2 ", /ACT-AC-4 thân gửi model trong lượt dựng/],
  ["D11", "AC-5", "đẩy lỗi → dừng tin, không xét ảnh kế (P1)", MAIN, "catch { dem.day_loi++; loiDay = true; break; }", "catch { dem.day_loi++; loiDay = true; continue; }", "itest", "^ACT-AC-5 tin hai ảnh", /ACT-AC-5: ô sai — .*lượt một: ảnh hai không được xét/],
  ["D12", "AC-5", "ghi dòng sau khi đẩy thành công", MAIN, "catch { dem.day_loi++; loiDay = true; break; }", "catch { dem.day_loi++; }", "itest", "^ACT-AC-5 năm ảnh", /ACT-AC-5: ô sai — .*ảnh đẩy lỗi không dòng/],
  ["D13", "AC-5", "giay_to/lo_nguon không xét lại (không gọi model, không dùng lại)", LIB, "KET_QUA.giay_to, KET_QUA.lo_nguon, KET_QUA.qua_nho, KET_QUA.loi_doc]", "KET_QUA.qua_nho, KET_QUA.loi_doc]", "itest", "^ACT-AC-5 năm ảnh", /ACT-AC-5: ô sai — .*không xét lại/],
  ["D14", "AC-5", "chiều đỏ: khoá gán từ media.media_key thì nêu tên cột", MAIN, "const suy = soatKhoaCongKhai(khoa,", "const suy = [] || soatKhoaCongKhai(khoa,", "itest", "^ACT-AC-5 chiều đỏ", /ACT-AC-5 chiều đỏ: khoá suy từ media\.media_key vẫn/],
  ["D15", "AC-5", "khoá công khai ngẫu nhiên, khác media.media_key", MAIN, "const khoa = sinhKhoa(a, sha);", "const khoa = a.media_key;", "itest", "^ACT-AC-5 năm ảnh", /khoá công khai (suy được từ media\.media_key|không phải 22 ký tự)/],
  ["D16", "AC-5", "đích supabase thiếu biến: không in giá trị", DAY, 'thiếu biến môi trường ${thieu.join(", ")}`', 'thiếu biến môi trường ${thieu.join(", ")} (${env.SUPABASE_URL})`', "itest", "^ACT-AC-5 (lệnh dựng )?đích supabase", /ACT-AC-5: (đầu ra in giá trị biến|thông điệp in giá trị biến)/],
  ["D17", "AC-7", "số công khai bằng câu đếm độc lập", DO, "count(*) FILTER (WHERE EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = o.offer_id))::int AS cong_khai", "count(*)::int AS cong_khai", "itest", "^ACT-AC-7 ", /ACT-AC-7: .*cong_khai: lệnh/],
  ["D18", "AC-7", "bộ quét bắt nhãn host", DO, "if (n.length >= NHAN_MIN) ra.add(n);", "if (n.length >= NHAN_MIN) void n;", "itest", "^ACT-AC-7 ", /ACT-AC-7: .*nhãn host rút được/],
  ["D19", "AC-7", "quét mọi cột chuỗi của media_public", DO, "[p.object_key, p.media_key, p.resource_record_key]", "[p.object_key, p.media_key]", "itest", "^ACT-AC-7 ", /ACT-AC-7: .*resource_record_key → bộ quét đếm 3/],
  ["D22", "AC-1", "UNIQUE (nguồn, tin, thứ tự)", MIG, "  CONSTRAINT media_public_mot_anh UNIQUE (originating_system_name, resource_record_key, media_order)", "  CONSTRAINT media_public_mot_anh CHECK (true)", "itest", "^ACT-AC-1 ", /ACT-AC-1: UNIQUE \(nguồn, tin, thứ tự\) không chặn/],
  ["D23", "AC-1", "CHECK ket_qua đủ sáu giá trị", MIG, "'loi_model', 'qua_nho'))", "'loi_model'))", "itest", "^ACT-AC-1 ", /✖ ACT-AC-1 CHECK từ chối/],
  ["D24", "AC-2", "lấy ảnh media_order nhỏ nhất qua cổng", MAIN, "ORDER BY o.offer_id, m.media_order, m.media_key", "ORDER BY o.offer_id, m.media_order DESC, m.media_key", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*bốn ảnh, ba đầu bị loại/],
  ["D25", "AC-2", "tin không tệp đếm theo lý do", MAIN, "if (!coTep && !coNgoaiGoc) dem.khong_tep++;", "", "itest", "^ACT-AC-2 ", /ACT-AC-2: ô sai — .*khong_tep = 1/],
  ["D26", "AC-4", "dòng kiểm có model, run_id, quote", MAIN, "d.quote ?? null, d.model ?? null", "null, d.model ?? null", "itest", "^ACT-AC-5 năm ảnh", /ACT-AC-5: ô sai — .*dòng kiểm có model, run_id, quote/],
  ["D27", "AC-5", "ảnh loi_model lượt một được xét lại", LIB, "KET_QUA.qua_nho, KET_QUA.loi_doc]", "KET_QUA.qua_nho, KET_QUA.loi_doc, KET_QUA.loi_model]", "itest", "^ACT-AC-5 năm ảnh", /ACT-AC-5: ô sai — .*loi_model → xét lại/],
  ["D28", "AC-5", "lượt ba không đẩy, không thêm dòng", MAIN, "        AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = o.offer_id)\n", "", "itest", "^ACT-AC-5 năm ảnh", /(ACT-AC-5: ô sai — .*lượt ba không đẩy|media_public_mot_anh|duplicate key)/],
  ["D29", "AC-7", "lệnh đo không in host", DO, "co_trung_binh_kb: n ? co / n / 1024 : null,", "co_trung_binh_kb: n ? co / n / 1024 : null, mau_host: [...hosts][0],", "itest", "^ACT-AC-7 ", /ACT-AC-7: .*đầu ra đo không chứa host/],
  ["D30", "AC-5", "qua_nho không đọc lại ở lượt sau", LIB, "KET_QUA.lo_nguon, KET_QUA.qua_nho, KET_QUA.loi_doc]", "KET_QUA.lo_nguon, KET_QUA.loi_doc]", "itest", "^ACT-AC-5 năm ảnh", /act-nho \(qua_nho\) → dòng kiểm giữ run_id lượt một/],
  ["D31", "AC-5", "lỗi model dừng tin, lượt sau xét lại đúng ảnh đầu", MAIN, "if (d.ket_qua === KET_QUA.loi_model) { dem.loi_model++; loiTam = true; break; }", "if (d.ket_qua === KET_QUA.loi_model) { dem.loi_model++; continue; }", "itest", "^ACT-AC-5 tin hai ảnh, ảnh đầu lỗi model", /ACT-AC-5: ô sai — .*lượt một: không dòng media_public/],
  ["D32", "AC-2", "tệp không đọc được → loi_doc, lượt chạy tiếp", MAIN, "try { buf = readFileSync(duong.tep); } catch { await ghiKiem(a.media_key, null, { ket_qua: KET_QUA.loi_doc }); dem.loi_doc++; continue; }", "buf = readFileSync(duong.tep);", "itest", "^ACT-AC-2 tệp có mà không đọc được", /ACT-AC-2: tệp không đọc được làm hỏng cả lượt/],
  ["D33", "AC-3", "tên tệp lệnh dựng ghi không suy từ sha nội dung", MAIN, "        objectKey = tenTep();", "        objectKey = `${sha}.webp`;", "itest", "^ACT-AC-5 năm ảnh", /tên tệp .*22 ký tự \+ \.webp/],
  ["D34", "AC-3", "tên tệp lệnh dựng ghi không suy từ media_key", MAIN, "        objectKey = tenTep();", "        objectKey = `${a.media_key}.webp`;", "itest", "^ACT-AC-5 năm ảnh", /tên tệp .*22 ký tự \+ \.webp/],
  ["D35", "AC-1", "tệp lùi xoá dòng ref_lookup của 157", LUI, "DELETE FROM ref_lookup WHERE lookup_name = 'media_check_result';\n", "", "itest", "^ACT-AC-1 tệp lùi", /ACT-AC-1: dòng ref_lookup\/ref_field_lookup của 157 còn sau lùi/],
  ["D36", "AC-7", "lệnh đo in ô S06", DO, "FROM sale_offers o WHERE o.source IN ('S03', 'S06') AND ($1", "FROM sale_offers o WHERE o.source IN ('S03') AND ($1", "itest", "^ACT-AC-7 ", /ô S06\|sale vắng/],
  ["D37", "AC-7", "lý do loại tách theo kind", DO, "x.source === r.source && x.kind === r.kind", "x.source === r.source", "itest", "^ACT-AC-7 ", /S03\|(sale|rent_lt) ly_do: lệnh/],
  ["D38", "AC-2", "lệnh dựng xét tin S06", MAIN, "      WHERE o.source = ANY ($1::text[]) AND ($2::text[] IS NULL", "      WHERE o.source = ANY ($1::text[]) AND o.source <> 'S06' AND ($2::text[] IS NULL", "itest", "^ACT-AC-7 ", /S06\|sale có số: lệnh false/],
  ["D39", "AC-3", "tệp đẩy lên đích là ảnh thu nhỏ sạch, không phải ảnh gốc", MAIN, "try { await o.dich.day(objectKey, nho.webp); }", "try { await o.dich.day(objectKey, buf); }", "itest", "^ACT-AC-5 năm ảnh", /tệp ở đích .* là WebP thu nhỏ sạch/],
  ["D40", "AC-4", "ảnh gửi model là ảnh thu nhỏ sạch, không phải ảnh gốc", MAIN, "d = await kiemCong(nho.webp, {", "d = await kiemCong(buf, {", "itest", "^ACT-AC-2 chọn ảnh", /ảnh gửi model không phải WebP thu nhỏ sạch/],
  ["D41", "AC-4", "dòng kiểm dùng lại giữ quote", MAIN, "SELECT k.noi_dung_sha256 AS sha, k.ket_qua, k.quote, k.lo_nguon,", "SELECT k.noi_dung_sha256 AS sha, k.ket_qua, k.lo_nguon,", "itest", "^ACT-AC-5 năm ảnh", /dòng kiểm kết luận model \(kể cả dùng lại\) có model, run_id, quote/],
  ["D42", "AC-1", "áp lần hai không đổi dòng ref", MIG, "label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;", "label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = ref_lookup.sort_order + 1;", "itest", "^ACT-AC-1 áp hai lần", /ACT-AC-1: áp lần hai làm đổi dòng ref_lookup/],
  ["D43", "AC-2", "kết luận cũ vẫn tính vào ba lượt ở lượt sau", MAIN, "      daXet++;\n      if (a.ket_qua && KET_LUAN.includes(a.ket_qua)) { dem[a.ket_qua]++; continue; }", "      if (a.ket_qua && KET_LUAN.includes(a.ket_qua)) { dem[a.ket_qua]++; continue; }\n      daXet++;", "itest", "^ACT-AC-5 lượt sau trên tin nhiều ảnh", /lượt hai: act-v vẫn không ảnh/],
  ["D44", "AC-5", "ảnh sau kết luận cũ được đẩy lại ở lượt sau", MAIN, "{ dem[a.ket_qua]++; continue; }", "{ dem[a.ket_qua]++; break; }", "itest", "^ACT-AC-5 lượt sau trên tin nhiều ảnh", /lượt hai: act-w đi qua ảnh 0 giay_to/],
  ["D45", "AC-2", "hết ba lượt không đếm tin công khai ở ảnh thứ ba", MAIN, "if (!xong && !loiDay && !loiTam && daXet >= TRAN_ANH_MOI_TIN)", "if (!loiDay && !loiTam && daXet >= TRAN_ANH_MOI_TIN)", "itest", "^ACT-AC-5 lượt sau trên tin nhiều ảnh", /hết ba lượt chỉ đếm act-v/],
  ["D46", "AC-2", "chọn ảnh theo media_order, không theo khoá ảnh", MAIN, "ORDER BY o.offer_id, m.media_order, m.media_key", "ORDER BY o.offer_id, m.media_key", "itest", "^ACT-AC-2 thứ tự ảnh theo media_order", /ACT-AC-2: ảnh công khai không phải media_order nhỏ nhất/],
  ["D47", "AC-2", "ảnh trùng bị loại chỉ một lần gọi model (ghi nhớ kết luận theo nội dung)", MAIN, "        if (d.ket_qua !== KET_QUA.loi_model) theoSha.set(sha, d);\n", "", "itest", "^ACT-AC-2 ảnh đầu bị loại trước cổng", /ảnh giấy tờ chung hai tin: một lần gọi model/],
  ["D48", "AC-2", "ảnh đầu hỏng hay quá nhỏ thì xét ảnh kế", MAIN, "if (nho.loi) { await ghiKiem(a.media_key, sha, { ket_qua: nho.loi }); dem[nho.loi]++; continue; }", "if (nho.loi) { await ghiKiem(a.media_key, sha, { ket_qua: nho.loi }); dem[nho.loi]++; break; }", "itest", "^ACT-AC-2 ảnh đầu bị loại trước cổng", /act-h[12]: ảnh đầu bị loại trước cổng → công khai ảnh 1/],
  ["D49", "AC-2", "ảnh đầu ngoài gốc thì xét ảnh kế", MAIN, "if (duong === null) { dem.ngoai_goc++; coNgoaiGoc = true; continue; }", "if (duong === null) { dem.ngoai_goc++; coNgoaiGoc = true; break; }", "itest", "^ACT-AC-2 ảnh đầu bị loại trước cổng", /act-h3: ảnh đầu bị loại trước cổng → công khai ảnh 1/],
  ["D50", "AC-7", "bộ quét host quét cả media_key", DO, "[p.object_key, p.media_key, p.resource_record_key]", "[p.object_key, p.resource_record_key]", "itest", "^ACT-AC-7 ", /bộ quét đếm 3/],
  ["D51", "AC-2", "dòng công khai mang mã nguồn của tin, không mã cố định", MAIN, "[khoa, a.source, offerId,", "[khoa, 'S03', offerId,", "itest", "^ACT-AC-7 ", /dòng công khai mang mã nguồn khác nguồn tin: lệnh act-s7 S03≠S06/],
  ["D52", "AC-2", "lệnh dựng chỉ xét tin của nguồn được gọi", MAIN, "WHERE o.source = ANY ($1::text[]) AND", "WHERE $1::text[] IS NOT NULL AND", "itest", "^ACT-AC-2 lệnh dựng chỉ xét nguồn", /ACT-AC-2 lọc nguồn: tin được xét hay công khai: act-n3,act-n5,act-n6/],
  ["D53", "AC-2", "tin nghỉ chỉ đếm của nguồn được gọi", MAIN, "WHERE r.retired_at IS NOT NULL AND r.source = ANY ($1::text[]) AND", "WHERE r.retired_at IS NOT NULL AND $1::text[] IS NOT NULL AND", "itest", "^ACT-AC-2 lệnh dựng chỉ xét nguồn", /tin nghỉ đếm 2, cần 1/],
  ["D54", "AC-4", "dòng loi_model trong DB giữ model", MAIN, "d.quote ?? null, d.model ?? null,", "d.quote ?? null, d.ket_qua === KET_QUA.loi_model ? null : (d.model ?? null),", "itest", "^ACT-AC-5 năm ảnh", /dòng loi_model có model, run_id, quote/],
  ["D55", "AC-2", "khử trùng theo nội dung tệp, không theo đường", MAIN, "const sha = sha256(buf);", "const sha = sha256(Buffer.from(duong.tep));", "itest", "^ACT-AC-2 chọn ảnh", /ảnh trùng nội dung một lần gọi model \(cả bản khác tệp\)/],
  ["D56", "AC-2", "thư mục anh em cùng tiền tố với gốc kho là ngoài gốc", MAIN, "!that.startsWith(gocThat + sep)", "!that.startsWith(gocThat)", "itest", "^ACT-AC-2 chọn ảnh", /đường ra ngoài gốc kho bị từ chối \(kể cả thư mục anh em/],
  ["D57", "AC-1", "CHECK object_key neo cuối «.webp$»", MIG, "{8,128}\\.webp$'", "{8,128}\\.webp'", "itest", "^ACT-AC-1 CHECK", /✖ ACT-AC-1 CHECK từ chối/],
  ["D58", "AC-1", "CHECK mã nguồn neo cuối «$»", MIG, "'^S[0-9]{2}$'", "'^S[0-9]{2}'", "itest", "^ACT-AC-1 CHECK", /✖ ACT-AC-1 CHECK từ chối/],
  ["D59", "AC-2", "tin nghỉ đếm theo tin, không theo ảnh", MAIN, "SELECT count(DISTINCT r.offer_id)::int AS n FROM sale_offer_records r", "SELECT count(*)::int AS n FROM sale_offer_records r", "itest", "^ACT-AC-2 chọn ảnh", /tin nghỉ → đếm theo lý do tin_nghi = 1/],
  ["D60", "Ngoài-1", "163 bỏ khoá ngoại sổ kiểm → media (Ngoài-1)", MIG163, "DROP CONSTRAINT IF EXISTS media_anh_kiem_media_fk;", "DROP CONSTRAINT IF EXISTS media_anh_kiem_khong_co;", "itest", "^ACT-AC-1 ", /ACT-AC-1: xoá dòng media đã có dòng kiểm bị chặn/],
  ["D61", "Ngoài-1", "tệp lùi 163 thêm lại đúng khoá ngoại", LUI163, "ADD CONSTRAINT media_anh_kiem_media_fk FOREIGN KEY (media_key) REFERENCES media (media_key);", "ADD CONSTRAINT media_anh_kiem_media_fk CHECK (true);", "itest", "^ACT-AC-1 163", /ACT-AC-1: dấu lược đồ sau lùi 163 khác sau 157/],
  ["D20", "AC-5", "hai tin chung ảnh trỏ một tệp qua các lượt (theoSha giữ dòng có tệp)", MAIN, "ORDER BY (p.object_key IS NOT NULL)", "ORDER BY (p.object_key IS NULL)", "itest", "^ACT-AC-5 hai tin chung", /ACT-AC-5: ô sai — .*đích chỉ có một tệp/],
  ["D21", "AC-7", "lượt mẫu đo trên đúng tập tin của mẫu (offerIds)", DO, "const ids = offerIds ?? null;", "const ids = null;", "itest", "^ACT-AC-7 ", /ACT-AC-7: .*tin: lệnh/],
];

// ---- bản gương
const guong = mkdtempSync(path.join(tmpdir(), "act-dot-bien-"));
const chep = (rel, { bo = [] } = {}) => {
  mkdirSync(path.dirname(path.join(guong, rel)), { recursive: true });
  cpSync(path.join(GOC, rel), path.join(guong, rel), { recursive: true, filter: (s) => !bo.some((b) => s === path.join(GOC, b)) });
};
chep("pipeline", { bo: ["pipeline/node_modules"] });
chep("agent", { bo: ["agent/node_modules"] });
chep("db");
chep(DDL);
chep(GRANT);
chep(LUI);
chep(LUI163);
for (const m of ["pipeline", "agent"]) {
  const nm = path.join(GOC, m, "node_modules");
  if (existsSync(nm)) symlinkSync(realpathSync(nm), path.join(guong, m, "node_modules"));
}

function chay(bo, mau) {
  const [cwd, args] = BO_CHAY[bo];
  const i = args.indexOf("--test") + 1;
  const cuoi = mau ? [...args.slice(0, i), `--test-name-pattern=${mau}`, ...args.slice(i)] : args;
  const r = spawnSync(process.execPath, cuoi, { cwd: path.join(guong, cwd), env: process.env, encoding: "utf8", timeout: 900_000 });
  return { code: r.status, out: (r.stdout ?? "") + (r.stderr ?? "") };
}
const soCa = (out) => Number(/ℹ pass (\d+)/.exec(out)?.[1] ?? 0) + Number(/ℹ fail (\d+)/.exec(out)?.[1] ?? 0);

const tap = DOT_BIEN.filter((d) => (NHOM === "db" ? d[0].startsWith("D") : d[0].startsWith("T")) && (!CHI || CHI.split(",").includes(d[0])));
if (!tap.length) { console.error(`dot-bien: không có đột biến nào khớp --chi ${CHI}`); process.exit(2); }
let hong = 0;
try {
  // Ca trên mã thật: mỗi (bộ chạy, mẫu) một lần, phải xanh và có ít nhất một ca.
  for (const [bo, mau] of [...new Set(tap.map((d) => `${d[6]}\u0000${d[7]}`))].map((k) => k.split("\u0000"))) {
    const g = chay(bo, mau);
    if (g.code !== 0 || soCa(g.out) === 0) { console.log(`ĐỎ trên mã thật: ${bo} «${mau}» (thoát ${g.code}, ${soCa(g.out)} ca)\n${g.out.slice(-2500)}`); hong++; }
    else console.log(`xanh trên mã thật: ${bo} «${mau || "mọi ca"}» — ${soCa(g.out)} ca`);
  }
  if (hong) process.exit(1);
  for (const [ma, ac, ve, tep, tim, thay, bo, mau, ghim] of tap) {
    const duong = path.join(guong, tep);
    const goc = readFileSync(duong, "utf8");
    if (tim !== null && goc.split(tim).length !== 2) { console.log(`HỎNG ${ma} ${ac} «${ve}»: không thấy đúng một chỗ «${tim.slice(0, 70)}» trong ${tep}`); hong++; continue; }
    writeFileSync(duong, tim === null ? goc + thay : goc.replace(tim, () => thay));
    try {
      const r = chay(bo, mau);
      if (r.code === 0) { console.log(`LỌT ${ma} ${ac} «${ve}»: ca vẫn xanh`); hong++; }
      else if (!ghim.test(r.out)) { console.log(`HỎNG ${ma} ${ac} «${ve}»: đỏ nhưng thiếu thông điệp ghim ${ghim}\n${r.out.slice(-2000)}`); hong++; }
      else console.log(`đỏ đúng ${ma} ${ac} «${ve}»: ${ghim.exec(r.out)[0].slice(0, 160)}`);
    } finally { writeFileSync(duong, goc); }
  }
} finally { rmSync(guong, { recursive: true, force: true }); }
console.log(`${tap.length} đột biến, ${hong ? `${hong} hỏng/lọt` : "mọi đột biến đỏ đúng thông điệp"}`);
process.exit(hong ? 1 : 0);
