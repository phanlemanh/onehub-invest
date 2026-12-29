// gom-tin-cong-tac.mjs — GT17 bat-doi-gia-cung-can: điều kiện bật và bộ ghi hai công tắc gom tin S03 (`gom-tin:hai-tang`, `gom-tin:doi-gia`).
// Thay cho một dòng ops_audit gõ tay: thiếu điều kiện thì không ghi gì. Tắt thì luôn được.
import { CONG_TAC_DOI_GIA, CONG_TAC_GOM, congTacDoiGia, congTacGom } from "./gom-tin.mjs";
import { co176 } from "./lich-su-gia.mjs";

/** Tên gõ trên dòng lệnh → action trong ops_audit. */
export const CONG_TAC = Object.freeze({ "hai-tang": CONG_TAC_GOM, "doi-gia": CONG_TAC_DOI_GIA });

/** Hồ sơ phải có chữ ký trước khi bật công tắc nào: GT17, và hai hồ sơ mà hợp đồng GT5 đòi (PL20, GT8). */
export const HO_SO_CAN_KY = Object.freeze(["bat-doi-gia-cung-can", "ghep-tin-vao-danh-muc", "ro-quang-cao-ngoai-so-tin"]);

/** Người ghi của dòng công tắc do lệnh ghi. */
export const NGUOI_GHI = "cong-tac-gom-tin";

// Lượt nạp S03 giữ khoá chung suốt giao dịch; lệnh bật xin khoá riêng, không được là đang có lượt nạp (hay một lệnh bật khác).
const KHOA = "hashtext('gom-tin:cong-tac')";

/** Lượt nạp S03 gọi ngay sau BEGIN: giữ khoá chung tới hết giao dịch, để lệnh bật không chen vào giữa lượt. */
export const giuKhoaNap = (client) => client.query(`SELECT pg_advisory_xact_lock_shared(${KHOA})`);

const THIEU = Object.freeze({
  "cay-khong-chinh": "lệnh phải chạy ở checkout chính với mã đã nằm trong origin/main, vì lượt nạp theo lịch chạy mã của cây ấy",
  "gt5-chua-bat": "gom hai tầng (gom-tin:hai-tang) chưa bật, nên đổi giá không có tác dụng",
  "chua-ap-176": "DB chưa áp migration 176",
  "doi-gia-dang-bat": "đổi giá (gom-tin:doi-gia) đang để bật: tắt nó trước, để bật từng công tắc một",
  "dang-nap": "đang có lượt nạp S03 (hay một lệnh bật khác): chờ lượt ấy xong rồi chạy lại",
});

/**
 * Điều kiện còn thiếu để BẬT một công tắc; rỗng là đủ.
 * @param {"hai-tang"|"doi-gia"} congTac
 * @param {{ hoSoThieu: string[], co176: boolean, gom: "bat"|"tat", doiGia: "bat"|"tat", dangNap: boolean, cayChinh: boolean }} tt
 * @returns {Array<{ma: string, loi: string}>}
 */
export function thieuDeBat(congTac, tt) {
  const ra = tt.hoSoThieu.map((s) => ({ ma: "ho-so-chua-ky", loi: `hồ sơ _acceptance/${s} chưa có chữ ký Cổng Bằng chứng ở cây đang chạy` }));
  const them = (ma) => ra.push({ ma, loi: THIEU[ma] });
  if (!tt.cayChinh) them("cay-khong-chinh");
  if (congTac === "doi-gia") {
    if (tt.gom !== "bat") them("gt5-chua-bat");
    if (!tt.co176) them("chua-ap-176");
  } else if (tt.doiGia === "bat") them("doi-gia-dang-bat");
  if (tt.dangNap) them("dang-nap");
  return ra;
}

/**
 * Đọc trạng thái, kiểm điều kiện rồi ghi một dòng công tắc. Chạy trong giao dịch của người gọi.
 * @param {import("pg").Client} client
 * @param {{ congTac: "hai-tang"|"doi-gia", bat: boolean, lyDo: string, hoSoThieu: string[], cayChinh: boolean }} o
 *   cayChinh chỉ có nghĩa ở DB thật `oneinvest`; DB thử (bản chép, DB lượt) thì bỏ qua điều kiện này
 * @returns {Promise<{ id: string|null, thieu: Array<{ma: string, loi: string}>, truoc: object }>} id null là không ghi
 */
export async function doiCongTac(client, { congTac, bat, lyDo, hoSoThieu, cayChinh }) {
  const { rows: [{ duoc, db }] } = await client.query(`SELECT pg_try_advisory_xact_lock(${KHOA}) AS duoc, current_database() AS db`);
  const truoc = { gom: await congTacGom(client), doiGia: await congTacDoiGia(client), co176: await co176(client), hoSoThieu, dangNap: !duoc,
    cayChinh: db !== "oneinvest" || cayChinh };
  const thieu = bat ? thieuDeBat(congTac, truoc) : [];
  if (thieu.length) return { id: null, thieu, truoc };
  const { rows } = await client.query(
    "INSERT INTO ops_audit (actor, action, env, detail) VALUES ($1, $2, 'local', $3::jsonb) RETURNING id",
    [NGUOI_GHI, CONG_TAC[congTac], JSON.stringify({ bat, ly_do: lyDo, dieu_kien: truoc })]);
  return { id: String(rows[0].id), thieu, truoc };
}

/**
 * Công tắc đang bật mà dòng hiệu lực không do lệnh ghi (gõ tay vào ops_audit): lượt nạp vẫn chạy theo công tắc, chỉ in cảnh báo.
 * @param {import("pg").Client} client
 * @returns {Promise<Array<{action: string, id: string}>>}
 */
export async function congTacGoTay(client) {
  if (!(await client.query("SELECT to_regclass('public.ops_audit') IS NOT NULL AS co")).rows[0].co) return [];
  const { rows } = await client.query(
    `SELECT DISTINCT ON (action) action, id::text AS id, actor, detail FROM ops_audit WHERE action = ANY($1::text[]) ORDER BY action, ops_audit.id DESC`,
    [Object.values(CONG_TAC)]);
  return rows.filter((r) => r.detail?.bat === true && r.actor !== NGUOI_GHI).map(({ action, id }) => ({ action, id }));
}
