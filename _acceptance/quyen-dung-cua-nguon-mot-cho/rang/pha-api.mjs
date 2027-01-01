// pha-api.mjs — E14 (AC-3): chốt «sổ hỏng thì đóng» và điều kiện nguồn của /v1/listings có thật sự được test canh không.
// Phá từng chốt trên bản sao cây mã rồi chạy data-api/test/nguon-an-dong.test.ts; ô nào không đỏ đúng thông điệp thì thoát 1.
// Canh lại đúng điều phép E3 của hồ sơ data-api-nguon-an-dong-khi-so-rong từng canh, trên mã và sổ mới.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cayHienTai } from "./ban-sao.mjs";
import { noi } from "./cay.mjs";

await (await noi()).end(); // từ chối mọi DB không phải cụm dùng một lần của lượt
const ROUTE = "data-api/src/routes/listings.ts", KIEM = "data-api/src/lib/nguon-an.ts";
/** Trạng thái sổ hỏng và sáu ô có tin lọt, viết trước; phải khớp test. */
const HONG = ["rong", "phan-tu-rong", "phan-tu-null", "sai-khuon", "khoang-trang", "trung", "thieu-loai", "gia-tri-la", "danh-sach-ma", "undefined", "null", "khong-phai-mang"];
const LOT = ["S02 ở khong-kind", "S08 ở khong-kind", "S02 ở sale", "S08 ở rent_lt"];
const O = [
  { o: "gốc" },
  // Bỏ nhánh 503: sổ hỏng thì coi như không nguồn nào được phép.
  { o: "bỏ chốt đóng", tep: ROUTE, a: "  if (!quyen) {", b: "  if (false) {", a2: "ngan: dieuKienNguon(quyen.listings, `", b2: "ngan: dieuKienNguon(quyen?.listings ?? [], `", a3: "{ ban: dieuKienNguon(quyen.listings),", b3: "{ ban: dieuKienNguon(quyen?.listings ?? []),", ca: "PB10-AC-2 sổ hỏng", re: /PB10 nguồn ẩn mở khi sổ ([a-z-]+): /g, mong: HONG },
  // Bộ kiểm nhận sổ hỏng thay vì trả null.
  { o: "bộ kiểm nhận sổ hỏng", tep: KIEM, a: "export function kiemQuyenNguon(so: unknown): QuyenApi | null {", b: "export function kiemQuyenNguon(so: unknown): QuyenApi | null {\n  return kiemThat(so) ?? { listings: [], media: [] };\n}\nfunction kiemThat(so: unknown): QuyenApi | null {", ca: "PB10-AC-1", re: /PB10 sổ hỏng được nhận: ([a-z-]+)/g, mong: HONG },
  // Bỏ điều kiện nguồn khỏi tập bán, thuê dài hạn; sổ vẫn lành.
  { o: "bỏ điều kiện nguồn", tep: ROUTE, a: "{ ban: dieuKienNguon(quyen.listings),", b: "{ ban: \"TRUE\",", ca: "PB10-AC-4", re: /PB10 nguồn ẩn lọt ở không lọc: (S\d\d ở [a-z_-]+)/g, mong: LOT },
];

function chay(o) {
  const d = cayHienTai("pha-api");
  if (o.tep) {
    const f = path.join(d, o.tep);
    let s = readFileSync(f, "utf8");
    for (const [a, b] of [[o.a, o.b], [o.a2, o.b2], [o.a3, o.b3]]) if (a) {
      assert.equal(s.split(a).length, 2, `${o.o}: không cấy được ở ${o.tep}: ${a}`);
      s = s.replace(a, () => b);
    }
    writeFileSync(f, s);
  }
  return new Promise((xong) => {
    const p = spawn(process.execPath, ["--import", "tsx", "--test", "--test-reporter=spec", "--test-concurrency=1", "test/nguon-an-dong.test.ts"], { cwd: path.join(d, "data-api"), env: process.env });
    let ra = "";
    for (const k of ["stdout", "stderr"]) p[k].on("data", (x) => { ra += x; });
    p.on("close", (ma) => xong({ ma, ra }));
  });
}

// Mỗi ô tự cấy tin mang hạt riêng, nên bốn ô chạy cùng lúc trên một DB không lẫn nhau.
const kq = await Promise.all(O.map(chay));
let sai = 0;
O.forEach((o, i) => {
  const { ma, ra } = kq[i];
  try {
    if (!o.tep) {
      assert.equal(ma, 0, "mã gốc phải xanh");
      for (const ca of ["PB10-AC-1", "PB10-AC-2 sổ hỏng", "PB10-AC-2 đối chứng", "PB10-AC-4"]) assert.match(ra, new RegExp(`^\\s*✔ ${ca}`, "m"), `ca ${ca} không chạy`);
    } else {
      assert.notEqual(ma, 0, "phá mà test vẫn xanh");
      assert.match(ra, new RegExp(`^\\s*✖ ${o.ca}`, "m"), `ca ${o.ca} không đỏ`);
      assert.deepEqual([...new Set([...ra.matchAll(o.re)].map((m) => m[1]))].sort(), [...o.mong].sort());
    }
    console.log(`E14 ${o.o}: ${o.tep ? `đỏ đúng ở ${o.ca}, ${o.mong.length} chỗ` : "xanh"}`);
  } catch (e) {
    sai++;
    console.log(`E14 ${o.o}: SAI — ${e.message}\n${ra.split("\n").filter((l) => /^\s*[✔✖] |PB10 |Error/.test(l)).slice(0, 30).join("\n")}`);
  }
});
if (sai) process.exit(1);
console.log(`E14 đủ ${O.length} ô`);
