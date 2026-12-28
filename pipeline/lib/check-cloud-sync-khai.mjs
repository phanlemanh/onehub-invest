// HT107: danh sách khai trước và hàm thuần của bộ soát đồng bộ cloud. Bộ 12 ca (scripts/check-cloud-sync.mjs), test nhanh ở mỗi PR
// (scripts/check-cloud-sync-khop.test.mjs) và lệnh gộp (scripts/check-cloud-sync-gop.mjs) cùng đọc tệp này nên không lệch nhau.
// Không nạp sync-cloud.mjs, không chạm DB.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** Ba trigger lịch sử giá, trạng thái của 059 — tập đã ký ở hồ sơ check-cloud-sync-sellers-view. */
export const TRIGGER_059 = Object.freeze(["sale_offer_records.history_doi_gia", "sale_offer_records.history_doi_trang_thai", "sale_offer_records.history_tin_moi"]);

/** Trigger của máy thu mà cloud không có (không tệp lệnh cloud nào tạo): DB mô phỏng bỏ chúng. Bảng gửi cloud có thêm trigger thì người
 * xem trigger ấy có đổi dữ liệu gửi đi không, rồi khai vào đây; chưa khai thì ca sellers-view và test nhanh đỏ, gọi tên. */
export const TRIGGER_BO = Object.freeze([
  ...TRIGGER_059,
  "asset_nodes.asset_nodes_meta_162",
  "parties.parties_chi_them_dong", "parties.parties_chi_them_truncate", "parties.parties_gop_chk",
  "party_contacts.party_contacts_chi_them_dong", "party_contacts.party_contacts_chi_them_truncate",
  "party_roles.party_roles_cap_lop", "party_roles.party_roles_chi_them_dong", "party_roles.party_roles_chi_them_truncate",
  "registry_aliases.registry_aliases_chi_them_dong", "registry_aliases.registry_aliases_chi_them_truncate",
  "sale_offer_records.sale_offer_records_chieu_view_170",
  "units.units_chi_them_dong", "units.units_chi_them_truncate", "units.units_gop_chk",
]);

/** Khoá ngoại trỏ ra bảng không dựng trong DB mô phỏng («bảng.cột -> bảng đích»); cloud cũng không có bảng đích. */
export const FK_BO = Object.freeze(["units.building_key -> buildings", "units.stack_key -> stacks"]);

/** Bảng máy thu mà lượt đẩy đọc thêm ngoài danh sách gửi: DB mô phỏng phải dựng. */
export const QUAN_HE_DOC_THEM = Object.freeze(["source_registry", "registry_aliases", "units", "danh_ba_chieu_phien", "danh_ba_so_du_an_phien"]);

/** Quan hệ mà mã của lượt đẩy có nhắc nhưng DB mô phỏng cố ý không dựng → vì sao không cần. */
export const VANG_CO_CHU_Y = Object.freeze({
  ops_audit: "mã tự kiểm to_regclass, không có thì coi như không dòng nào; công tắc bảng Người bật bằng tham số",
  v_toa_l4: "mã tự kiểm to_regclass trước khi soát luật L4",
  cloud_sync_ledger: "sổ băm của lượt tăng dần; không có sổ thì lượt chép trọn, đúng kiểu 12 ca đo",
  cloud_sync_ledger_meta: "đi cùng sổ băm",
  stg_zalo_posts: "chỉ đọc khi có bộ lọc tin đọc từ ảnh, ngoài vùng của 12 ca (design §7)",
  s03_image_post_reads: "như trên",
  s03_image_offer_ids: "mã tự kiểm view của migration 119 (coAnh), không có thì không lọc",
  stg_s16_can: "mã tự kiểm bảng có hay không trước khi soát chữ S16",
  stg_s16_khu: "như trên",
  stg_s16_toa: "như trên",
  registry_events: "câu của bước dựng danh bạ Người, lượt đẩy không chạy",
  review_queue: "câu của thẻ duyệt Người, lượt đẩy không chạy",
});

/** Bảng của máy thu đằng sau hai view gửi cloud. */
export const BAN_GHI = Object.freeze({ sale_offers: "sale_offer_records", listings: "listing_records" });

const boChuThichSql = (chu) => chu.replace(/--[^\n]*/g, "");
const tepLenh = (root) => readdirSync(path.join(root, "docs/ops")).filter((x) => /^cloud-schema-catchup-.*\.sql$/.test(x)).sort().map((f) => `docs/ops/${f}`);

/** Mỗi câu CREATE TABLE của một tệp: [tên bảng, phần trong ngoặc]. */
function cauTaoBang(chu) {
  const sach = boChuThichSql(chu);
  return [...sach.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(?:public\.)?"?(\w+)"?\s*\(/gi)].map((m) => {
    const dau = m.index + m[0].length;
    let i = dau;
    for (let sau = 1; sau && i < sach.length; i++) sau += (sach[i] === "(") - (sach[i] === ")");
    return [m[1], sach.slice(dau, i - 1)];
  });
}

