// quet-tien-to-upi.mjs — PB37 đổi không gian tên mã nhà: thư viện quét tiền tố mã nhà dùng chung cho itest migration 172
// và script chạy thử/lùi. Câu quét rộng của probes/dem-db-1412.md (hồ sơ data-api-doi-khong-gian-ma-nha) nay sống ở đây.
//
// Không tự kết nối: mọi hàm nhận một `pg` client (hay Pool) đã mở; người gọi tự đặt statement_timeout, chế độ chỉ đọc.
// Không chép danh sách bảng: schema đọc từ pg_class/pg_attribute/pg_type lúc chạy. Không viết tiền tố mã nhà nào trong
// tệp: mẫu tìm đi vào qua tham số `mau`.
//
// Quy ước `mau`: mẫu LIKE (vd tiền tố + '%'). Khi quét, mẫu được nới thành «chứa» (thêm '%' ở đầu nếu chưa có) để bắt
// cả mã nằm lồng trong jsonb (`field_provenance::text` bắt đầu bằng '{') hay giữa một chuỗi dài. Với cột `value_key`
// (bản chữ thường do assertion_value_key sinh) mẫu được so ở dạng lower().
import { createHash } from "node:crypto";

// Bảng không quét cột (quá lớn và không có cột mã nhà). Mỗi mục bắt buộc có ly_do; `schema` bỏ trống = mọi schema.
export const BO_QUA = Object.freeze([
  Object.freeze({ bang: "stg_calendar", ly_do: "11,3 triệu dòng, không cột UPI — probe 14/12" }),
]);

// Trích tên SQL: luôn bọc ngoặc kép, ngoặc kép bên trong nhân đôi (giữ chữ hoa, chặn chèn lệnh qua tên).
function trichTen(ten) {
  if (typeof ten !== "string" || ten.length === 0 || ten.includes("\0")) {
    throw new Error(`quet-tien-to-upi: tên SQL không hợp lệ: ${JSON.stringify(ten)}`);
  }
  return `"${ten.replace(/"/g, '""')}"`;
}

// SQL đếm số dòng có cột khớp mẫu $1, một lượt quét cho cả bảng. `cot` là một tên hoặc mảng tên; cột thứ i trả ở bí danh
// so<i> (so0, so1, …) để tên cột lạ không lọt vào bí danh.
export function cauDem(schema, bang, cot) {
  const cots = Array.isArray(cot) ? cot : [cot];
  if (cots.length === 0) throw new Error("quet-tien-to-upi: cauDem cần ít nhất một cột");
  const dem = cots.map((c, i) => `count(*) FILTER (WHERE ${trichTen(c)}::text LIKE $1)::bigint AS so${i}`);
  return `SELECT ${dem.join(", ")} FROM ${trichTen(schema)}.${trichTen(bang)}`;
}

const mauChua = (mau) => {
  if (typeof mau !== "string" || mau.length === 0) throw new Error("quet-tien-to-upi: thiếu mẫu LIKE");
  return mau.startsWith("%") ? mau : `%${mau}`;
};

const boQua = (schema, bang) => BO_QUA.some((b) => b.bang === bang && (!b.schema || b.schema === schema));

const tenBang = (schema, bang) => (schema === "public" ? bang : `${schema}.${bang}`);

// Bảng thường (relkind 'r') và bảng phân vùng gốc ('p'); phân vùng con (relispartition) không liệt riêng vì quét gốc đã
// gồm dòng của chúng — tránh đếm hai lần.
const DIEU_KIEN_BANG = `
  c.relkind IN ('r', 'p') AND NOT c.relispartition
  AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast') AND n.nspname NOT LIKE 'pg\\_%'`;

// Mọi cột text, varchar, char, json, jsonb, mảng (kể cả domain trên các kiểu ấy) của mọi bảng thường ngoài schema hệ
// thống, trừ BO_QUA. `kieu` theo cách gọi của information_schema.data_type.
export async function cotCanQuet(client) {
  const { rows } = await client.query(`
    SELECT n.nspname AS schema, c.relname AS bang, a.attname AS cot,
           CASE WHEN bt.typcategory = 'A' THEN 'ARRAY'
                WHEN bt.typname = 'varchar' THEN 'character varying'
                WHEN bt.typname = 'bpchar' THEN 'character'
                ELSE bt.typname END AS kieu
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
      JOIN pg_type t ON t.oid = a.atttypid
      JOIN pg_type bt ON bt.oid = CASE WHEN t.typtype = 'd' THEN t.typbasetype ELSE t.oid END
     WHERE ${DIEU_KIEN_BANG}
       AND (bt.typname IN ('text', 'varchar', 'bpchar', 'json', 'jsonb') OR bt.typcategory = 'A')
     ORDER BY n.nspname, c.relname, a.attnum`);
  return rows.filter((r) => !boQua(r.schema, r.bang));
}

