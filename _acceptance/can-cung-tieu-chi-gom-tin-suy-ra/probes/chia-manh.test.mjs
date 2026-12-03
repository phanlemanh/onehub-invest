// Test thuần của chia-manh.mjs (E6 CG22) — không DB. Tiến trình con là bản giả viết trong thư mục tạm.
import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { bangSo, chayManh, chiaViTri, gopPhan, khacNhau } from "./chia-manh.mjs";

const dong = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, so: i % 37 }));
const r = (d, idx, o = {}) => ({ idx, id: d[idx].id, kq: ["tieuChi", "phuong"].map((cheDo) => ({ cheDo, so: d[idx].so, truoc: "khop", sau: "khop", ...o })) });
const tam = (t) => { const x = mkdtempSync(join(tmpdir(), "cg22-manh-")); t.after(() => rmSync(x, { recursive: true, force: true })); return x; };

test("chia: 8460 căn, K 1..8 — không trùng, không sót, lệch nhau tối đa 1", () => {
  for (let K = 1; K <= 8; K++) {
    const p = chiaViTri(8460, K);
    assert.deepEqual(p.flat().sort((a, b) => a - b), Array.from({ length: 8460 }, (_, i) => i));
    const s = p.map((x) => x.length);
    assert.equal(s.reduce((a, b) => a + b), 8460);
    assert.ok(Math.max(...s) - Math.min(...s) <= 1);
  }
  for (const K of [0, 9, 1.5, NaN]) assert.throws(() => chiaViTri(10, K), /số tiến trình/);
});

test("cộng: đủ thì theo đúng thứ tự danh sách; bỏ một phần, trùng, sai mã, thiếu chế độ, vị trí lạ đều đỏ", () => {
  const d = dong(10);
  const p = chiaViTri(10, 4).map((vt) => vt.map((i) => r(d, i)));
  assert.deepEqual(gopPhan(d, p).map((x) => x.idx), [...Array(10).keys()]);
  assert.throws(() => gopPhan(d, p.slice(1)), /danh sách 10 căn, cộng được 7, sót 3/);
  assert.throws(() => gopPhan(d, [...p, [r(d, 0)]]), /trùng vị trí 0/);
  assert.throws(() => gopPhan(d, [p[0].slice(1), ...p.slice(1)]), /sót 1/);
  assert.throws(() => gopPhan(d, [[{ ...p[0][0], id: "khac" }, ...p[0].slice(1)], ...p.slice(1)]), /sai mã căn/);
  assert.throws(() => gopPhan(d, [[{ ...p[0][0], kq: p[0][0].kq.slice(1) }, ...p[0].slice(1)], ...p.slice(1)]), /thiếu chế độ/);
  assert.throws(() => gopPhan(d, [...p, [{ ...r(d, 0), idx: 99 }]]), /vị trí lạ 99/);
});

test("bảng số: tính từ kết quả chia 1 và chia 4 ra y hệt; hai chế độ, lệch, đổi tập, >20 đếm đúng", () => {
  const d = dong(50);
  const mot = d.map((_, i) => r(d, i, i % 7 === 0 ? { truoc: "lech" } : i % 11 === 0 ? { sau: "lech", chi: "x" } : i % 13 === 0 ? { sau: "doi-tap", chi: "y" } : {}));
  const bon = gopPhan(d, chiaViTri(50, 4).map((vt) => vt.map((i) => mot[i])));
  assert.deepEqual(bangSo(bon), bangSo(mot));
  const b = bangSo(mot);
  assert.deepEqual(b.lech.truoc, { tieuChi: 8, phuong: 8 });
  assert.deepEqual(b.lech.sau, { tieuChi: 4, phuong: 4 }); // 11, 22, 33, 44
  assert.equal(b.doiTap.length, 6); // 13, 26, 39 × 2 chế độ
  assert.equal(b.tren20, 2 * d.filter((x) => x.so > 20).length);
  assert.deepEqual(khacNhau(mot, bon), []);
  const doi = structuredClone(bon); doi[5].kq[1].sau = "lech";
  assert.deepEqual(khacNhau(mot, doi), ["c5"]);
});

const CON = (than) => `import { readFileSync, writeFileSync } from "node:fs"; const v = JSON.parse(readFileSync(process.argv[2], "utf8"));
const kq = v.dong.map((d) => ({ idx: d.idx, id: d.id, kq: ["tieuChi", "phuong"].map((cheDo) => ({ cheDo, so: d.so, truoc: "khop", sau: "khop" })) })); ${than}`;
function conGia(t, than) {
  const x = tam(t); const tep = join(x, "con.mjs"); writeFileSync(tep, CON(than));
  return { x, lenh: (vao) => [process.execPath, [tep, vao]] };
}

test("chạy thật 4 tiến trình con: đủ căn, số từng tiến trình cộng bằng tổng", async (t) => {
  const { x, lenh } = conGia(t, "writeFileSync(v.ra, JSON.stringify(kq));");
  const d = dong(101);
  const k = await chayManh(d, 4, x, lenh);
  assert.deepEqual(k.soCan, [26, 25, 25, 25]);
  assert.deepEqual(k.ketQua.map((y) => y.id), d.map((y) => y.id));
});

test("chiều đỏ: một tiến trình bỏ căn, chết, hay không ghi kết quả thì cả lượt đỏ", async (t) => {
  const d = dong(40);
  const bo = conGia(t, "if (v.dong[0].idx === 1) kq.pop(); writeFileSync(v.ra, JSON.stringify(kq));");
  await assert.rejects(chayManh(d, 4, bo.x, bo.lenh), /danh sách 40 căn, cộng được 39, sót 1/);
  const chet = conGia(t, "if (v.dong[0].idx === 2) process.exit(7); writeFileSync(v.ra, JSON.stringify(kq));");
  await assert.rejects(chayManh(d, 4, chet.x, chet.lenh), /tiến trình 3\/4 hỏng \(mã 7\)/);
  const im = conGia(t, "if (v.dong[0].idx !== 0) writeFileSync(v.ra, JSON.stringify(kq));");
  await assert.rejects(chayManh(d, 4, im.x, im.lenh), /tiến trình 1\/4 không ghi kết quả/);
});

test("cha bị giết giữa chừng: tiến trình con tự thoát", async (t) => {
  const x = tam(t);
  const con = join(x, "con.mjs"), cha = join(x, "cha.mjs"), pid = join(x, "pid");
  writeFileSync(con, `import { theoCha } from ${JSON.stringify(new URL("./chia-manh.mjs", import.meta.url).href)}; import { writeFileSync } from "node:fs";
    theoCha(); writeFileSync(${JSON.stringify(pid)}, String(process.pid)); setTimeout(() => {}, 60000);`);
  writeFileSync(cha, `import { spawn } from "node:child_process"; spawn(process.execPath, [${JSON.stringify(con)}], { stdio: "ignore" }); setTimeout(() => {}, 60000);`);
  const p = spawn(process.execPath, [cha], { stdio: "ignore" });
  const cho = async (dk) => { for (let i = 0; i < 100; i++) { if (dk()) return true; await new Promise((s) => setTimeout(s, 100)); } return false; };
  const song = (n) => { try { process.kill(n, 0); return true; } catch { return false; } };
  const doc = () => { try { return Number(readFileSync(pid, "utf8")); } catch { return 0; } };
  assert.ok(await cho(() => doc() > 0), "con chưa chạy");
  const n = doc();
  p.kill("SIGALRM");
  assert.ok(await cho(() => !song(n)), "con còn sống sau khi cha chết");
});
