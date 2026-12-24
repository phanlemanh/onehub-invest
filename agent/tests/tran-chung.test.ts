// tran-chung.test.ts — HT87 trần chung tiền model, phần thuần (không DB; ca thử lại dùng một cổng nối vào là đứt): luật xét trần, ngày và tháng giờ Việt Nam, cách tính tiền
// của một lần gửi, nhận lỗi trần qua lớp bọc. E3 của hồ sơ tran-chung-tien-model đo cùng luật này.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type AddressInfo } from "node:net";
import {
  type CauHinhTran, type Nhom, type Tong, LoiHetTranChung, LoiTranKhongDocDuoc, kyVN, laLoiTran, maThoatTran, napCauHinhTran, nhomCua, taoLopTran, timLoiTran, tinhTien, xetTran,
} from "../src/runtime/tran-chung.js";

const CH = napCauHinhTran();
const tong = (l: number, k: number, h: number, thang?: Partial<Record<Nhom, number>>): Tong => ({
  ngay: { doc_lan_mot: l, viec_khac: k, doc_lan_hai: h },
  thang: { doc_lan_mot: l, viec_khac: k, doc_lan_hai: h, ...thang },
});
const NHOM: Nhom[] = ["doc_lan_mot", "viec_khac", "doc_lan_hai"];

/** Một nhóm tiêu từng lời 0,01 USD tới khi bị từ chối; trả tổng ngày lúc bị từ chối. */
function tieuToiKhiDung(t: Tong, nhom: Nhom, ch: CauHinhTran = CH, conNgay = 1): number {
  for (let i = 0; i < 100_000; i++) {
    const r = xetTran(t, ch, { nhom, uocUsd: 0.01, conNgay });
    if (r) return r.daChiUsd;
    t.ngay[nhom] += 0.01;
    t.thang[nhom] += 0.01;
  }
  throw new Error("không bao giờ dừng");
}
const gan = (a: number, b: number, sai = 0.011) => assert.ok(Math.abs(a - b) <= sai, `dừng ở ${a.toFixed(2)}, chờ ${b}`);

test("cấu hình: 20 USD một ngày, 500 một tháng, chừa 10 và 2, báo ở 80%", () => {
  assert.equal(CH.ngay_usd, 20);
  assert.equal(CH.thang_usd, 500);
  assert.deepEqual(CH.chua_usd, { doc_lan_mot: 10, viec_khac: 2 });
  assert.equal(CH.bao_o, 0.8);
  assert.equal(nhomCua(CH, "doc-gop-s03"), "doc_lan_mot");
  assert.equal(nhomCua(CH, "việc chưa khai"), "viec_khac");
});

/** E3: khi hai nhóm trên đã dùng hết phần chừa, ba mức dừng là 8, 10 (cộng đọc lần hai) và 20. */
function thuTuNgay(ch: CauHinhTran) {
  const t = tong(0, 0, 0);
  const hai = tieuToiKhiDung(t, "doc_lan_hai", ch);
  assert.ok(hai < 19.9, "lần hai chưa dừng khi lần một dừng");
  gan(hai, 8);
  gan(tieuToiKhiDung(t, "viec_khac", ch), 10);
  gan(tieuToiKhiDung(t, "doc_lan_mot", ch), 20);
}
test("E3 thứ tự dừng trong ngày: đọc lần hai ở 8, việc khác cộng lần hai ở 10, đọc lần một ở 20", () => thuTuNgay(CH));
test("E3 chiều đỏ: phần chừa bằng 0 thì ba nhóm dừng cùng lúc", () => {
  assert.throws(() => thuTuNgay({ ...CH, chua_usd: { doc_lan_mot: 0, viec_khac: 0 } }), /lần hai chưa dừng khi lần một dừng/);
});

