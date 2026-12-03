// dac-trung-s06.test.mjs — hồ sơ huong-view-noi-that (CG12) E2 · AC-2: ma trận viết trước mọi mã S06 cho docDacDiemS06.
// Kỳ vọng là bảng viết tay độc lập với bảng mã của mô-đun (không import MA_*). Chiều đỏ: bản sao mô-đun tráo mã hướng 6 ↔ 7.
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { docDacDiemS06 } from "./dac-trung-s06.mjs";

const HUONG = { 1: "east", 2: "west", 3: "south", 4: "north", 5: "northeast", 6: "southeast", 7: "northwest", 8: "southwest" };
const NOI_THAT = { 1: ["furnished", "cao cấp"], 2: ["furnished", "đầy đủ"], 3: ["partially", "cơ bản"], 4: ["unfurnished", "bàn giao thô"] };
const LOAI_HUONG = [
  // [tên ô, loại hình, khoá đặt mã, khoá phải được đọc (null = không phát biểu)]
  ["căn hộ ban công", "apartment", "balconydirection", "balconydirection"],
  ["căn hộ chỉ cửa", "apartment", "direction", null],
  ["nhà", "house", "direction", "direction"],
  ["đất", "land", "direction", "direction"],
];

/** Ma trận đầy đủ; trả danh sách ô sai (tên ô + đã nhận) — dùng chung cho chiều xanh và chiều đỏ. */
function chayMaTran(doc) {
  const sai = [];
  const o = (ten, ok, nhan) => { if (!ok) sai.push(`${ten}: ${JSON.stringify(nhan)}`); };
  for (const [tenLoai, loai, khoa, khoaDoc] of LOAI_HUONG) {
    for (const ma of Object.keys(HUONG)) {
      const kq = doc({ payload: { [khoa]: Number(ma) } }, loai);
      const huong = kq.phat.filter((x) => x.field === "direction_faces");
      if (khoaDoc === null) o(`${tenLoai} ${ma}`, huong.length === 0 && kq.bo.length === 0, kq);
      else {
        o(`${tenLoai} ${ma}`, huong.length === 1 && huong[0].value === HUONG[ma] && huong[0].rule_id === `payload.${khoaDoc}`
          && huong[0].evidence.khoa === khoaDoc && huong[0].evidence.ma === Number(ma), kq);
      }
    }
  }
  for (const khoa of ["furnishing_sell", "furnishing_rent"]) {
    for (const [ma, [value, nhan]] of Object.entries(NOI_THAT)) {
      const kq = doc({ payload: { [khoa]: String(ma) } }, "apartment");
      const f = kq.phat.filter((x) => x.field === "furnished");
      o(`nội thất ${khoa} ${ma}`, f.length === 1 && f[0].value === value && f[0].rule_id === `payload.${khoa}`
        && f[0].evidence.khoa === khoa && f[0].evidence.ma === Number(ma) && f[0].evidence.nhan === nhan, kq);
    }
  }
  for (const [ma, value] of [[2, "cho_so"], [5, "hdmb"], [6, "so_rieng"]]) {
    const kq = doc({ payload: { property_legal_document: ma } }, "apartment");
    const f = kq.phat.filter((x) => x.field === "legal_status");
    o(`pháp lý ${ma}`, f.length === 1 && f[0].value === value && f[0].rule_id === "payload.property_legal_document"
      && f[0].evidence.khoa === "property_legal_document" && f[0].evidence.ma === ma && f[0].evidence.nhan && kq.bo.length === 0, kq);
  }
  for (const loai of ["house", "land", "commercial", "room", null]) for (const ma of [1, 2, 5, 6]) {
    const kq = doc({ payload: { property_legal_document: ma } }, loai);
    o(`pháp lý ${loai} ${ma}`, kq.phat.length === 0 && kq.bo.length === 1 && kq.bo[0].ly_do === "chua-nhan", kq);
  }
  for (const [ma, lyDo] of [[1, "chua-nhan"], [3, "ma-la"], [4, "ma-la"]]) {
    const kq = doc({ payload: { property_legal_document: ma } }, "apartment");
    o(`pháp lý ${ma}`, kq.phat.length === 0 && kq.bo.length === 1 && kq.bo[0].ly_do === lyDo, kq);
  }
  for (const [ten, v, lyDo] of [["mã lạ 9", 9, "ma-la"], ["mã rỗng", "", "trong"], ["mã chữ", "abc", "ma-la"]]) {
    for (const khoa of ["direction", "furnishing_sell", "property_legal_document"]) {
      const kq = doc({ payload: { [khoa]: v } }, "house");
      o(`${ten} ${khoa}`, kq.phat.length === 0 && kq.bo.length === 1 && kq.bo[0].ly_do === lyDo && kq.bo[0].khoa === khoa, kq);
    }
  }
  const vang = doc({ payload: {} }, "apartment");
  o("khoá vắng", vang.phat.length === 0 && vang.bo.length === 0, vang);
  const khongPayload = doc({}, null);
  o("không payload", khongPayload.phat.length === 0 && khongPayload.bo.length === 0, khongPayload);
  return sai;
}

