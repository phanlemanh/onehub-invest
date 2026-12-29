// thu-thap.mjs — E13 (AC-6): trang Thu thập trước và sau vòng giống hệt; đổi sổ thì đúng nguồn ấy mất số.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cayHienTai, caySua, cayTruoc, datQuyen, doTrong } from "./ban-sao.mjs";

const doTrang = (t) => doTrong(t, "app", "mat-thu-thap.mts", { DATABASE_URL: "postgres://127.0.0.1:1/khong" });
const chu = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const dem = (s, n) => (s.match(new RegExp(`(?<![\\d.])${n}(?![\\d.])`, "g")) ?? []).length;
const truoc = doTrang(cayTruoc()), sau = doTrang(cayHienTai());
const doi06 = doTrang(caySua("tt-S06", (q) => datQuyen(q, "S06", "listings", ["calibration"])));
const mo02 = doTrang(caySua("tt-S02", (q) => datQuyen(q, "S02", "listings", ["internal"])));
for (const canh of ["máy thu", "máy chủ"]) {
  assert.ok(chu(sau[canh].html).length > 500, `${canh}: trang rỗng`);
  assert.equal(chu(sau[canh].html), chu(truoc[canh].html), `${canh}: chữ hiện đổi so với trước vòng`);
  assert.equal(sau[canh].props, truoc[canh].props, `${canh}: dữ liệu gửi trình duyệt đổi`);
  for (const [noi, x] of [["chữ hiện", (t) => chu(t[canh].html)], ["dữ liệu gửi trình duyệt", (t) => t[canh].props]]) {
    const so = { s02: dem(x(sau), 777), s06: dem(x(sau), 555), s06Tat: dem(x(doi06), 555), s02Mo: dem(x(mo02), 777) };
    assert.equal(so.s02, 0, `${canh} · ${noi}: còn số S02`);
    assert.ok(so.s06 > 0, `${canh} · ${noi}: không thấy số S06 — phép đo rỗng`);
    assert.equal(so.s06Tat, 0, `${canh} · ${noi}: S06 thành hiệu chuẩn mà còn số`);
    assert.ok(so.s02Mo > 0, `${canh} · ${noi}: đối chứng dương, S02 thôi hiệu chuẩn mà không hiện số`);
    console.log(`E13 ${canh} · ${noi}: S02 ${so.s02} · S06 ${so.s06}; S06 thành hiệu chuẩn → ${so.s06Tat}; S02 thôi hiệu chuẩn → ${so.s02Mo}`);
  }
  const o = (t) => /không tính (S\d\d(?:, S\d\d)*)/.exec(chu(t[canh].html))?.[1];
  assert.equal(o(sau), "S02"); assert.equal(o(doi06), "S02, S06"); assert.equal(o(mo02), undefined);
  console.log(`E13 ${canh}: chữ và dữ liệu giống hệt trước vòng`);
}

// ---- Bốn chỗ Q7, mỗi chỗ một số riêng (đếm chuỗi 555 trên cả trang không thấy số nằm trong tổng).
const THU = { S01: 3, S02: 777, S03: 40, S06: 555 };
const the24h = (h) => {
  const m = /Bản ghi 24h 24 giờ ([\d.]+) /.exec(chu(h));
  assert.ok(m, "không đọc được thẻ «Bản ghi 24h» — sửa phép đo");
  return Number(m[1].replaceAll(".", ""));
};
const BON_CHO = {
  "hàng gửi trình duyệt (collections-view)": { do: (t) => ["S02", "S06"].map((m) => dem(t["máy thu"].props, THU[m]) > 0), cho: (hieuChuan) => ["S02", "S06"].map((m) => !hieuChuan.includes(m)) },
  "tổng cloud (collections-view)": { do: (t) => the24h(t["máy chủ"].html), cho: (hc) => tong(hc) },
  "tổng ở thẻ số (collections-tiles)": { do: (t) => the24h(t["thẻ số"].html), cho: (hc) => tong(hc) },
  "ô của lưới nguồn (feeds-grid)": { do: (t) => chu(t["máy thu"].html).split("Xem Chất lượng").length - 1, cho: (hc) => 3 * hc.length },
};
const tong = (hc) => Object.entries(THU).reduce((a, [m, n]) => a + (hc.includes(m) ? 0 : n), 0);
const saiCho = (t, hc) => Object.entries(BON_CHO).filter(([, c]) => JSON.stringify(c.do(t)) !== JSON.stringify(c.cho(hc))).map(([ten, c]) => `${ten}: ${JSON.stringify(c.do(t))}, cần ${JSON.stringify(c.cho(hc))}`);
for (const [ten, t, hc] of [["sổ thật", sau, ["S02"]], ["S06 thành hiệu chuẩn", doi06, ["S02", "S06"]], ["S02 thôi hiệu chuẩn", mo02, []]]) {
  assert.deepEqual(saiCho(t, hc), [], `${ten}: sai ở bốn chỗ Q7`);
  console.log(`E13 bốn chỗ · ${ten}: ${Object.values(BON_CHO).map((c) => JSON.stringify(c.do(t))).join(" · ")}`);
}
// Chiều đỏ: trả lần lượt từng chỗ về ghi cứng S02, sổ có S06 hiệu chuẩn → đỏ đúng chỗ ấy.
const T = "app/src/components/ops/collections/";
const PHA = [
  ["hàng gửi trình duyệt (collections-view)", "collections-view.tsx", "isCalibrationOnly(f.code) ? { ...f", 'f.code === "S02" ? { ...f', 1],
  ["tổng cloud (collections-view)", "collections-view.tsx", "!isCalibrationOnly(r.code)", 'r.code !== "S02"', 1],
  ["tổng ở thẻ số (collections-tiles)", "collections-tiles.tsx", "!isCalibrationOnly(f.code)", 'f.code !== "S02"', 1],
  ["ô của lưới nguồn (feeds-grid)", "feeds-grid.tsx", "isCalibrationOnly(row.original.code)", 'row.original.code === "S02"', 3],
];
for (const [cho, tep, tu, sang, soCho] of PHA) {
  const cay = caySua("tt-pha", (q) => datQuyen(q, "S06", "listings", ["calibration"]));
  const f = path.join(cay, T + tep), ma = readFileSync(f, "utf8");
  assert.equal(ma.split(tu).length - 1, soCho, `${tep}: không còn đúng ${soCho} chỗ «${tu}» — sửa phép đo`);
  writeFileSync(f, ma.replaceAll(tu, sang));
  const loi = saiCho(doTrang(cay), ["S02", "S06"]);
  assert.equal(loi.length, 1, `phá ${cho}: đỏ ${loi.length} chỗ, cần đúng 1 — ${loi.join("; ")}`);
  assert.ok(loi[0].startsWith(cho), `phá ${cho} mà đỏ ở ${loi[0]}`);
  console.log(`E13 chiều đỏ: ${loi[0]}`);
}
