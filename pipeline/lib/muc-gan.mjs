// muc-gan.mjs — DA14 chi-so-muc-gan: phân bố tin đang rao theo mức gắn (CONTEXT.md «Mức gắn») theo nguồn × vùng × loại nhà, và
// cảnh báo khi tỉ lệ cộng dồn của một mức ở một ô nhỏ nhất tụt từ 5 điểm % so với trung bình bảy ngày trước.
// Bên ghi là do-hang-ngay.mjs (dòng `do1-muc-gan` của dq_check_results, một dòng mỗi ngày VN). Thiết kế:
// docs/superpowers/specs/2026-12-01-chi-so-muc-gan-design.md. Số tính ở đây (luật 10), app chỉ đọc.
//
// Mỗi tin vào đúng một ô — mức sâu nhất. Tỉ lệ cộng dồn của mức X = (tin ở mức X hoặc sâu hơn) / tin của ô: tin đi từ toà xuống trục
// không làm tỉ lệ nào giảm, nên cảnh báo đặt trên tỉ lệ cộng dồn; và chỉ ở ô nhỏ nhất, để đổi cơ cấu nguồn/vùng/loại không bật đỏ.

/** Tám ô theo thứ tự từ sâu tới nông; sáu ô đầu là sáu mức gắn, hai ô cuối là «chưa gắn» (chỉ tới tỉnh, chưa có khu vực). */
export const MUC = ["can", "truc", "toa", "phan_khu", "du_an", "phuong", "chi_tinh", "khong_kv"];
/** Số mức gắn thật (ô có tỉ lệ cộng dồn và có thể cảnh báo). */
export const SO_MUC_GAN = 6;
/** Hỏi-2 Cổng Phạm vi: 30 tin, 3 ngày lịch sử. Ngưỡng 5 điểm, cửa sổ 7 ngày: ghi_chu hàng DA14. */
export const NGUONG = { diem: 5, tin_toi_thieu: 30, ngay_toi_thieu: 3, cua_so: 7 };
export const NGUON = ["S03", "S05", "S06"];
const TAT = "*";

/** Bảng gắn có mặt chưa (DB chưa áp 105/117/131 thì mức tương ứng rỗng, không lỗi). */
export async function bangCo(client) {
  const { rows: [r] } = await client.query(
    `SELECT to_regclass('offer_project') IS NOT NULL AS p, to_regclass('offer_building') IS NOT NULL AS b,
            to_regclass('offer_unit') IS NOT NULL AS u`);
  return r;
}

/**
 * Câu đếm: (nguồn, vùng, loại, mức) → số tin. Đột biến cho chiều đỏ của thước (AC-1): `dem-xung-dot` coi dòng xung đột là gắn toà
 * (view offer_building để muc NULL ở dòng ấy, nên chỉ nới status thì không đổi số nào),
 * `tinh-la-phuong` coi khu cấp tỉnh là phường, `dem-tin-nghi` đếm cả tin đã nghỉ.
 */
export function sqlDem({ co = { p: true, b: true, u: true }, dotBien } = {}) {
  const tin = dotBien === "dem-tin-nghi" ? "sale_offer_records" : "sale_offers";
  const laPhuong = dotBien === "tinh-la-phuong" ? "a.id IS NOT NULL" : "a.region_type = 'submarket'";
  const u = co.u
    ? "SELECT offer_id, max(CASE muc WHEN 'can' THEN 5 WHEN 'truc' THEN 4 ELSE 0 END) AS m FROM offer_unit WHERE status = 'gan' GROUP BY 1"
    : "SELECT NULL::text AS offer_id, 0 AS m WHERE false";
  const b = !co.b ? "SELECT NULL::text AS offer_id, 0 AS m WHERE false"
    : dotBien === "dem-xung-dot"
      ? "SELECT offer_id, max(CASE WHEN status = 'xung_dot' THEN 3 WHEN muc = 'toa' THEN 3 WHEN muc = 'vung' THEN 2 ELSE 0 END) AS m FROM offer_building WHERE status IN ('gan', 'xung_dot') GROUP BY 1"
      : "SELECT offer_id, max(CASE muc WHEN 'toa' THEN 3 WHEN 'vung' THEN 2 ELSE 0 END) AS m FROM offer_building WHERE status = 'gan' GROUP BY 1";
  const p = co.p
    ? "SELECT DISTINCT offer_id FROM offer_project WHERE status = 'mot_du_an'"
    : "SELECT NULL::text AS offer_id WHERE false";
  return `WITH u AS (${u}), b AS (${b}), p AS (${p})
    SELECT o.source AS nguon,
           coalesce(CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END, 'chua-ro') AS vung,
           coalesce(nullif(o.property_type, ''), 'unknown') AS loai,
           CASE WHEN u.m = 5 THEN 'can' WHEN u.m = 4 THEN 'truc' WHEN b.m = 3 THEN 'toa' WHEN b.m = 2 THEN 'phan_khu'
                WHEN p.offer_id IS NOT NULL THEN 'du_an' WHEN ${laPhuong} THEN 'phuong'
                WHEN a.id IS NOT NULL THEN 'chi_tinh' ELSE 'khong_kv' END AS muc,
           count(*)::int AS n
      FROM ${tin} o
      LEFT JOIN areas a ON a.id = o.area_id
      LEFT JOIN u ON u.offer_id = o.offer_id
      LEFT JOIN b ON b.offer_id = o.offer_id
      LEFT JOIN p ON p.offer_id = o.offer_id
     WHERE o.source = ANY ($1)
     GROUP BY 1, 2, 3, 4`;
}