test("HVN-AC-2 ma trận mã S06: hướng × loại, nội thất × khoá, pháp lý có nhãn và không, mã lạ, khoá vắng — mỗi ô đúng", () => {
  const sai = chayMaTran(docDacDiemS06);
  assert.deepEqual(sai, [], `HVN-AC-2: ô sai — ${sai.join(" · ")}`);
});

test("HVN-AC-2 căn hộ có cả ban công và cửa khác nhau: chỉ đọc ban công", () => {
  const kq = docDacDiemS06({ payload: { balconydirection: 6, direction: 7 } }, "apartment");
  assert.deepEqual(kq.phat.map((x) => [x.value, x.rule_id]), [["southeast", "payload.balconydirection"]]);
});

test("HVN-AC-2 chiều đỏ: bản sao tráo mã hướng 6 ↔ 7 thì ô «căn hộ ban công 6» đỏ", async () => {
  const tam = mkdtempSync(join(tmpdir(), "hvn-ac2-"));
  try {
    const goc = dirname(new URL(import.meta.url).pathname);
    for (const t of ["dac-trung-s06.mjs", "vocab.generated.mjs", "sdt-trong-chuoi.mjs"]) cpSync(join(goc, t), join(tam, t));
    const nguon = readFileSync(join(tam, "dac-trung-s06.mjs"), "utf8");
    const pha = nguon.replace("6: H.southeast, 7: H.northwest", "6: H.northwest, 7: H.southeast");
    assert.notEqual(pha, nguon, "chiều đỏ: không tìm thấy bảng mã hướng để phá — thước không chạm vật");
    writeFileSync(join(tam, "dac-trung-s06.mjs"), pha);
    const { docDacDiemS06: docPha } = await import(pathToFileURL(join(tam, "dac-trung-s06.mjs")).href);
    const sai = chayMaTran(docPha);
    assert.ok(sai.some((s) => s.startsWith("căn hộ ban công 6:")), `HVN-AC-2 chiều đỏ: ô «căn hộ ban công 6» không đỏ — sai: ${sai.join(" · ")}`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});

test("HVN-AC-2 chiều đỏ: bản sao tráo mã pháp lý 2 ↔ 6 thì ô «pháp lý 2» và «pháp lý 6» đỏ", async () => {
  const tam = mkdtempSync(join(tmpdir(), "hvn-ac2-"));
  try {
    const goc = dirname(new URL(import.meta.url).pathname);
    for (const t of ["dac-trung-s06.mjs", "vocab.generated.mjs", "sdt-trong-chuoi.mjs"]) cpSync(join(goc, t), join(tam, t));
    const nguon = readFileSync(join(tam, "dac-trung-s06.mjs"), "utf8");
    const pha = nguon.replace("2: { value: L.cho_so", "2: { value: L.so_rieng").replace("6: { value: L.so_rieng, nhan", "6: { value: L.cho_so, nhan");
    assert.notEqual(pha, nguon, "chiều đỏ: không tìm thấy bảng mã pháp lý để phá — thước không chạm vật");
    writeFileSync(join(tam, "dac-trung-s06.mjs"), pha);
    const { docDacDiemS06: docPha } = await import(pathToFileURL(join(tam, "dac-trung-s06.mjs")).href);
    const sai = chayMaTran(docPha);
    for (const ten of ["pháp lý 2:", "pháp lý 6:"]) assert.ok(sai.some((x) => x.startsWith(ten)), `HVN-AC-2 chiều đỏ: ô «${ten}» không đỏ — sai: ${sai.join(" · ")}`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
});
