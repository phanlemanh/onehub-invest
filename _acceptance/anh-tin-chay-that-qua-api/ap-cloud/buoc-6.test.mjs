// Test thuần của buoc-6.mjs — vnre.io, cloud, máy thu, lệnh cấp khoá đều giả; host nguồn giả là chuỗi do test đặt.
//   node --test _acceptance/anh-tin-chay-that-qua-api/ap-cloud/buoc-6.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { chay, chuoiDo, CO_TRANG, GOC_THUNG, soatAnh, SO_TRANG, TEP_KHOA, TEP_LUOT, viTriTrang } from "./buoc-6.mjs";

const HOST = ["scontent.nguongia-cdn.example", "www.nguongia.example"];
const KHOA = "vnre_live_KHOAGIA0000000000000000";
const anh = (k) => [{ mediaKey: k, order: 1, mediaUrl: `${GOC_THUNG}${k}.webp`, mediaCategory: "Photo" }];

/** vnre.io giả: mỗi trang 3 tin — 2 S03 (một có ảnh) + 1 S06. `sua(t)` cấy lỗi vào thân trả về. */
function apiGia({ sua = (t) => t, me = { environment: "live", layers: ["L0", "L1", "L2"] }, ct = "image/webp" } = {}) {
  const goi = [];
  const http = async (url, o) => {
    goi.push({ url, auth: o?.headers?.Authorization });
    if (url.startsWith(GOC_THUNG)) return { status: 200, headers: { get: () => ct } };
    const u = new URL(url);
    if (u.pathname === "/v1/me") return { status: 200, json: async () => ({ data: me }) };
    const kind = u.searchParams.get("kind"), off = u.searchParams.get("offset");
    const data = [
      { listingKey: `offer_${kind}_${off}_a`, originatingSystemName: "S03", media: anh(`a${kind}${off}`.padEnd(22, "x")) },
      { listingKey: `offer_${kind}_${off}_b`, originatingSystemName: "S03", media: null },
      { listingKey: `offer_${kind}_${off}_c`, originatingSystemName: "S06", media: null },
    ].map(sua);
    return { status: 200, json: async () => ({ data, meta: { total: data.length } }) };
  };
  return { http, goi };
}
const cloudGia = (coAnh = (keys) => keys.filter((k) => k.endsWith("_a"))) => ({ tong: async () => 10000, coAnh: async (k) => coAnh(k), thuHoi: async () => ({ thu_hoi: true, khach: "disabled" }) });
function boTep(dau = {}) {
  const tep = new Map(Object.entries(dau));
  const mode = new Map();
  return { tep, mode, docTep: (p) => tep.get(p) ?? null, ghiTep: (p, s, m) => { tep.set(p, s); if (m) mode.set(p, m); }, xoaTep: (p) => tep.delete(p) };
}
const chayDo = async (o = {}) => {
  const api = o.api ?? apiGia();
  const t = boTep({ [TEP_KHOA]: `${KHOA}\n` });
  const log = [];
  const ma = await chay(["do"], { http: api.http, cloud: o.cloud ?? cloudGia(), host: async () => o.host ?? HOST, ...t, log: (s) => log.push(s), loi: (s) => log.push(s), bayGio: () => new Date("2026-12-19T01:00:00Z") });
  return { ma, log, api, t };
};

test("viTriTrang: SO_TRANG vị trí tăng dần trong [0, tổng − cỡ trang], cùng hạt cùng kết quả", () => {
  const v = viTriTrang(91572);
  assert.equal(v.length, SO_TRANG);
  assert.ok(v.every((x, i) => x >= 0 && x <= 91572 - CO_TRANG && (i === 0 || x > v[i - 1])));
  assert.deepEqual(viTriTrang(91572), v);
  assert.notDeepEqual(viTriTrang(91572, SO_TRANG, CO_TRANG, "hat-khac"), v);
});

test("chuoiDo + soatAnh: URL đúng gốc qua; sai host, mang host nguồn hay nhãn host → lỗi gọi tên tin, không chứa host", () => {
  const d = chuoiDo(HOST);
  assert.ok(d.includes("nguongia") && d.includes("nguongia-cdn") && !d.includes("www") && !d.includes("example"));
  assert.deepEqual(soatAnh({ listingKey: "o1", media: anh("k".repeat(22)) }, GOC_THUNG, d), []);
  const l = [
    ...soatAnh({ listingKey: "o2", media: [{ mediaUrl: "https://khac.example/a.webp" }] }, GOC_THUNG, d),
    ...soatAnh({ listingKey: "o3", media: [{ mediaUrl: `${GOC_THUNG}x.webp`, mediaKey: "NGUONGIA-1" }] }, GOC_THUNG, d),
  ];
  assert.deepEqual(l, ["tin o2: mediaUrl sai gốc thùng", "tin o3: ảnh mang host nguồn"]);
  assert.ok(!l.join(" ").includes("nguongia"));
});

