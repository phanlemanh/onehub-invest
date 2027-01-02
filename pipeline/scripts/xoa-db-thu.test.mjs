// xoa-db-thu.test.mjs — hồ sơ _acceptance/xoa-db-thu-cho-dong-ket-noi: xoaDbThu để Postgres chờ phiên đóng (DROP không FORCE chờ tới 5 giây)
// rồi mới cắt. Không Postgres: máy chủ giả trên cổng ngẫu nhiên, DB nào «kẹt» thì DROP không FORCE trả 55006 như Postgres thật.
// Phần trên Postgres thật: _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/that.mjs (chỉ chạy ở M5).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

const tin = (loai, than = Buffer.alloc(0)) => { const d = Buffer.alloc(5); d.write(loai); d.writeInt32BE(than.length + 4, 1); return Buffer.concat([d, than]); };
const SAN = tin("Z", Buffer.from("I"));
const loiPg = (ma, chu, chiTiet) => tin("E", Buffer.from(`SERROR\0VERROR\0C${ma}\0M${chu}\0${chiTiet ? `D${chiTiet}\0` : ""}\0`));

let cau = [], ket = new Map(), hong = null;
const may = net.createServer((s) => {
  let dau = true;
  s.on("error", () => {});
  s.on("data", (d) => {
    if (dau) { dau = false; s.write(Buffer.concat([tin("R", Buffer.alloc(4)), SAN])); return; }
    if (d[0] === 0x58) { s.end(); return; }
    if (d[0] !== 0x51) return;
    const sql = String(d.subarray(5, d.length - 1)); cau.push(sql);
    const ten = /oneinvest_dbv_\w+/.exec(sql)?.[0];
    const tra = hong ? loiPg(hong, "lỗi cấy") : ket.has(ten) && !/FORCE/.test(sql)
      ? loiPg("55006", `database "${ten}" is being accessed by other users`, ket.get(ten)) : tin("C", Buffer.from("DROP DATABASE\0"));
    s.write(Buffer.concat([tra, SAN]));
  });
});

const tam = mkdtempSync(join(tmpdir(), "xoa-db-thu-"));
const GOC = readFileSync(join(import.meta.dirname, "db-thu-dbv.mjs"), "utf8");
let that, cu;
before(async () => {
  await new Promise((r) => may.listen(0, "127.0.0.1", r));
  process.env.DBV_PG_SERVER = `postgres://a:a@127.0.0.1:${may.address().port}`;
  that = await import("./db-thu-dbv.mjs");
  // Bản cũ: thân xoaDbThu là một câu DROP … WITH (FORCE) ngay — chiều đỏ của mọi ca dưới.
  const i = GOC.indexOf("export async function xoaDbThu(ten) {"); assert.ok(i > 0, "không thấy xoaDbThu để dựng bản cũ");
  mkdirSync(join(tam, "pipeline/scripts"), { recursive: true });
  symlinkSync(realpathSync(join(import.meta.dirname, "../node_modules")), join(tam, "pipeline/node_modules"));
  const tep = join(tam, "pipeline/scripts/cu.mjs");
  writeFileSync(tep, `${GOC.slice(0, i)}export async function xoaDbThu(ten) {\n  await quanTri(\`DROP DATABASE IF EXISTS \${ten} WITH (FORCE)\`);\n}\n`);
  cu = await import(pathToFileURL(tep).href);
});
after(() => { may.close(); rmSync(tam, { recursive: true, force: true }); });

/** Chạy `viec`, trả câu SQL máy chủ nhận và dòng in ra stderr qua console.error. */
async function do_(viec, { ketAo = {}, hongAo = null } = {}) {
  cau = []; ket = new Map(Object.entries(ketAo)); hong = hongAo;
  const in_ = [], goc = console.error; console.error = (...a) => in_.push(a.join(" "));
  let loi = null;
  try { await viec(); } catch (e) { loi = e; } finally { console.error = goc; }
  return { cau, in_, loi };
}
const A = "oneinvest_dbv_xdt_a", KHONG = (t) => `DROP DATABASE IF EXISTS ${t}`, EP = (t) => `DROP DATABASE IF EXISTS ${t} WITH (FORCE)`;
const DS = (n) => (n === 1 ? "There is 1 other session using the database." : `There are ${n} other sessions using the database.`);

test("XDT-AC-3 không phiên nào mở: đúng một câu DROP, không FORCE, không in gì; bản cũ thì FORCE ngay", async () => {
  const r = await do_(() => that.xoaDbThu(A));
  assert.deepEqual([r.cau, r.in_, r.loi], [[KHONG(A)], [], null]);
  assert.deepEqual((await do_(() => cu.xoaDbThu(A))).cau, [EP(A)], "chiều đỏ: bản cũ không cho Postgres chờ");
});

test("XDT-AC-2 còn phiên khi Postgres hết hạn chờ: vẫn xoá bằng FORCE, in một dòng có tên DB và số phiên", async () => {
  for (const n of [1, 7]) {
    const r = await do_(() => that.xoaDbThu(A), { ketAo: { [A]: DS(n) } });
    assert.deepEqual([r.cau, r.loi], [[KHONG(A), EP(A)], null]);
    assert.equal(r.in_.length, 1); assert.match(r.in_[0], new RegExp(`${A}: còn ${n} phiên`));
  }
  assert.deepEqual((await do_(() => cu.xoaDbThu(A), { ketAo: { [A]: DS(7) } })).in_, [], "chiều đỏ: bản cũ cắt phiên mà không nói");
});

test("XDT-AC-2 lỗi khác thì ném ra, không thử FORCE; tên ngoài khuôn thì không chạm máy chủ", async () => {
  const r = await do_(() => that.xoaDbThu(A), { hongAo: "42501" });
  assert.equal(r.loi?.code, "42501"); assert.deepEqual([r.cau, r.in_], [[KHONG(A)], []]);
  for (const t of ["oneinvest", "oneinvest_may_thu", "oneinvest_dbv_a; x"]) assert.deepEqual((await do_(() => that.xoaDbThu(t))).cau, []);
});

test("XDT-AC-2 ba DB cùng kẹt qua khoDbThu().dong(): xoá đủ ba, ba dòng báo", async () => {
  const ten = ["a", "b", "c"].map((k) => `oneinvest_dbv_xdt_${k}`);
  const r = await do_(async () => {
    const kho = that.khoDbThu();
    // tao() dựng lược đồ nặng; ở đây chỉ cần kho nhớ tên: bước dựng hỏng thì dong() vẫn phải xoá.
    for (const t of ten) await kho.tao(t, { thay: join(tam, "khong-co.sql") }).catch(() => {});
    cau.length = 0; await kho.dong();
  }, { ketAo: Object.fromEntries(ten.map((t) => [t, DS(2)])) });
  assert.equal(r.loi, null); assert.deepEqual(r.cau, ten.flatMap((t) => [KHONG(t), EP(t)])); assert.equal(r.in_.length, 3);
});
