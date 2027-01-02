// so-tin-ban.mjs <thư mục pipeline của luật cũ> [--cho-lech] — so luật cũ với luật đang có trên TOÀN BỘ tin bán S03 có nhãn của bản chép DB ở M5: trường đọc từ bài, và nhóm.
// Chỉ đọc, chỉ in số đếm. Thoát 1 khi có lệch (trừ khi --cho-lech), 2 khi không đo được. Dựng thư mục luật cũ: git archive <sha> pipeline db/migrations | tar -x -C <nơi tạm>; tạo liên kết node_modules tới pipeline/node_modules.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const cu = process.argv[2], DB = process.env.GT21_DB ?? "oneinvest_may_thu", TRUONG = ["maCan", "maHang", "tang", "phanKhu", "huong", "chu"];
if (!cu || !/^oneinvest_/.test(DB)) { console.log("ĐỎ: thiếu thư mục luật cũ, hoặc không phải bản chép"); process.exit(2); }
const pg = createRequire(path.resolve("pipeline/package.json"))("pg");
const c = new pg.Client({ host: "localhost", port: 5433, user: "oneinvest", password: "oneinvest", database: DB, options: "-c default_transaction_read_only=on" });
await c.connect();
const im = (goc, f) => import(pathToFileURL(path.resolve(goc, "lib", f)).href);
async function chay(goc) {
  const doc = await im(goc, "doc-tin-cung-can.mjs"), { gomCungCan } = await im(goc, "nhom-cung-can.mjs"), anh = doc.docAnhS03 ? await doc.docAnhS03(c) : null;
  const tin = await doc.docTinCungCan(c, { loaiTin: "sale", anh });
  return { tin: new Map(tin.map((t) => [t.offerId, t])), nhom: gomCungCan(tin, anh ? { moiTin: anh.values() } : undefined) };
}
const [a, b] = [await chay(cu), await chay("pipeline")];
await c.end();
const gon = (x) => JSON.stringify([...x].sort()), soNhom = (k) => new Set(k.nhom.values()).size;
if (b.tin.size < 100 || b.nhom.size < 10) { console.log(`ĐỎ: đọc được quá ít (${b.tin.size} tin, ${b.nhom.size} tin vào nhóm)`); process.exit(2); }
const moi = [...new Set([...a.tin.keys(), ...b.tin.keys()])], thieu = moi.filter((i) => !a.tin.has(i) || !b.tin.has(i)).length;
const lechDoc = TRUONG.map((k) => [k, moi.filter((i) => a.tin.has(i) && b.tin.has(i) && gon(a.tin.get(i)[k]) !== gon(b.tin.get(i)[k])).length]).filter(([, n]) => n);
const lechNhom = moi.filter((i) => (a.nhom.get(i) ?? null) !== (b.nhom.get(i) ?? null)).length;
console.log(`tin bán: ${b.tin.size} tin, luật cũ ${soNhom(a)} nhóm ${a.nhom.size} tin, luật mới ${soNhom(b)} nhóm ${b.nhom.size} tin; lệch: ${thieu} tin thiếu một bên, trường đọc ${lechDoc.length ? lechDoc.map(([k, n]) => `${k} ${n}`).join(", ") : 0}, nhóm ${lechNhom} tin`);
const lech = thieu + lechDoc.length + lechNhom;
console.log(lech ? "CÓ LỆCH" : "XANH: không lệch");
process.exit(lech && !process.argv.includes("--cho-lech") ? 1 : 0);
