// dong-bo-gia.ts — HT87: so giá model trong agent/config/*.json với bảng ai_model_prices, in từng dòng lệch; có --ghi thì sửa bảng theo tệp.
//   node --import tsx scripts/dong-bo-gia.ts [--ghi]
// Thoát 0 khi khớp hay đã ghi · 1 khi lệch mà chưa ghi · 2 cờ lạ. Dòng của model không có trong tệp cấu hình thì để nguyên. Không gọi model.
import pg from "pg";
import { modelSo } from "../src/enrich/doc-gop-s03/cau-hinh.js";
import { cungGia, docGiaCauHinh, giaTuBang, maChuan, type GiaModel } from "../src/runtime/gia-model.js";
import { urlSoTien } from "../src/runtime/tran-chung.js";

const co = process.argv.slice(2);
if (co.some((x) => x !== "--ghi")) {
  console.error("cách dùng: dong-bo-gia.ts [--ghi]");
  process.exit(2);
}
const ghi = co.includes("--ghi");
const viet = (g: GiaModel) => `${g.vao}/${g.ra}${g.nguong === null ? "" : `, trên ${g.nguong} token ${g.vaoTren}/${g.raTren}`}`;

const c = new pg.Client({ connectionString: urlSoTien() });
await c.connect();
try {
  const tep = docGiaCauHinh();
  const { rows } = await c.query("SELECT model, gia_vao, gia_ra, nguong_token, gia_vao_tren, gia_ra_tren FROM ai_model_prices");
  const bang = new Map<string, GiaModel>(rows.map((r) => [r.model, giaTuBang(r)]));
  // Khoá đang có trong bảng, và khoá mà bộ gọi sẽ dùng cho từng model của cấu hình.
  const khoa = new Set([...bang.keys(), ...[...tep.keys()].flatMap((ma) => [modelSo(ma, "gateway"), modelSo(ma, "anthropic")].filter((k) => maChuan(k) === ma && k !== `anthropic:${ma}`))]);
  const lech = [...khoa].sort().flatMap((k) => {
    const t = tep.get(maChuan(k)), b = bang.get(k);
    return t && !(b && cungGia(t, b)) ? [{ k, t, b }] : [];
  });
  for (const { k, t, b } of lech) console.log(`${k}: bảng ${b ? viet(b) : "chưa có"} → tệp ${viet(t)}`);
  if (lech.length === 0) console.log("dong-bo-gia: bảng khớp tệp cấu hình");
  else if (!ghi) {
    console.log(`dong-bo-gia: ${lech.length} dòng lệch, chưa ghi (thêm --ghi để ghi)`);
    process.exitCode = 1;
  } else {
    await c.query("BEGIN");
    for (const { k, t } of lech) {
      await c.query(
        `INSERT INTO ai_model_prices (model, gia_vao, gia_ra, nguong_token, gia_vao_tren, gia_ra_tren, ghi_chu) VALUES ($1, $2, $3, $4, $5, $6, 'đồng bộ từ agent/config')
         ON CONFLICT (model) DO UPDATE SET gia_vao = $2, gia_ra = $3, nguong_token = $4, gia_vao_tren = $5, gia_ra_tren = $6`,
        [k, t.vao, t.ra, t.nguong, t.vaoTren, t.raTren]);
    }
    await c.query("COMMIT");
    console.log(`dong-bo-gia: đã ghi ${lech.length} dòng`);
  }
} finally {
  await c.end();
}
