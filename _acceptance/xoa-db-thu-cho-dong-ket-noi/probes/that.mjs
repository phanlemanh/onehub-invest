// that.mjs <tre|quen|nhanh> — xoaDbThu trên Postgres thật, mỗi vòng một DB trống. Gọi qua chay.sh. Bản CŨ (DROP … FORCE ngay) chạy cùng
// lượt làm chiều đỏ. In từng phép ĐẠT/HỎNG và dòng cuối «that <nhóm>: <đạt>/<số phép>»; thoát 0 khi đủ số phép viết trước và đạt hết.
import net from "node:net";
import { createRequire } from "node:module";
import { join } from "node:path";
const GOC = join(import.meta.dirname, "../../..");
const MC = process.env.DBV_PG_SERVER ?? "";
if (!/^postgres:\/\/[^@]+@127\.0\.0\.1:\d+$/.test(MC) || MC.endsWith(":5433")) { console.error("that: cần DBV_PG_SERVER của cụm dùng một lần"); process.exit(2); }
const u = new URL(MC);
const { xoaDbThu } = await import(join(GOC, "pipeline/scripts/db-thu-dbv.mjs"));
const pg = createRequire(join(GOC, "pipeline/package.json"))("pg");
const SO_PHEP = { tre: 3, quen: 4, nhanh: 2 };
const nhom = process.argv[2]; if (!(nhom in SO_PHEP)) { console.error("that: nhóm lạ"); process.exit(2); }
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const kq = []; const phep = (ten, dat, so) => { kq.push(dat); console.log(`${dat ? "ĐẠT " : "HỎNG"} ${ten} — ${so}`); };

let roi = []; process.on("uncaughtException", (e) => roi.push(e.code ?? e.message));
const in_ = []; console.error = (...a) => in_.push(a.join(" "));
const qt = new pg.Client({ connectionString: `${MC}/postgres` }); await qt.connect();
/** Câu xoá của bản trước HT134: mở kết nối riêng rồi cắt phiên ngay. */
const xoaCu = async (ten) => { const c = new pg.Client({ connectionString: `${MC}/postgres` }); await c.connect(); await c.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`); await c.end(); };
const con = async (ten) => (await qt.query("SELECT 1 FROM pg_database WHERE datname = $1", [ten])).rowCount === 1;
let stt = 0;
const taoDb = async () => { const ten = `oneinvest_dbv_ht134_${process.pid}_${stt++}`; await qt.query(`CREATE DATABASE ${ten} TEMPLATE template0`); if (!(await con(ten))) throw new Error("không tạo được DB"); return ten; };
const moPool = async (url) => { const p = new pg.Pool({ connectionString: url, max: 5 }); await Promise.all(Array.from({ length: 5 }, () => p.query("SELECT pg_sleep(0.005)"))); return p; };
const giua = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

if (nhom === "tre") {
  // Cổng trung gian: chuyển nguyên byte, giữ lời đóng (X) và FIN của client lại 300 ms, như máy chủ nghẹt xử lời đóng chậm.
  const TRE = 300, DONG = Buffer.from([0x58, 0, 0, 0, 4]);
  const cong = net.createServer({ allowHalfOpen: true }, (a) => {
    const b = net.connect({ host: u.hostname, port: Number(u.port), allowHalfOpen: true });
    a.on("data", (d) => (d.subarray(-5).equals(DONG) ? setTimeout(() => b.write(d), TRE) : b.write(d)));
    a.on("end", () => setTimeout(() => b.end(), TRE + 5)); b.on("data", (d) => a.write(d)); b.on("end", () => a.end());
    for (const s of [a, b]) s.on("error", () => {}); a.on("close", () => b.destroy());
  });
  await new Promise((r) => cong.listen(0, "127.0.0.1", r));
  const chay = async (xoa) => {
    let vongDo = 0, sot = 0; const ma = new Set();
    for (let i = 0; i < 10; i++) {
      const ten = await taoDb(); roi = [];
      const p = await moPool(`postgres://${u.username}:${u.password}@127.0.0.1:${cong.address().port}/${ten}`);
      await p.end(); await xoa(ten); await ngu(TRE + 100);
      if (roi.length) vongDo++; for (const m of roi) ma.add(m); if (await con(ten)) sot++;
    }
    return { vongDo, sot, ma: [...ma].join(",") };
  };
  const moi = await chay(xoaDbThu), cu = await chay(xoaCu);
  phep("bản mới: 10 vòng pool đóng trễ, không lỗi rơi ngoài", moi.vongDo === 0, `${moi.vongDo}/10 vòng đỏ ${moi.ma}`);
  phep("bản mới: không sót DB, không phải cắt phiên", moi.sot === 0 && in_.length === 0, `sót ${moi.sot} · dòng báo ${in_.length}`);
  phep("chiều đỏ, bản cũ: cùng 10 vòng đều rơi 57P01", cu.vongDo === 10 && cu.ma === "57P01", `${cu.vongDo}/10 vòng đỏ ${cu.ma}`);
  cong.close();
}
if (nhom === "quen") {
  const ten = await taoDb(); const p = await moPool(`${MC}/${ten}`); p.on("error", () => {});
  const t = performance.now(); await xoaDbThu(ten); const ms = performance.now() - t;
  phep("pool không ai đóng: DB vẫn mất", !(await con(ten)), `${ms.toFixed(0)} ms`);
  phep("chờ đủ hạn 5 giây của Postgres, không quá 7 giây", ms >= 4_500 && ms <= 7_000, `${ms.toFixed(0)} ms`);
  phep("in đúng một dòng, có tên DB và đúng 5 phiên", in_.length === 1 && in_[0].includes(`${ten}: còn 5 phiên`), `${in_.length} dòng`);
  await p.end().catch(() => {});
  const ten2 = await taoDb(); const p2 = await moPool(`${MC}/${ten2}`); p2.on("error", () => {});
  const t2 = performance.now(); await xoaCu(ten2); const ms2 = performance.now() - t2; await p2.end().catch(() => {});
  phep("chiều đỏ, bản cũ: cắt ngay, không chờ", ms2 < 4_500 && in_.length === 1, `${ms2.toFixed(0)} ms`);
}
if (nhom === "nhanh") {
  const do_ = async (xoa) => { const ten = await taoDb(); const c = new pg.Client({ connectionString: `${MC}/${ten}` }); await c.connect(); await c.query("SELECT 1"); await c.end(); const t = performance.now(); await xoa(ten); return performance.now() - t; };
  const moi = [], cu = [], ngu100 = [];
  for (let i = 0; i < 15; i++) { moi.push(await do_(xoaDbThu)); cu.push(await do_(xoaCu)); ngu100.push(await do_(async (x) => { await ngu(300); await xoaCu(x); })); }
  const hon = giua(moi) - giua(cu), honDo = giua(ngu100) - giua(cu);
  phep("phiên đã đóng hết: trung vị 15 lần xoá hơn bản cũ không quá 100 ms", hon <= 100, `hơn ${hon.toFixed(1)} ms (mới ${giua(moi).toFixed(0)}, cũ ${giua(cu).toFixed(0)})`);
  phep("chiều đỏ: bản chờ cố định 300 ms thì vượt 100 ms", honDo > 100, `hơn ${honDo.toFixed(1)} ms`);
}
await qt.end();
const dat = kq.filter(Boolean).length, du = kq.length === SO_PHEP[nhom] && dat === kq.length;
console.log(`that ${nhom}: ${dat}/${SO_PHEP[nhom]} phép đạt`); process.exit(du ? 0 : 1);