test("do: đường đạt — số API cạnh kỳ vọng cloud, khoá đi trong header và không in ra, ghi luot-6.json", async () => {
  const { ma, log, api, t } = await chayDo();
  assert.equal(ma, 0, log.join("\n"));
  assert.match(log.find((s) => s.startsWith("do: sale")), /S03 16 · có ảnh qua API 8 \(50\.0%\) · kỳ vọng từ cloud 8 \(50\.0%\) · thiếu 0 · thừa 0/);
  assert.ok(api.goi.filter((g) => !g.url.startsWith(GOC_THUNG)).every((g) => g.auth === `Bearer ${KHOA}`));
  assert.equal(api.goi.filter((g) => g.url.startsWith("https://vnre.io/")).length, 1 + 2 * SO_TRANG);
  assert.ok(!log.join("\n").includes(KHOA) && !t.tep.get(TEP_LUOT).includes(KHOA));
  assert.equal(JSON.parse(t.tep.get(TEP_LUOT)).do.ket_qua.rent_lt.ty_le_api, 50);
  assert.equal(log.at(-1), "do: ĐẠT");
});

test("do: chiều đỏ — URL mang host nguồn (cấy vào thân trả về) → thoát 1 gọi tên tin", async () => {
  const sua = (t) => (t.listingKey.endsWith("sale_0_a") ? { ...t, media: [{ ...t.media[0], mediaUrl: `${GOC_THUNG}x.webp?u=https://www.nguongia.example/p.jpg` }] } : t);
  const off0 = viTriTrang(10000)[0];
  const r = await chayDo({ api: apiGia({ sua: (t) => sua({ ...t, listingKey: t.listingKey.replace(`_${off0}_`, "_0_") }) }) });
  assert.equal(r.ma, 1);
  assert.ok(r.log.some((s) => /ĐỎ {2}tin offer_sale_0_a: ảnh mang host nguồn/.test(s)), r.log.join("\n"));
  assert.ok(!r.log.join(" ").toLowerCase().includes("nguongia"));
});

test("do: chiều đỏ — 0 tin S03 có ảnh, lệch kỳ vọng, URL khác host, nguồn khác có ảnh, ảnh không webp → thoát 1", async () => {
  const khongAnh = await chayDo({ api: apiGia({ sua: (t) => ({ ...t, media: null }) }) });
  assert.equal(khongAnh.ma, 1);
  assert.ok(khongAnh.log.some((s) => /sale: 0 tin S03 có ảnh qua API/.test(s)));
  assert.ok(khongAnh.log.some((s) => /lệch API − kỳ vọng -50\.0 điểm/.test(s)));
  const khacHost = await chayDo({ api: apiGia({ sua: (t) => (t.media ? { ...t, media: [{ mediaUrl: "https://khac.example/anh-tin/a.webp" }] } : t) }) });
  assert.equal(khacHost.ma, 1);
  assert.ok(khacHost.log.some((s) => /mediaUrl sai gốc thùng/.test(s)));
  const s06 = await chayDo({ api: apiGia({ sua: (t) => (t.originatingSystemName === "S06" ? { ...t, media: anh("s".repeat(22)) } : t) }) });
  assert.equal(s06.ma, 1);
  assert.ok(s06.log.some((s) => /nguồn S06 có ảnh/.test(s)));
  const png = await chayDo({ api: apiGia({ ct: "text/html" }) });
  assert.equal(png.ma, 1);
  assert.match(png.log.find((s) => s.startsWith("do: URL thử")), /URL thử 0\/16/);
});

test("do: thiếu khoá → thoát 2, 0 lời gọi; không đọc được host nguồn → thoát 1 trước khi gọi trang", async () => {
  const api = apiGia();
  const t = boTep();
  const save = process.env.VNRE_API_KEY; delete process.env.VNRE_API_KEY;
  assert.equal(await chay(["do"], { http: api.http, cloud: cloudGia(), host: async () => HOST, ...t, log: () => {}, loi: () => {} }), 2);
  if (save !== undefined) process.env.VNRE_API_KEY = save;
  assert.equal(api.goi.length, 0);
  const r = await chayDo({ host: [] });
  assert.equal(r.ma, 1);
  assert.equal(r.api.goi.length, 1, "chỉ /v1/me");
});

