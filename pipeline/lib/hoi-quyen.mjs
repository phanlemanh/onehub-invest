// hoi-quyen.mjs — BT12 nấc 1 (claudedp-2612-4): bốn tệp thu ở pipeline hỏi quyền
// qua NGƯỜI ĐỌC của khối thu (collector/contract/quyen-thu.mjs) như một tiến trình —
// không nhập mã chéo khối, không mở DB để hỏi quyền (AC-9). Đường ống phát tệp;
// tệp này chỉ đọc. Không sửa pipeline/lib/quyen-thu/** (phiên API3 giữ).
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const NGUOI_DOC = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "collector", "contract", "quyen-thu.mjs");


/** Hỏi quyền một nguồn qua người đọc, một tiến trình.
 *  Trả {code, run, ly_do, tuoi_giay, json}; code 0 được thu, 3 không được thu,
 *  2 không đọc được quyền. Không bao giờ ném. */
export function hoiQuyen(ma, { donVi } = {}) {
  const args = [NGUOI_DOC, ma];
  if (donVi !== undefined) args.push("--don-vi", donVi);
  let r;
  try {
    r = spawnSync(process.execPath, args, { encoding: "utf8", timeout: 20_000 });
  } catch (e) {
    return { code: 2, run: false, ly_do: `quyen-hong (${String(e).slice(0, 60)})`, tuoi_giay: -1, json: "{}" };
  }
  const json = (r.stdout ?? "").trim().split("\n").filter(Boolean).pop() ?? "{}";
  let dong = {};
  try {
    dong = JSON.parse(json);
  } catch {
    /* thân lạ coi như không đọc được */
  }
  const code = r.status ?? dong.code ?? 2;
  return { code, run: dong.run === true, ly_do: String(dong.ly_do ?? ""), tuoi_giay: Number(dong.tuoi_giay ?? -1), json };
}

/** Liệt đơn vị được thu của một nguồn (--don-vi-chay): [{khoa, tham_so}].
 *  Trả {code, ly_do, ds} — ds null khi không đọc được. */
export function hoiQuyenDonViChay(ma) {
  let r;
  try {
    r = spawnSync(process.execPath, [NGUOI_DOC, ma, "--don-vi-chay"], { encoding: "utf8", timeout: 20_000 });
  } catch (e) {
    return { code: 2, ly_do: `quyen-hong (${String(e).slice(0, 60)})`, ds: null };
  }
  const json = (r.stdout ?? "").trim().split("\n").filter(Boolean).pop() ?? "[]";
  if ((r.status ?? 2) !== 0) {
    let ly = "";
    try { ly = String(JSON.parse(json).ly_do ?? ""); } catch { /* bỏ */ }
    return { code: r.status ?? 2, ly_do: ly, ds: null };
  }
  try {
    const ds = JSON.parse(json);
    // BT12 (2612-17): bên nhận tự kiểm từng phần tử (người đọc và tệp bọc có thể
    // lệch bản) — không phải mảng hay phần tử thiếu khoa chữ khác rỗng là hỏng.
    if (!Array.isArray(ds) || !ds.every((d) => d && typeof d === "object" && typeof d.khoa === "string" && d.khoa)) {
      return { code: 2, ly_do: "quyen-hong", ds: null };
    }
    return { code: 0, ly_do: "", ds };
  } catch {
    return { code: 2, ly_do: "quyen-hong", ds: null };
  }
}

/** Dòng bỏ qua lượt thu — tệp thu in. Một dòng mang đủ: mã nguồn, JSON nguyên
 *  văn của người đọc, lý do; chữ theo khẳng định đã ký của cong-tac-that
 *  (⟨/^S05 .* — bỏ qua thu/⟩) và có cụm «bỏ qua lượt thu» cho phép đo v2. */
export const dongBoQua = (ma, json) => `${ma} ${json} — bỏ qua thu — bỏ qua lượt thu ${ma}`;

