// anh-cong-khai-khuon.test.mjs — hồ sơ khuon-tra-loi-cong-anh (AC5) E1, E2: luật quote rỗng của bộ đọc khuôn cổng ảnh và câu hỏi dạy
// luật ấy. Model giả (goiModel tiêm vào), không DB, không mạng. Chiều đỏ chép mô-đun vào thư mục tạm cạnh tệp này rồi phá đúng một chỗ.
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import sharp from "sharp";

import * as goc from "./anh-cong-khai.mjs";

/** Chữ ghim — không đọc từ module, để đổi lặng lẽ ở nguồn làm test đỏ. */
const CAN_CU_SACH_GHIM = "không thấy giấy tờ hay dấu nguồn";
const LUAT_QUOTE_RONG = 'hai cờ đều false thì quote là chuỗi rỗng ""';
const LUAT_KHONG_THEM = "không thêm chữ nào ngoài object";
/** Câu hỏi của AC1 trước vòng này — đối chứng cho bộ kiểm câu hỏi. */
const CAU_HOI_AC1 = `Ảnh này sẽ hiện công khai trên thẻ một tin rao bất động sản. Chỉ nhìn ảnh, không đoán. Trả đúng một object JSON trên một dòng:
{"giay_to": true|false, "lo_nguon": true|false, "quote": "<chữ hay vật nhìn thấy làm căn cứ, ≤ 80 ký tự>"}
giay_to = ảnh là giấy tờ: sổ đỏ, sổ hồng, hợp đồng, giấy tờ tuỳ thân, giấy có chữ ký hay con dấu, ảnh chụp màn hình tin nhắn.
lo_nguon = ảnh có logo, tên ứng dụng chat, mạng xã hội hay trang rao, hay đường dẫn web.`;

const ANH = () => sharp({ create: { width: 480, height: 360, channels: 3, background: { r: 120, g: 160, b: 200 } } }).webp().toBuffer();

/** Ma trận cờ × quote, viết trước; mỗi ô: [tên, lời trả model, kết quả cần, quote cần ("SACH" = căn cứ cố định, "LOI" = căn cứ sai khuôn)]. */
const MA_TRAN = [
  ["ảnh sạch quote rỗng", { giay_to: false, lo_nguon: false, quote: "" }, "cong_khai", "SACH"],
  ["ảnh sạch quote khoảng trắng", { giay_to: false, lo_nguon: false, quote: "   " }, "cong_khai", "SACH"],
  ["cờ true quote rỗng", { giay_to: true, lo_nguon: false, quote: "" }, "loi_model", "LOI"],
  ["lộ nguồn quote rỗng", { giay_to: false, lo_nguon: true, quote: "" }, "loi_model", "LOI"],
  ["hai cờ true quote khoảng trắng", { giay_to: true, lo_nguon: true, quote: " " }, "loi_model", "LOI"],
  ["ảnh sạch có quote", { giay_to: false, lo_nguon: false, quote: "phòng" }, "cong_khai", "phòng"],
  ["thiếu khoá quote", { giay_to: false, lo_nguon: false }, "loi_model", "LOI"],
  ["quote null khi ảnh sạch", { giay_to: false, lo_nguon: false, quote: null }, "loi_model", "LOI"],
];

/** Chạy ma trận trên một bản kiemCong; trả danh sách ô sai, mỗi ô «AC5-AC-1 <tên>: <ra>, cần <cần>». */
async function chayMaTran(mod) {
  const webp = await ANH();
  const sai = [];
  for (const [ten, tra, can, quoteCan] of MA_TRAN) {
    const d = await mod.kiemCong(webp, { goiModel: async () => structuredClone(tra), model: "haiku", runId: "run-ac5-1" });
    const q = quoteCan === "SACH" ? CAN_CU_SACH_GHIM : quoteCan === "LOI" ? mod.CAN_CU_LOI.sai_khuon : quoteCan;
    if (d.ket_qua !== can) sai.push(`AC5-AC-1 ${ten}: ${d.ket_qua}, cần ${can}`);
    else if (d.quote !== q) sai.push(`AC5-AC-1 ${ten}: quote «${d.quote}», cần «${q}»`);
  }
  return sai;
}