/** Khoá chính của từng bảng cloud, đọc từ tệp lệnh cloud của kho; tệp sau thắng tệp trước. */
export function khoaCloud(root) {
  const o = {};
  // Bảng cũ vừa thành view ở máy thu: cloud vẫn giữ bảng theo migration tạo nó. Tệp lệnh cloud đọc sau nên thắng.
  const migration = readdirSync(path.join(root, "db/migrations")).filter((f) => f.endsWith(".sql")).sort().map((f) => `db/migrations/${f}`);
  for (const f of [...migration, ...tepLenh(root)]) {
    for (const [bang, than] of cauTaoBang(readFileSync(path.join(root, f), "utf8"))) {
      const k = than.match(/PRIMARY KEY\s*\(([^)]*)\)/i)?.[1] ?? than.match(/(?:^|,)\s*"?(\w+)"?\s(?:[^,(]|\([^)]*\))*PRIMARY KEY/i)?.[1];
      if (k) o[bang] = k.split(",").map((x) => x.trim().replace(/"/g, ""));
    }
  }
  return o;
}

/** Bảng cloud → các tệp lệnh tạo nó, theo thứ tự ngày. */
export function tepLenhBang(root) {
  const o = {};
  for (const f of tepLenh(root)) for (const [bang] of cauTaoBang(readFileSync(path.join(root, f), "utf8"))) if (!(o[bang] ??= []).includes(f)) o[bang].push(f);
  return o;
}

/** Câu tráo của sync-cloud thành từng câu cấp ngoài (khối DO giữ nguyên một câu). */
export const tachCauTrao = (sql) =>
  sql.split(/;\n(?=(?:BEGIN|SET|SELECT|DO|DELETE|INSERT|COMMIT)\b)/).map((s) => (s.endsWith(";") ? s : `${s};`));

/** Khối DO của câu tráo → từng câu rời (đối chứng «tráo từng câu» cần xoá, chèn thật). Không mở được câu chèn nào thì ném: đối chứng sẽ mất răng. */
export function moKhoiTrao(khoi) {
  const cau = khoi.split(/;\n(?=  (?:DELETE|INSERT|PERFORM)\b)|;\nEND \$chk\$/).slice(1).map((x) => x.trim())
    .filter((x) => /^(DELETE|INSERT|PERFORM)\b/.test(x)).map((x) => `${x.replace(/^PERFORM\b/, "SELECT")};`);
  if (!cau.some((x) => x.startsWith("INSERT INTO public."))) throw new Error("khối tráo đổi hình: 0 câu chèn mở được — sửa moKhoiTrao ở pipeline/lib/check-cloud-sync-khai.mjs");
  return cau;
}

/** Ba bảng mà hai view của luồng đọc nối với nhau. */
export const BANG_THONG_KE = Object.freeze(["properties", "property_offers", "sale_offers"]);

/** Bản cấy lưu từng câu nên có lúc bảng rỗng thật; tiến trình dọn bảng tự động mà cập nhật thống kê đúng lúc ấy thì thống kê ghi 0 dòng, và câu đếm view sau khi
 * chèn đi theo kế hoạch cho bảng rỗng: đo 28/12 quá 150 giây, thường dưới 1 giây. ANALYZE đi CÙNG lời gọi với câu chèn (một giao dịch ngầm) nên người đọc
 * không bao giờ thấy dữ liệu mới kèm thống kê cũ. Không đổi điều luồng đọc thấy: các bảng vẫn rỗng, vẫn lẫn cũ và mới giữa các câu. */
export function kemThongKe(cau) {
  const t = cau.match(/^INSERT INTO public\."(\w+)" /)?.[1];
  return BANG_THONG_KE.includes(t) ? `${cau}\nANALYZE public."${t}";` : cau;
}

/** Chạy một câu có hạn; quá hạn thì lỗi gọi tên lý do, để ca đỏ ngay chứ không chờ tới trần của ca. */
export async function cauCoHan(c, sql, giay, ten) {
  await c.query(`SET statement_timeout = ${Math.round(giay * 1000)}`);
  try {
    return await c.query(sql);
  } catch (e) {
    if (e.code !== "57014") throw e;
    throw new Error(`TREO: ${ten} chạy quá ${giay} giây — kế hoạch xấu vì thống kê ghi bảng rỗng, hoặc chờ khoá`, { cause: e });
  }
}

// Bỏ chú thích dòng trước: chú thích dòng hay chuỗi có thể chứa dấu mở khối (vd snapshots/*/), bỏ khối trước thì nuốt cả mã phía sau.
const boChuThichJs = (chu) => chu.replace(/(^|\s)\/\/[^\n]*/g, "$1").replace(/(^|[\s(,{])\/\*[\s\S]*?\*\//g, "$1");

/** Mọi tệp mà các tệp gốc nạp tới (nạp tĩnh, xuất lại, nạp động bằng chữ), kể cả chính chúng; đường tương đối gốc. */
export function cayTepNap(root, goc) {
  const thay = new Set();
  const cho = [...goc];
  while (cho.length) {
    const f = path.normalize(cho.pop());
    if (thay.has(f)) continue;
    thay.add(f);
    const chu = boChuThichJs(readFileSync(path.join(root, f), "utf8"));
    for (const m of chu.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g)) {
      const dich = path.relative(root, path.resolve(root, path.dirname(f), m[1]));
      if (!existsSync(path.join(root, dich))) throw new Error(`${f} nạp tệp không có: ${dich}`);
      cho.push(dich);
    }
  }
  return [...thay].sort();
}

/** Tên bảng, view đứng sau FROM hay JOIN trong mã SQL viết hoa của một tệp, viết trần, bọc nháy hay bọc q("tên"); tên nằm trong biến thì không thấy; bỏ bảng hệ thống, sync_stage và tên của mệnh đề WITH. */
export function quanHeDoc(chu) {
  const sach = boChuThichJs(chu).replace(/\bFETCH\s+\S+\s+FROM\s+\w+/g, "");
  const tam = new Set([...sach.matchAll(/\b(\w+)(?:\s*\([\w\s,]*\))?\s+AS\s+(?:NOT\s+|MATERIALIZED\s+)*\(/g)].map((m) => m[1]));
  const ten = [...sach.matchAll(/\b(?:FROM|JOIN)\s+(?:ONLY\s+)?(?:public\.)?(?:\$\{q\(["'](\w+)["']\)\}|"(\w+)"|([a-z_][a-z0-9_]*)\b)(?!\s*[.(])/g)].map((m) => m[1] ?? m[2] ?? m[3]);
  return [...new Set(ten)].filter((t) => !tam.has(t) && !/^pg_/.test(t) && !["information_schema", "unnest", "now"].includes(t)).sort();
}

/** Mỗi ca trong 12 ca bắt lỗi bằng đối chứng nào: `cau` là dòng đối chứng phải in khi chạy thật. «co-san» có từ trước HT107, «them» do HT107 thêm. */
export const DOI_CHUNG = Object.freeze({
  stage: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG acl: bỏ REVOKE/m] },
  atomic: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG truncate: /m, /^PASS ĐỎ-ĐÚNG non-atomic: /m] },
  fail: { loai: "them", cau: [/^PASS ĐỎ-ĐÚNG tráo từng câu gãy giữa chừng: /m] },
  fidelity: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG date: /m, /^PASS ĐỎ-ĐÚNG số: /m, /^PASS ĐỎ-ĐÚNG dòng mất, ô đổi: /m] },
  keep: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG cascade: /m] },
  pii: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG pii: bỏ sale_offers\./m, /^PASS ĐỎ-ĐÚNG pii: bỏ sellers\./m, /^PASS ĐỎ-ĐÚNG pii: bỏ properties\./m] },
  overlap: { loai: "them", cau: [/^PASS ĐỎ-ĐÚNG bỏ phép từ chối lượt cũ: /m] },
  allow: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG tắt che ở sale_offers: /m, /^PASS ĐỎ-ĐÚNG fail-closed: source_registry rỗng/m, /^PASS ĐỎ-ĐÚNG seller_ref: /m] },
  anon: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG đột biến bỏ chốt trước khi gửi: /m, /^PASS ĐỎ-ĐÚNG view v_ruler_p2_area: /m, /^PASS ĐỎ-ĐÚNG materialized view: /m,
    /^PASS ĐỎ-ĐÚNG bảng phân vùng: /m, /^PASS ĐỎ-ĐÚNG authenticated: /m, /^PASS ĐỎ-ĐÚNG spatial_ref_sys_copy: /m, /^PASS ĐỎ-ĐÚNG cấp giữa lượt: /m] },
  "pii-cot": { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG cột ngoài danh sách: /m, /^PASS ĐỎ-ĐÚNG qua bên ghi: /m, /^PASS ĐỎ-ĐÚNG bảng tầng A có dòng: /m] },
  "sellers-view": { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG đảo first_seen\/last_seen/m, /^PASS ĐỎ-ĐÚNG dump view sellers/m] },
  "so-ghep": { loai: "them", cau: [/^PASS SG-doi-chung-bo-allow /m, /^PASS ĐỎ-ĐÚNG SG-tim-chu: /m] },
});