test("E3 đọc lần một mới dùng 5,7: lần hai vẫn dừng ở 8, việc khác cộng lần hai vẫn dừng ở 10", () => {
  const t = tong(5.7, 0, 0);
  tieuToiKhiDung(t, "doc_lan_hai");
  gan(t.ngay.doc_lan_hai, 8);
  tieuToiKhiDung(t, "viec_khac");
  gan(t.ngay.doc_lan_hai + t.ngay.viec_khac, 10);
  tieuToiKhiDung(t, "doc_lan_mot");
  gan(t.ngay.doc_lan_mot + t.ngay.doc_lan_hai + t.ngay.viec_khac, 20);
});

test("E3 đọc lần một đã quá phần chừa 10: phần còn lại chia tới 20, không nhóm nào vượt 20", () => {
  const t = tong(12, 0, 0);
  gan(tieuToiKhiDung(t, "doc_lan_hai"), 18);
  gan(tieuToiKhiDung(t, "viec_khac"), 20);
});

for (const conNgay of [31, 16, 1]) {
  test(`E3 trần tháng, còn ${conNgay} ngày: đọc lần hai dừng trước, việc khác kế tiếp, đọc lần một tới đủ 500`, () => {
    // Đầu ngày, trong ngày chưa chi gì: chừa trọn hôm nay cộng các ngày sau.
    const chuaHai = 12 * conNgay, chuaKhac = 10 * conNgay;
    const o = (nhom: Nhom, thang: number) => xetTran(tong(0, 0, 0, { viec_khac: thang }), CH, { nhom, uocUsd: 0.01, conNgay });
    assert.equal(o("doc_lan_hai", 500 - chuaHai - 0.02), null);
    assert.equal(o("doc_lan_hai", 500 - chuaHai)?.ky, "thang");
    assert.equal(o("viec_khac", 500 - chuaHai), null);
    assert.equal(o("viec_khac", 500 - chuaKhac)?.ky, "thang");
    assert.equal(o("doc_lan_mot", 499.98), null);
    assert.equal(o("doc_lan_mot", 499.995)?.ky, "thang");
  });
}

test("từ chối mang kỳ, số đã chi và trần; hết cả hai kỳ thì báo tháng", () => {
  assert.deepEqual(xetTran(tong(19.995, 0, 0), CH, { nhom: "doc_lan_mot", uocUsd: 0.01, conNgay: 5 }), { ky: "ngay", daChiUsd: 19.995, tranUsd: 20 });
  assert.equal(xetTran(tong(20, 0, 0, { doc_lan_mot: 500 }), CH, { nhom: "doc_lan_mot", uocUsd: 0.01, conNgay: 5 })?.ky, "thang");
  assert.equal(xetTran(tong(19.98, 0, 0), CH, { nhom: "doc_lan_mot", uocUsd: 0.02, conNgay: 1 }), null, "vừa đủ 20 thì được");
});
test("mức ước không phải số dương hữu hạn thì từ chối bằng lỗi, không coi là 0", () => {
  for (const uocUsd of [NaN, Infinity, -1]) {
    for (const nhom of NHOM) assert.throws(() => xetTran(tong(0, 0, 0), CH, { nhom, uocUsd, conNgay: 1 }), /ước/);
  }
});

test("ngày, tháng, số ngày còn lại và giờ mở lại theo giờ Việt Nam", () => {
  assert.deepEqual(kyVN(new Date("2026-12-23T16:59:59Z")), { ngay: "2026-12-23", thang: "2026-12", conNgay: 9, moLaiNgay: "2026-12-23T17:00:00.000Z", moLaiThang: "2026-12-31T17:00:00.000Z" });
  assert.equal(kyVN(new Date("2026-12-23T17:00:00Z")).ngay, "2026-12-24");
  assert.equal(kyVN(new Date("2026-12-31T17:00:00Z")).thang, "2027-01");
  assert.equal(kyVN(new Date("2026-12-31T16:59:59Z")).conNgay, 1);
  assert.equal(kyVN(new Date("2028-02-10T00:00:00Z")).conNgay, 20);
});

