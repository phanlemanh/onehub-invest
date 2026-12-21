#!/usr/bin/env node
// dot-bien.mjs — s01-bat-gia-khoi-dat-phong AC-11: mười hai bản phá của bộ thu, mỗi bản phải làm đỏ đúng ca của nó; bản thật
// 23/23 xanh. Mỗi bản phá là MỘT lỗi thật có thể xảy ra khi sửa chỗ bắt giá (bỏ lời chờ, đặt lời chờ muộn, lấy giá căn
// tương tự, ưu tiên sai nguồn, quên đếm riêng, …). Chạy trên bản chép trong thư mục tạm — không sửa cây làm việc, không
// DB, không nạp trang nguồn.
//
//   node _acceptance/s01-bat-gia-khoi-dat-phong/probes/dot-bien.mjs      (khoảng 3–5 phút: mỗi bản biên dịch một lần)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { banChep, bienDichVaChay, BO_THU, don, SO_CA } from "./cay-tam.mjs";

const CHO_BOOKIT =
  '      const bookItP = page\n        .waitForResponse((r) => r.url().includes("StaysPdpBookItQuery"), { timeout: 20_000 })\n        .catch(() => null);\n';
const CUON = '      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});\n';
const DOC_GIA =
  '  const moi = giaTuKhoiDatPhong(bookIt);\n  if (moi) return { price: moi, from: "bookIt" };\n  const cu = giaTuKhoiGia(pdp);\n  if (cu) return { price: cu, from: "pdpSections" };\n';

const BAN = [
  // Bản phá phải biên dịch được: giữ kiểu của lời chờ, chỉ bỏ việc chờ.
  { ten: "bo-loi-cho-khoi-dat-phong", tu: CHO_BOOKIT, sang: "      const bookItP: Promise<{ json: () => Promise<unknown> } | null> = Promise.resolve(null);\n", ca: ["collect (trang giả): ca 3"] },
  {
    ten: "dat-loi-cho-sau-khi-cuon",
    tu: CHO_BOOKIT,
    sang: '      let bookItP: Promise<{ json: () => Promise<unknown> } | null> = Promise.resolve(null);\n',
    them: [
      {
        tu: CUON,
        sang: `${CUON}      bookItP = page.waitForResponse((r) => r.url().includes("StaysPdpBookItQuery"), { timeout: 20_000 }).catch(() => null);\n`,
      },
    ],
    ca: ["collect (trang giả): ca 3"],
  },
  {
    ten: "lay-gia-can-tuong-tu",
    tu: "    for (const [k, x] of Object.entries(o)) if (!laNhanhGoiY(k)) visit(x, depth + 1);",
    sang: "    for (const [k, x] of Object.entries(o)) visit(x, depth + 1);",
    them: [
      {
        tu: "  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (!laNhanhGoiY(k)) ra[k] = boNhanhGoiY(x);",
        sang: "  for (const [k, x] of Object.entries(v as Record<string, unknown>)) ra[k] = boNhanhGoiY(x);",
      },
    ],
    ca: ["readPrice: ca 4 — không có giá nào, danh sách căn tương tự", "collectBatch: ca 4 — danh sách căn tương tự có giá"],
  },
  {
    ten: "uu-tien-phan-hoi-cu",
    tu: DOC_GIA,
    sang: '  const cu = giaTuKhoiGia(pdp);\n  if (cu) return { price: cu, from: "pdpSections" };\n  const moi = giaTuKhoiDatPhong(bookIt);\n  if (moi) return { price: moi, from: "bookIt" };\n',
    ca: ["readPrice: cả hai phản hồi đều có giá"],
  },
  { ten: "khong-dem-rieng-khong-gia", tu: "          stats.noPrice++;\n", sang: "", ca: ["collectBatch: ca 4 — không có giá nào, lịch không có cửa sổ"] },
  {
    ten: "nguon-chua-tinh-khoi-dat-phong",
    tu: "const hasSource = (r: LoadedPage): boolean => Boolean(r.state || r.pdp || r.cal || r.bookIt);",
    sang: "const hasSource = (r: LoadedPage): boolean => Boolean(r.state || r.pdp || r.cal);",
    ca: ["trang chỉ có phản hồi khối đặt phòng"],
  },
  { ten: "quen-doc-sau-nap-lai-trang-trong", tu: "        gia = readPrice(r.pdp, r.bookIt);\n", sang: "        gia = readPrice(r.pdp);\n", ca: ["trang trống lần đầu"] },
  { ten: "quen-doc-lan-hai-cua-so", tu: "const g2 = readPrice(r2.pdp, r2.bookIt);", sang: "const g2 = readPrice(r2.pdp);", ca: ["nạp lại một lần theo cửa sổ"] },
  {
    ten: "bo-ghi-chu-nguon-gia",
    tu: " · nguồn giá: khối đặt phòng ${stats.priceFromBookIt} · phản hồi trang ${stats.priceFromSections} · không có giá: ${stats.noPrice}",
    sang: "",
    ca: ["collect (trang giả): ca 3", "phản hồi khối đặt phòng không tới"],
  },
  { ten: "log-khong-noi-nguon-gia", tu: '${gia ? ` (${gia.from})` : ""}', sang: "", ca: ["collectBatch: ca 1 —"] },
  {
    ten: "nhan-moi-chuoi-la-gia",
    tu: 'const laGia = (v: unknown): v is string => typeof v === "string" && /^[\\d.,\\s]+\\s*₫/u.test(v);',
    sang: 'const laGia = (v: unknown): v is string => typeof v === "string" && v !== "";',
    ca: ["readPrice: giá không hợp lệ"],
  },
  {
    ten: "khong-cho-khoi-dat-phong-khi-toi-sau-cung",
    tu: "      const [pdpR, calR, bookItR] = await Promise.all([pdpP, calP, bookItP]);",
    sang: "      const [pdpR, calR] = await Promise.all([pdpP, calP]);\n      const bookItR = await Promise.race([bookItP, calP]);",
    ca: ["collect (trang giả): thời gian chờ"],
  },
];

