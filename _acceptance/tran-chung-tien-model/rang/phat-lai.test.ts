// phat-lai.test.ts — E7(a) (AC-7): phát lại mọi lời gọi của tháng 12/2026 theo thời gian qua luật xét trần thật, với trần thật. Không lời nào bị
// từ chối, tức trần không đổi gì ở mức dùng thường ngày. Mức ước cố ý cao: bốn lời bay cùng lúc, mỗi lời bốn byte một token, token ra kịch trần.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import pg from "../../../agent/node_modules/pg/lib/index.js";
import { docGiaCauHinh, maChuan, tienToken, type GiaModel } from "../../../agent/src/runtime/gia-model.js";
import { kyVN, napCauHinhTran, nhomCua, xetTran, type CauHinhTran, type Tong } from "../../../agent/src/runtime/tran-chung.js";

const THANG = "2026-12";
let db: pg.Client;
let loi: { at: Date; viec: string; model: string; vao: number | null; ra: number | null }[] = [];
before(async () => {
  db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  loi = (await db.query(`SELECT at, viec, model, input_tokens AS vao, output_tokens AS ra FROM ai_calls
    WHERE at >= '2026-12-01T00:00:00+07' AND at < '2027-01-01T00:00:00+07' ORDER BY at, id`)).rows;
});
after(() => db.end());

const khong = () => ({ doc_lan_mot: 0, viec_khac: 0, doc_lan_hai: 0 });
function phatLai(c: CauHinhTran) {
  const gia = docGiaCauHinh();
  const laMay = (m: string) => /^mtplx:|local/.test(m);
  const t: Tong = { ngay: khong(), thang: khong() };
  let ngay = "", tuChoi = 0, lon = 0, thieuGia = 0;
  const theoNgay = new Map<string, number>();
  for (const l of loi) {
    const ky = kyVN(l.at);
    assert.equal(ky.thang, THANG);
    if (ky.ngay !== ngay) { ngay = ky.ngay; t.ngay = khong(); }
    const g: GiaModel | undefined = gia.get(maChuan(l.model));
    if (!g) { if (!laMay(l.model)) thieuGia++; continue; }
    const nhom = nhomCua(c, l.viec);
    if (xetTran(t, c, { nhom, uocUsd: 4 * tienToken(g, 4 * (l.vao ?? 0), 8000), conNgay: ky.conNgay })) { tuChoi++; continue; }
    const usd = tienToken(g, l.vao ?? 0, l.ra ?? 0);
    t.ngay[nhom] += usd;
    t.thang[nhom] += usd;
    theoNgay.set(ngay, (theoNgay.get(ngay) ?? 0) + usd);
    lon = Math.max(lon, theoNgay.get(ngay)!);
  }
  return { tuChoi, thieuGia, thang: Object.values(t.thang).reduce((a, b) => a + b, 0), lon };
}
test("E7(a) phát lại tháng 12: hơn 90.000 lời, 0 lời bị từ chối", async () => {
  const { rows: [r] } = await db.query("SELECT count(*)::int AS n FROM ai_calls WHERE (at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= '2026-12-01' AND (at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date < '2027-01-01'");
  const k = phatLai(napCauHinhTran());
  console.log(`# phát lại ${loi.length} lời tháng ${THANG}: ${k.thang.toFixed(2)} USD cả tháng, ngày cao nhất ${k.lon.toFixed(2)} USD, ${k.tuChoi} lời bị từ chối`);
  assert.equal(loi.length, r.n);
  assert.ok(loi.length > 90_000, `chỉ có ${loi.length} lời`);
  assert.equal(k.thieuGia, 0);
  assert.equal(k.tuChoi, 0, `${k.tuChoi} lời bị từ chối`);
});
test("E7(a) chiều đỏ: trần ngày 5 USD thì có lời bị từ chối", () => {
  const k = phatLai({ ...napCauHinhTran(), ngay_usd: 5 });
  console.log(`# trần ngày 5 USD: ${k.tuChoi} lời bị từ chối`);
  assert.ok(k.tuChoi > 0);
});