test("tiền của một lần gửi: số nhà cung cấp báo, rồi token, lỗi HTTP là 0, còn lại mức giữ", () => {
  const gia = { vao: 0.1, ra: 0.5, nguong: 100_000, vaoTren: 0.5, raTren: 2.5 };
  const t = (b: Parameters<typeof tinhTien>[0]) => tinhTien(b, 0.05, gia);
  assert.deepEqual(t({ http: 200, tien: { usd: 0.002, vao: 1000, ra: 1000 } }), { usd: 0.002, cach: "nha-cung-cap" });
  assert.deepEqual(t({ http: 200, tien: { vao: 100_000, ra: 1000 } }), { usd: 0.0105, cach: "token" });
  assert.deepEqual(t({ http: 200, tien: { vao: 100_001, ra: 1000 } }), { usd: 0.0525005, cach: "token" });
  assert.deepEqual(t({ http: 200, tien: { vao: 1000 } }), { usd: 0.05, cach: "muc-giu" }, "thiếu token ra");
  assert.deepEqual(t({ http: 402 }), { usd: 0, cach: "loi-http" });
  assert.deepEqual(t({ http: 500 }), { usd: 0, cach: "loi-http" });
  assert.deepEqual(t({}), { usd: 0.05, cach: "muc-giu" }, "không có trả lời");
  assert.deepEqual(t({ http: 200 }), { usd: 0.05, cach: "muc-giu" });
  assert.deepEqual(t({ chuaGui: true }), { usd: 0, cach: "chua-gui" });
  assert.deepEqual(t({ chuaNoi: true }), { usd: 0, cach: "chua-gui" });
});

test("lỗi trần nhận ra được qua lớp bọc của SDK; mã thoát đúng cho từng loại", () => {
  const het = new LoiHetTranChung({ ky: "ngay", nhom: "viec_khac", daChiUsd: 10, tranUsd: 20, moLaiLuc: "2026-12-23T17:00:00.000Z" });
  const khong = new LoiTranKhongDocDuoc("khong-co-gia", "model x");
  assert.equal(het.lop, "het-tran-chung");
  assert.match(het.message, /hết trần chung ngày/);
  assert.match(khong.message, /khong-co-gia/);
  assert.equal(laLoiTran(new Error("bọc", { cause: het })), true);
  assert.equal(timLoiTran(Object.assign(new Error("retry"), { lastError: khong })), khong);
  assert.equal(laLoiTran(new Error("khác")), false);
  const vong = new Error("vòng") as Error & { cause?: unknown };
  vong.cause = vong;
  assert.equal(laLoiTran(vong), false);
  assert.equal(maThoatTran(het, 3), 3);
  assert.equal(maThoatTran(new Error("b", { cause: khong }), 3), 7);
});

test("DB chớp: giữ chỗ thử lại hai lần rồi mới báo không nối được, không gửi gì", async () => {
  let noi = 0;
  const sv = createServer((k) => { noi++; k.destroy(); });
  await new Promise<void>((r) => sv.listen(0, "127.0.0.1", r));
  const l = taoLopTran({ url: `postgres://127.0.0.1:${(sv.address() as AddressInfo).port}/x`, choNoiLaiMs: [5, 5] });
  let gui = 0;
  const goi = (signal?: AbortSignal) => l.goiCoTran({ viec: "doc-gop-s03", model: "anthropic:claude-haiku-5-5", uocUsd: 1, diaChi: "http://127.0.0.1:1/", soLanGui: 0, signal }, async () => { gui++; });
  try {
    await assert.rejects(goi(), (e) => e instanceof LoiTranKhongDocDuoc && e.lyDo === "khong-noi-duoc-db");
    assert.deepEqual([noi, gui], [3, 0]);
    // người gọi đã huỷ thì không thử lại
    await assert.rejects(goi(AbortSignal.abort()), (e) => e instanceof LoiTranKhongDocDuoc);
    assert.deepEqual([noi, gui], [4, 0]);
  } finally {
    await l.dong();
    await new Promise((r) => sv.close(r));
  }
});