const khoa = (c) => `${c.nguon}|${c.vung}|${c.loai}`;
const r1 = (x) => Math.round(x * 10) / 10;

/** Dòng đếm → ô nhỏ nhất `o` và dòng gộp `gop` ((nguồn,*,*), (nguồn,vùng,*), (nguồn,*,loại)); xếp theo nguồn rồi số tin giảm. */
export function dungO(rows) {
  const o = new Map(), gop = new Map();
  const cong = (m, k, muc, n) => {
    if (!m.has(k.key)) m.set(k.key, { nguon: k.nguon, vung: k.vung, loai: k.loai, tong: 0, n: MUC.map(() => 0) });
    const c = m.get(k.key);
    c.n[MUC.indexOf(muc)] += n;
    c.tong += n;
  };
  for (const r of rows) {
    if (!MUC.includes(r.muc)) throw new Error(`muc-gan: mức lạ ${r.muc}`);
    const n = Number(r.n);
    const ks = [
      [o, { nguon: r.nguon, vung: r.vung, loai: r.loai }],
      [gop, { nguon: r.nguon, vung: TAT, loai: TAT }],
      [gop, { nguon: r.nguon, vung: r.vung, loai: TAT }],
      [gop, { nguon: r.nguon, vung: TAT, loai: r.loai }],
    ];
    for (const [m, k] of ks) cong(m, { ...k, key: khoa(k) }, r.muc, n);
  }
  const xep = (a, b) => a.nguon.localeCompare(b.nguon) || b.tong - a.tong || khoa(a).localeCompare(khoa(b));
  return { o: [...o.values()].sort(xep), gop: [...gop.values()].sort(xep) };
}

/** Tỉ lệ cộng dồn (%) của sáu mức gắn: phần tử k = tin ở mức 0..k / tổng. Đột biến `theo-muc-sau-nhat`: tỉ lệ riêng từng mức. */
export function congDon(c, { dotBien } = {}) {
  const ra = [];
  let s = 0;
  for (let k = 0; k < SO_MUC_GAN; k++) {
    s += c.n[k];
    const tu = dotBien === "theo-muc-sau-nhat" ? c.n[k] : s;
    ra.push(c.tong ? (100 * tu) / c.tong : 0);
  }
  return ra;
}

/** Ngày VN cách `ngay` d ngày ("YYYY-MM-DD"). */
export const luiNgay = (ngay, d) => new Date(Date.parse(`${ngay}T00:00:00Z`) - d * 86400e3).toISOString().slice(0, 10);

/**
 * Cảnh báo của ngày `ngay` từ ô hôm nay và lịch sử `[{ngay, o}]` (dòng do1-muc-gan các ngày trước). Ô nhỏ nhất dưới 30 tin →
 * `o-nho`; có dưới 3 ngày số trong cửa sổ D−7…D−1 → `chua-du-ngay`; còn lại so từng mức: trung bình tỉ lệ cộng dồn các ngày có số
 * − hôm nay ≥ 5,0 điểm → một mục. Đột biến: `canh-bao-gop` xét cả dòng gộp, `nguong-6` ngưỡng 6 điểm, `bo-cua-so` lấy mọi ngày
 * lịch sử, `theo-muc-sau-nhat` (qua congDon).
 */
