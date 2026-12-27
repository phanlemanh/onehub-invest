// xuat-xu-nhan-so-gia.mjs — NB2: bốn sổ gắn nhãn GIẢ đúng khuôn cột của sổ thật (dòng chú thích, ô nhiều dòng, dòng thừa cột), dùng cho test thuần và ca DB.
// Chữ bịa. `ma(k)` đổi tên thẻ trong bảng thành item_id. BANG là bảng viết tay: thẻ → dòng rút gọn phải ra.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const o = (s) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
const csv = (ds) => ds.map((r) => r.map((x) => o(String(x))).join(",")).join("\n") + "\n";
const BA = ["item_id", "o", "nhap_may", "tro_ly_de_xuat", "can_cu", "do_chac", "ket_qua_Manh", "gio"];

export function soGia(ma) {
  return {
    "hai-khu-ghep-b": csv([
      ["# sổ thử; nháp do claude-thu-1 đề xuất, từ lô 3 đổi claude-thu-2"],
      ["item_id", "de_xuat_toa", "de_xuat_khu", "can_cu", "luu_toa", "luu_khu", "manh_sua", "gio_de_xuat"],
      [ma("b1"), "A1", "", "chữ, có phẩy", "A1", "", "lưu bởi trợ lý sau duyệt lô 3, Duyệt lô 3 lúc 2026-11-20T03:04:05Z", "10:00"],
      [ma("b2"), "A2", "", "hai\ndòng", "A2", "", "Trợ lý bấm Lưu trước lời duyệt; duyệt bù 2026-11-20T05:00:00Z", "10:01"],
      ["# ghi chú giữa tệp"],
      [ma("b3"), "A3", "", "", "A4", "", "sửa toà", "10:02"],
      [ma("b4"), "A3", "", "", "", "", "", "10:03"],
    ]),
    "hai-khu-ghep-c": csv([
      BA,
      [ma("c1"), "building", "A1", "A1", "", "cao", "Duyệt lô c2; claude-thu-2", "11:00"],
      [ma("c1"), "stack", "", "", "", "", "", ""],
      [ma("c2"), "building", "A1", "A1", "", "cao", "", "11:01"],
      ["# dòng chú thích", "", "", "", "", "", "Duyệt lô c9", ""],
    ]),
    "hai-khu-truc": csv([
      ["item_id", "lo", "building_nhap", "stack_nhap", "building_luu", "stack_luu", "manh_sua", "the_cai", "ket_qua_Manh", "luu_luc"],
      [ma("t1"), "4", "A1", "05", "A1", "05", "", "", "đạt", "12:00"],
    ]),
    "s03-cuon-chieu": csv([
      BA,
      [ma("s1"), "kind", "sale", "sale", "", "cao", "trợ lý lưu theo Duyệt lô 12, claude-thu-2", "13:00"],
      [ma("s1"), "project", "", "", "", "", "duyệt lô 12, claude-thu-2", "13:00"],
      [ma("s2"), "kind", "sale", "sale", "", "cao", "Mạnh lưu tay, claude-thu-2", "13:01"],
      [ma("s2"), "project", "", "", "", "", "sổ có claude-thu-1", "13:01"],
      [ma("s3"), "kind", "sale", "sale", "", "cao", "", "13:02"],
    ]),
  };
}

const may = (lat, them) => ({ lat, saved_by: "machine", draft_source: "", model: "", ledger_batch: "", reviewed_at: "", ...them });
const nguoi = (lat, them) => ({ lat, saved_by: "human", draft_source: "labeling-assistant", model: "", ledger_batch: "", reviewed_at: "", ...them });
/** Bảng viết tay. b4, c2, s3: sổ không ghi kết quả → không vào tệp, nhãn giữ «không rõ». */
export const BANG = {
  b1: may("hai-khu-ghep-b", { ledger_batch: "3", reviewed_at: "2026-11-20T03:04:05Z" }),
  b2: may("hai-khu-ghep-b", { reviewed_at: "2026-11-20T05:00:00Z" }),
  b3: nguoi("hai-khu-ghep-b"),
  c1: may("hai-khu-ghep-c", { model: "claude-thu-2", ledger_batch: "c2" }),
  t1: may("hai-khu-truc", { ledger_batch: "4" }),
  s1: may("s03-cuon-chieu", { model: "claude-thu-2", ledger_batch: "12" }),
  s2: nguoi("s03-cuon-chieu"),                                 // hai tên model trong sổ → không đoán
};
export const KHONG_KET_QUA = { b4: "hai-khu-ghep-b", c2: "hai-khu-ghep-c", s3: "s03-cuon-chieu" };

/** Ghi bốn sổ ra thư mục, trả băm từng sổ. */
export function ghiSoGia(thuMuc, ma) {
  mkdirSync(thuMuc, { recursive: true });
  return Object.fromEntries(Object.entries(soGia(ma)).map(([ten, chu]) => {
    writeFileSync(join(thuMuc, `gan-nhan-nhap-${ten}.csv`), chu);
    return [ten, createHash("sha256").update(chu).digest("hex")];
  }));
}