let doSo = 0;
/** Tên nguồn chỉ nằm trong đường dẫn mã; mọi dòng trích đầu ra biên dịch/thông báo lỗi đều thay bằng mã S01. */
const im = (x) => String(x).split(BO_THU.split("/").pop().replace("-listing.ts", "")).join("S01");
const dongDau = (out) => im((out.trim().split("\n")[0] ?? "").replaceAll(BO_THU, "bộ thu chi tiết S01"));

// bản thật: 23/23 xanh trên bản chép không phá
{
  const t = banChep();
  const r = bienDichVaChay(t);
  don(t);
  if (r.bienDich !== 0) {
    console.log(`BẢN THẬT KHÔNG BIÊN DỊCH (${dongDau(r.out)})`);
    doSo++;
  } else if (r.status === 0 && r.xanh.length === SO_CA && r.do.length === 0) console.log(`bản thật: ${SO_CA}/${SO_CA} xanh`);
  else {
    console.log(`BẢN THẬT ĐỎ (mã ${r.status}, ${r.xanh.length} xanh, ${r.do.length} đỏ)`);
    doSo++;
  }
}
for (const b of BAN) {
  const t = banChep();
  const f = join(t, BO_THU);
  let s = readFileSync(f, "utf8");
  let timThay = true;
  for (const doi of [{ tu: b.tu, sang: b.sang }, ...(b.them ?? [])]) {
    if (s.split(doi.tu).length !== 2) {
      console.log(`KHÔNG TÌM THẤY CHỖ PHÁ ${b.ten}: «${doi.tu.trim().slice(0, 60)}» xuất hiện ${s.split(doi.tu).length - 1} lần (phải đúng 1)`);
      timThay = false;
      doSo++;
    } else s = s.replace(doi.tu, doi.sang);
  }
  if (!timThay) {
    don(t);
    continue;
  }
  writeFileSync(f, s);
  const r = bienDichVaChay(t);
  don(t);
  if (r.bienDich !== 0) {
    console.log(`BẢN PHÁ KHÔNG BIÊN DỊCH ${b.ten}: ${dongDau(r.out)}`);
    doSo++;
  } else if (r.status === 0) {
    console.log(`SỐNG ${b.ten}: bản phá vẫn xanh hết`);
    doSo++;
  } else {
    const thieu = b.ca.filter((c) => !r.do.some((ten) => ten.includes(c)));
    if (thieu.length) {
      console.log(`ĐỎ SAI CA ${b.ten}: không thấy ca «${thieu.join(" | ")}» trong các ca đỏ (${r.do.length} ca đỏ)`);
      doSo++;
    } else console.log(`BẮT ${b.ten}: đỏ đúng ${b.ca.length} ca («${b.ca.map((c) => c.slice(0, 44)).join("», «")}»; ${r.do.length} ca đỏ)`);
  }
}
console.log(doSo ? `DOT-BIEN-GIA ĐỎ (${doSo})` : `DOT-BIEN-GIA OK (${BAN.length} bản phá)`);
process.exit(doSo ? 1 : 0);