export function canhBao({ o, gop = [] }, lichSu, ngay, { dotBien, nguong = NGUONG } = {}) {
  const tu = luiNgay(ngay, nguong.cua_so);
  const ngayLs = lichSu
    .filter((d) => d.ngay < ngay && (dotBien === "bo-cua-so" || d.ngay >= tu))
    .map((d) => ({ ngay: d.ngay, o: new Map([...(d.o ?? []), ...(d.gop ?? [])].map((c) => [khoa(c), c])) }));
  const diem = dotBien === "nguong-6" ? 6 : nguong.diem;
  const canh_bao = [];
  const bo_qua = { "o-nho": 0, "chua-du-ngay": 0 };
  const xet = dotBien === "canh-bao-gop" ? [...o, ...gop] : o;
  for (const c of xet) {
    if (c.tong < nguong.tin_toi_thieu) { bo_qua["o-nho"]++; continue; }
    const cu = ngayLs.map((d) => d.o.get(khoa(c))).filter((x) => x && x.tong > 0);
    if (cu.length < nguong.ngay_toi_thieu) { bo_qua["chua-du-ngay"]++; continue; }
    const nay = congDon(c, { dotBien });
    const tb = MUC.slice(0, SO_MUC_GAN).map((_, k) => cu.reduce((s, x) => s + congDon(x, { dotBien })[k], 0) / cu.length);
    for (let k = 0; k < SO_MUC_GAN; k++) {
      const giam = r1(tb[k] - nay[k]);
      if (giam >= diem) {
        canh_bao.push({ nguon: c.nguon, vung: c.vung, loai: c.loai, muc: MUC[k], hom_nay: r1(nay[k]), tb7: r1(tb[k]), giam, so_ngay: cu.length });
      }
    }
  }
  return { canh_bao, bo_qua };
}

/** Lịch sử: dòng do1-muc-gan mới nhất của mỗi ngày trong D−7…D−1 (đọc thêm một ngày để đột biến bo-cua-so thấy D−8). */
export async function docLichSu(client, ngay, { cuaSo = NGUONG.cua_so, dotBien } = {}) {
  // Ngày của dòng là detail.ngay (ngày VN của lượt đo), không phải ngày UTC của checked_at. Đột biến `lich-su-theo-checked-at` (DA14 E13).
  const ngayDong = dotBien === "lich-su-theo-checked-at"
    ? "to_char(checked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')" : "detail::jsonb ->> 'ngay'";
  const { rows } = await client.query(
    `SELECT DISTINCT ON (${ngayDong}) detail::jsonb AS d, ${ngayDong} AS ngay FROM dq_check_results
      WHERE check_name = 'do1-muc-gan' AND ${ngayDong} >= $1 AND ${ngayDong} < $2
      ORDER BY ${ngayDong}, checked_at DESC, id DESC`, [luiNgay(ngay, cuaSo + 1), ngay]);
  return rows.map((r) => ({ ngay: r.ngay, o: r.d.o ?? [], gop: r.d.gop ?? [] }));
}

/** Dòng dq `do1-muc-gan` của ngày (chưa ghi; do-hang-ngay ghi cùng bốn dòng DO1). */
export async function mucGan(client, ngay, { dotBien } = {}) {
  const co = await bangCo(client);
  const { rows } = await client.query(sqlDem({ co, dotBien }), [NGUON]);
  const bang = dungO(rows);
  const lich = await docLichSu(client, ngay, { cuaSo: dotBien === "bo-cua-so" ? 3650 : NGUONG.cua_so, dotBien });
  const { canh_bao, bo_qua } = canhBao(bang, lich, ngay, { dotBien });
  const thieu = Object.entries(co).filter(([, v]) => !v).map(([k]) => ({ p: "offer_project", b: "offer_building", u: "offer_unit" })[k]);
  return {
    check_name: "do1-muc-gan", entity: "tat-ca", status: dotBien === "luon-warn" ? "warn" : dotBien === "luon-pass" ? "pass" : canh_bao.length ? "warn" : "pass",
    detail: { ngay, muc: MUC, o: bang.o, gop: bang.gop, canh_bao, bo_qua, so_ngay_ls: lich.filter((d) => d.ngay >= luiNgay(ngay, NGUONG.cua_so)).length, nguong: NGUONG,
      ...(thieu.length ? { thieu_bang: thieu } : {}) },
  };
}