test("cap-khoa: không lời → 2, không gọi; có lời → khoá vào tệp 600, không in; đã có tệp → 1; thu-hoi xoá tệp", async () => {
  let goi = 0;
  const taoKhoa = () => { goi++; return { ma: 0, khoa: KHOA, loi: "khoa:tao: khách 11111111-1111-1111-1111-111111111111 · thoả thuận 22222222-2222-2222-2222-222222222222 · khoá 33333333-3333-3333-3333-333333333333 — khoá in dưới đây một lần" }; };
  const t = boTep();
  const log = [];
  const d = { taoKhoa, cloud: cloudGia(), ...t, log: (s) => log.push(s), loi: (s) => log.push(s), bayGio: () => new Date("2026-12-19T01:00:00Z") };
  assert.equal(await chay(["cap-khoa", "--by", "nguoi@vd"], d), 2);
  assert.equal(goi, 0);
  assert.equal(await chay(["cap-khoa", "--da-co-loi-manh", "--by", "nguoi@vd"], d), 0);
  assert.equal(t.tep.get(TEP_KHOA), `${KHOA}\n`);
  assert.equal(t.mode.get(TEP_KHOA), 0o600);
  const l6 = JSON.parse(t.tep.get(TEP_LUOT));
  assert.deepEqual([l6.khoa.khoa_id, l6.khoa.het_han, l6.khoa.lop.join(",")], ["33333333-3333-3333-3333-333333333333", "2026-12-26T01:00:00.000Z", "L0,L1,L2"]);
  assert.ok(!log.join("\n").includes(KHOA) && !t.tep.get(TEP_LUOT).includes(KHOA));
  assert.equal(await chay(["cap-khoa", "--da-co-loi-manh", "--by", "nguoi@vd"], d), 1);
  assert.equal(goi, 1);
  assert.equal(await chay(["thu-hoi"], d), 2);
  assert.equal(await chay(["thu-hoi", "--da-co-loi-manh"], d), 0);
  assert.equal(t.tep.has(TEP_KHOA), false);
  const hong = boTep();
  assert.equal(await chay(["cap-khoa", "--da-co-loi-manh", "--by", "x"], { ...d, ...hong, taoKhoa: () => ({ ma: 1, khoa: "", loi: "ghi DB lỗi" }) }), 1);
  assert.equal(hong.tep.has(TEP_KHOA), false);
});

test("kiem-ket-qua: tệp kết quả thật đã commit qua, không mạng, không DB", async () => {
  const log = [];
  const http = async () => { throw new Error("không được gọi mạng"); };
  const ma = await chay(["kiem-ket-qua"], { http, host: async () => { throw new Error("không được đọc DB"); }, log: (s) => log.push(s), loi: (s) => log.push(s) });
  assert.equal(ma, 0, log.join("\n"));
  assert.match(log.find((s) => s.includes(" sale ")), /có ảnh qua API 58 \(58%\) · kỳ vọng cloud 58 \(58%\)/);
  assert.equal(log.at(-1), "kiem-ket-qua: ĐẠT");
});

test("kiem-ket-qua: chiều đỏ — tệp đổi sau lượt đo, lệch kỳ vọng, URL thử hỏng, chưa thu hồi, khoá L3 → thoát 1", async () => {
  const goc = JSON.parse(readFileSync(TEP_LUOT, "utf8"));
  const chayVoi = async (sua, bamKhop = true) => {
    const l = structuredClone(goc); sua(l);
    const tho = JSON.stringify(l, null, 2) + "\n";
    const log = [];
    const ma = await chay(["kiem-ket-qua"], { docTep: () => tho, bam: bamKhop ? createHash("sha256").update(tho).digest("hex") : undefined, log: (s) => log.push(s), loi: (s) => log.push(s) });
    return { ma, log: log.join("\n") };
  };
  assert.equal((await chayVoi(() => {})).ma, 0);
  const doi = await chayVoi((l) => { l.do.ket_qua.sale.co_anh_api = 99; }, false);
  assert.equal(doi.ma, 1); assert.match(doi.log, /luot-6.json đổi sau lượt đo/);
  const lech = await chayVoi((l) => { l.do.ket_qua.rent_lt.ty_le_api = 30; });
  assert.equal(lech.ma, 1); assert.match(lech.log, /rent_lt: lệch API − kỳ vọng -14\.2 điểm/);
  const url = await chayVoi((l) => { l.do.url_thu.dat = 19; });
  assert.equal(url.ma, 1); assert.match(url.log, /URL thử 19\/20/);
  const th = await chayVoi((l) => { l.thu_hoi.thu_hoi = false; });
  assert.equal(th.ma, 1); assert.match(th.log, /khoá đo chưa thu hồi/);
  const l3 = await chayVoi((l) => { l.do.lop.push("L3"); });
  assert.equal(l3.ma, 1); assert.match(l3.log, /có L3/);
  const khong = await chayVoi((l) => { l.do.ket_qua.sale.co_anh_api = 0; l.do.ket_qua.sale.ty_le_api = 0; l.do.ket_qua.sale.ty_le_ky_vong = 0; });
  assert.equal(khong.ma, 1); assert.match(khong.log, /sale: 0 tin S03 có ảnh qua API/);
});