// Quét mọi cột của cotCanQuet, một lượt mỗi bảng; chỉ trả ô so > 0. `bang` mang tiền tố schema khi ngoài public.
export async function quetMoiCot(client, mau) {
  const tham = [mauChua(mau)];
  const theoBang = new Map();
  for (const r of await cotCanQuet(client)) {
    const k = `${r.schema}\u0000${r.bang}`;
    if (!theoBang.has(k)) theoBang.set(k, { schema: r.schema, bang: r.bang, cots: [] });
    theoBang.get(k).cots.push(r.cot);
  }
  const trung = [];
  for (const { schema, bang, cots } of theoBang.values()) {
    const { rows: [d] } = await client.query(cauDem(schema, bang, cots), tham);
    cots.forEach((cot, i) => {
      const so = Number(d[`so${i}`]);
      if (so > 0) trung.push({ bang: tenBang(schema, bang), cot, so });
    });
  }
  return trung;
}

// count(*) mọi bảng thường (kể cả history_*, kể cả bảng trong BO_QUA), khoá `schema.bang`.
export async function demSoDong(client) {
  const { rows: bangs } = await client.query(`
    SELECT n.nspname AS schema, c.relname AS bang
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE ${DIEU_KIEN_BANG}
     ORDER BY n.nspname, c.relname`);
  const ket = {};
  for (const { schema, bang } of bangs) {
    const { rows: [d] } = await client.query(`SELECT count(*)::bigint AS so FROM ${trichTen(schema)}.${trichTen(bang)}`);
    ket[`${schema}.${bang}`] = Number(d.so);
  }
  return ket;
}

// Bốn ô chứa mã nhà theo bảng phủ ca: buildings.upi, field_assertions.value / value_key (mọi field, kể cả dòng đã rút),
// sale_offer_records.field_provenance.
export async function demBonCot(client, mau) {
  const tham = [mauChua(mau)];
  const { rows: [b] } = await client.query(
    `SELECT count(*) FILTER (WHERE upi LIKE $1)::bigint AS so FROM buildings`, tham);
  const { rows: [f] } = await client.query(
    `SELECT count(*) FILTER (WHERE value LIKE $1)::bigint AS fa_value,
            count(*) FILTER (WHERE value_key LIKE lower($1))::bigint AS fa_value_key
       FROM field_assertions`, tham);
  const { rows: [s] } = await client.query(
    `SELECT count(*) FILTER (WHERE field_provenance::text LIKE $1)::bigint AS so FROM sale_offer_records`, tham);
  return {
    buildings_upi: Number(b.so),
    fa_value: Number(f.fa_value),
    fa_value_key: Number(f.fa_value_key),
    sor_provenance: Number(s.so),
  };
}

// Số dòng ba view suy từ mã nhà — phải bằng nhau trước và sau đổi tiền tố.
export async function demView(client) {
  const { rows: [d] } = await client.query(`
    SELECT (SELECT count(*) FROM offer_building)::bigint AS offer_building,
           (SELECT count(*) FROM offer_registry_link)::bigint AS offer_registry_link,
           (SELECT count(*) FROM registry_buildings)::bigint AS registry_buildings`);
  return {
    offer_building: Number(d.offer_building),
    offer_registry_link: Number(d.offer_registry_link),
    registry_buildings: Number(d.registry_buildings),
  };
}

// sha256 hex của các cặp (khoá, giá trị) sắp theo khoá, mỗi cặp một dòng JSON. Khoá chữ sắp theo COLLATE "C" để thứ tự
// không phụ thuộc collation của DB.
async function bam(client, sql) {
  const h = createHash("sha256");
  const { rows } = await client.query(sql);
  for (const r of rows) h.update(`${JSON.stringify([String(r.k), r.v])}\n`);
  return h.digest("hex");
}

// Băm các dòng mà migration 172 đổi: buildings(building_key, upi); field_assertions(id, value) của field
// universal_property_id (kể cả đã rút); sale_offer_records(offer_id, field_provenance::text) mang mã nhà.
export async function bamDongDoi(client) {
  return {
    buildings: await bam(client,
      `SELECT building_key AS k, upi AS v FROM buildings ORDER BY building_key COLLATE "C"`),
    field_assertions: await bam(client,
      `SELECT id AS k, value AS v FROM field_assertions WHERE field = 'universal_property_id' ORDER BY id`),
    sale_offer_records: await bam(client,
      `SELECT offer_id AS k, field_provenance::text AS v FROM sale_offer_records
        WHERE field_provenance::text LIKE '%:upi:1:VN:%' ORDER BY offer_id COLLATE "C"`),
  };
}