/** Chép mô-đun vào thư mục tạm cạnh tệp (đường «./mask-source-names.mjs» lùi về «../»), thay `cu` bằng `moi`, nạp bản phá. */
async function banPha(cu, moi, chay) {
  const tam = mkdtempSync(join(dirname(new URL(import.meta.url).pathname), ".ac5-pha-"));
  try {
    const nguon = readFileSync(new URL("./anh-cong-khai.mjs", import.meta.url), "utf8");
    const pha = nguon.replace(cu, moi);
    assert.notEqual(pha, nguon, `chiều đỏ: không tìm thấy «${cu}» để phá`);
    const f = join(tam, "anh-cong-khai.mjs");
    writeFileSync(f, pha);
    writeFileSync(join(tam, "vocab.generated.mjs"), readFileSync(new URL("./vocab.generated.mjs", import.meta.url), "utf8"));
    return await chay(await import(pathToFileURL(f).href));
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

test("AC5-AC-1 ma trận cờ × quote: ảnh sạch quote rỗng ra cong_khai với căn cứ cố định, cờ true quote rỗng vẫn sai khuôn", async () => {
  assert.equal(goc.CAN_CU_SACH, CAN_CU_SACH_GHIM, "AC5-AC-1 căn cứ cố định khác chữ ghim");
  const sai = await chayMaTran(goc);
  assert.deepEqual(sai, [], sai.join(" · "));
});

test("AC5-AC-1 chiều đỏ: phép kiểm quote rỗng cũ làm ảnh sạch sai khuôn; bỏ phép kiểm làm cờ true lọt căn cứ rỗng", async () => {
  // Bản phá 1: bộ đọc khuôn đòi quote khác rỗng mọi lúc (luật AC1).
  const sai1 = await banPha("quoteRongHopLe(t)", 't.quote.trim() !== ""', chayMaTran);
  assert.ok(sai1.includes("AC5-AC-1 ảnh sạch quote rỗng: loi_model, cần cong_khai"), `chiều đỏ 1 mù: ${sai1.join(" · ")}`);
  // Bản phá 2: bỏ hẳn phép kiểm quote rỗng.
  const sai2 = await banPha("quoteRongHopLe(t)", "true", chayMaTran);
  assert.ok(sai2.includes("AC5-AC-1 cờ true quote rỗng: giay_to, cần loi_model"), `chiều đỏ 2 mù: ${sai2.join(" · ")}`);
});

/** Bộ kiểm câu hỏi: thiếu dòng nào → «AC5-AC-2 câu hỏi thiếu …». */
function kiemCauHoi(cau) {
  const thieu = [];
  if (!cau.includes(LUAT_QUOTE_RONG)) thieu.push("AC5-AC-2 câu hỏi thiếu luật quote rỗng");
  if (!cau.includes(LUAT_KHONG_THEM)) thieu.push("AC5-AC-2 câu hỏi thiếu luật không thêm chữ");
  return thieu;
}

test("AC5-AC-2 câu hỏi dạy luật quote rỗng; mẫu ảnh sạch theo đúng dòng dạy đi qua bộ đọc ra cong_khai", async () => {
  assert.deepEqual(kiemCauHoi(goc.CAU_HOI_CONG), []);
  const mau = JSON.parse('{"giay_to": false, "lo_nguon": false, "quote": ""}');
  const d = await goc.kiemCong(await ANH(), { goiModel: async () => mau, model: "haiku", runId: "run-ac5-2" });
  assert.equal(d.ket_qua, "cong_khai", "AC5-AC-2 mẫu ảnh sạch theo câu hỏi không ra cong_khai");
  assert.equal(d.quote, CAN_CU_SACH_GHIM);
});

test("AC5-AC-2 chiều đỏ: câu hỏi của AC1 thiếu luật quote rỗng", () => {
  assert.ok(kiemCauHoi(CAU_HOI_AC1).includes("AC5-AC-2 câu hỏi thiếu luật quote rỗng"), "chiều đỏ: bộ kiểm câu hỏi mù");
});
