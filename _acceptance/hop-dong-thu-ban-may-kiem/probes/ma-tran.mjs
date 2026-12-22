#!/usr/bin/env node
// ma-tran.mjs <BT3-AC-4|BT3-AC-5> — cấy lỗi sinh từ CHÍNH bảng hợp đồng, trên bản thu giả. Không kho, không DB, không mạng.
// AC-4: khuôn chung (manifest, tệp, bản ghi). AC-5: phần riêng của từng nguồn × phiên bản × loại bản ghi.
// Chiều đỏ: chạy cùng ma trận trên bản zk nộp (dcbfb8540) và trên bản phá, phải thấy ô lọt đúng lớp.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const AC = process.argv[2];
if (!["BT3-AC-4", "BT3-AC-5"].includes(AC)) { console.error("dùng: ma-tran.mjs <BT3-AC-4|BT3-AC-5>"); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const BAN_ZK = "dcbfb85402841c0c5469bb0437c55fdaa3fafebb";
const goc = mkdtempSync(join(tmpdir(), "bt3-ma-tran-"));
const bam = (b) => createHash("sha256").update(b).digest("hex");
const doc = (t) => readFileSync(join(ROOT, "collector/contract", t), "utf8");
let stt = 0;

async function nap(kiem, hopDong) {
  const d = join(goc, `ma-${++stt}`); mkdirSync(d);
  writeFileSync(join(d, "kiem.mjs"), kiem); writeFileSync(join(d, "hop-dong.mjs"), hopDong);
  return { ...(await import(pathToFileURL(join(d, "hop-dong.mjs")))), ...(await import(pathToFileURL(join(d, "kiem.mjs")))) };
}

function chayMaTran({ HOP_DONG, metaBatBuocCua, kiemSnapshot }) {
  const kq = { goc: 0, o: 0, lot: [], sai: [], nguon: new Set(), bo: 0 };
  const dung = (ma, khai, v, items, { suaM, suaTep, ten: tenRieng } = {}) => {
    const ten = tenRieng ?? (/^S\d\d$/.test(ma) ? `gia-${ma.toLowerCase()}` : ma);
    const city = [khai.cityTheoVersion?.[String(v)] ?? khai.city].flat()[0];
    const id = `${city}__${ten}__g${++stt}`; const d = join(goc, id); mkdirSync(d);
    const than = Array.isArray(items) ? items.map((x) => (x && typeof x === "object" ? { source: ten, ...x } : x)) : items;
    const z = gzipSync(JSON.stringify(than));
    const m = { snapshotId: id, city, source: ten, startedAt: "2026-12-21T00:00:00.000Z", finishedAt: "2026-12-21T00:01:00.000Z",
      schemaVersion: v, counts: { items: Array.isArray(than) ? than.length : 0 }, coverage: {},
      files: [{ name: "items-0001.json.gz", sha256: bam(z), bytes: z.length }] };
    suaM?.(m);
    writeFileSync(join(d, "items-0001.json.gz"), suaTep ? suaTep(z) : z);
    writeFileSync(join(d, "manifest.json"), JSON.stringify(m));
    try { return kiemSnapshot(d, new Map([[ten, khai.ma]])); } catch (e) { return { thoat: -1, trangThai: "nem", stdout: String(e.message) }; }
  };
  const xanh = (r, nhan) => { kq.goc++; if (r.trangThai !== "dat") kq.sai.push(`${nhan}: ${r.stdout.split("\n").find((x) => x.startsWith("LỆCH")) ?? r.trangThai}`); };
  const doPhai = (r, chu, lop, nhan) => {
    kq.o++;
    const goi = r.stdout.split("\n").some((x) => x.startsWith("LỆCH") && x.includes(chu));
    if (r.thoat !== 1 || r.trangThai !== "hong" || !goi) kq.lot.push({ lop, nhan: `${nhan}: ${r.trangThai}` });
  };
  for (const [ma, khai] of Object.entries(HOP_DONG.nguon)) for (const v of khai.schemaVersions)
    for (const kind of Array.isArray(khai.kinds) ? khai.kinds : [`gia-${khai.kinds.chua[0]}loai`]) {
      kq.bo++; kq.nguon.add(khai.ma);
      const meta = metaBatBuocCua(khai, kind, v) ?? [];
      const boHai = khai.metaMotTrongHai?.[kind];
      const payload = khai.payloadBatBuocTheoVersion?.[String(v)]?.[kind] ?? khai.payloadBatBuoc?.[kind] ?? khai.payloadBatBuoc?.["*"] ?? [];
      const mang = khai.payloadMang?.[kind] ?? []; const liet = khai.metaEnum?.[kind] ?? {};
      const lam0 = (bo = 0) => ({ sourceId: "ma-1", kind, fetchedAt: "2026-12-21T00:00:30.000Z",
        meta: Object.fromEntries([...meta, ...(boHai?.[bo] ?? [])].map((t) => [t, liet[t]?.[0] ?? 1])),
        payload: Object.fromEntries(payload.map((t) => [t, mang.includes(t) ? [] : 1])) });
      const seller = khai.sellerBatBuocTheoVersion?.[String(v)];
      const lamGoc = lam0; const lam = (bo) => (seller ? { ...lamGoc(bo), seller: { accountRef: "a", displayName: null, phone: "+84900000000", phoneStatus: "available", seenAt: "2026-12-21T00:00:30.000Z" } } : lamGoc(bo));
      const metaTuyChon = khai.metaTuyChonVersion?.includes(v);
      const n = `${khai.ma} v${v} ${kind}`;
      const thu = (sua, chu, lop, tuy) => { const i = lam(); const them = sua(i); doPhai(dung(ma, khai, v, them ?? [i], tuy), chu, lop, `${n} ${lop} ${chu}`); };
      if (AC === "BT3-AC-4") {
        xanh(dung(ma, khai, v, [lam()]), `${n} nguyên bản`);
        xanh(dung(ma, khai, v, []), `${n} 0 bản ghi`);
        xanh(dung(ma, khai, v, [lam()], { suaM: (m) => { m.error = "lượt đứt giữa chừng"; } }), `${n} có error`);
        for (const t of ["source", "sourceId", "kind", "fetchedAt", "payload", ...(metaTuyChon ? [] : ["meta"])]) thu((i) => { i[t] = undefined; if (t === "source") return [{ ...i, source: undefined }]; }, `'${t}'`, "bản ghi thiếu trường");
        for (const [t, g] of [["sourceId", 7], ["fetchedAt", "hôm qua"], ["payload", []], ["payload", null], ["meta", "chữ"], ["meta", []]]) thu((i) => { i[t] = g; }, `'${t}'`, "bản ghi sai kiểu");
        thu((i) => { i.meta = null; }, "'meta'", "meta null");
        thu((i) => { i.sourceId = ""; }, "'sourceId'", "sourceId rỗng");
        thu(() => [null], "null", "bản ghi null");
        thu(() => ({ khong: "mảng" }), "mảng", "tệp không phải mảng");
        thu((i) => [{ ...i, source: "nguon-khac" }], "source", "source lệch");
        for (const t of Object.keys(HOP_DONG.manifest.batBuoc)) thu(() => {}, t, "manifest thiếu trường", { suaM: (m) => { delete m[t]; } });
        for (const [t, g] of [["city", 1], ["startedAt", "x"], ["schemaVersion", "4"], ["counts", []], ["files", {}]]) thu(() => {}, `'${t}'`, "manifest sai kiểu", { suaM: (m) => { m[t] = g; } });
        thu(() => {}, "schemaVersion 99", "phiên bản lạ", { suaM: (m) => { m.schemaVersion = 99; } });
        thu(() => {}, "city", "city ngoài bảng", { suaM: (m) => { m.city = "noi-khac"; } });
        thu(() => {}, "snapshotId", "snapshotId lệch", { suaM: (m) => { m.snapshotId += "x"; } });
        thu(() => {}, "items khai 2", "số bản ghi lệch", { suaM: (m) => { m.counts.items = 2; } });
        thu(() => {}, "bytes", "bytes lệch", { suaM: (m) => { m.files[0].bytes += 1; } });
        thu(() => {}, "checksum", "băm lệch", { suaTep: (z) => Buffer.concat([z, Buffer.from([0])]) });
        thu(() => {}, "không có trên đĩa", "thiếu tệp", { suaM: (m) => { m.files[0].name = "items-0002.json.gz"; } });
      } else {
        for (let b = 0; b < (boHai?.length ?? 1); b++) xanh(dung(ma, khai, v, [lam(b)]), `${n} bộ ${b + 1}`);
        for (const t of meta) thu((i) => { delete i.meta[t]; }, `'${t}'`, "thiếu meta");
        for (const t of payload) thu((i) => { delete i.payload[t]; }, `'${t}'`, "thiếu payload");
        for (const t of mang) thu((i) => { i.payload[t] = {}; }, `payload.${t}`, "payload không phải mảng");
        for (const t of Object.keys(liet)) thu((i) => { i.meta[t] = "giá trị lạ"; }, `meta.${t}`, "meta ngoài danh sách");
        for (const t of seller ?? []) thu((i) => { delete i.seller[t]; }, `'seller.${t}'`, "thiếu seller");
        if (seller) {
          thu((i) => { delete i.seller; }, "'seller'", "thiếu seller");
          thu((i) => { i.seller.phone = "0900000000"; }, "seller.phone", "seller sai khuôn");
          thu((i) => { i.seller.phoneStatus = "la"; }, "seller.phoneStatus", "seller sai khuôn");
        }
        if (boHai) { thu((i) => { i.meta = {}; }, `'${boHai[0][0]}'`, "không khớp bộ nào"); }
        thu((i) => { i.kind = "loai-la"; }, "kind", "loại bản ghi lạ");
      }
    }
  return kq;
}

const loi = [];
const dem = (lot) => Object.entries(lot.reduce((a, x) => ({ ...a, [x.lop]: (a[x.lop] ?? 0) + 1 }), {})).map(([k, v]) => `${k} ${v}`).join(" · ") || "không";
try {
  const kiem = doc("kiem.mjs"), hd = doc("hop-dong.mjs");
  const that = chayMaTran(await nap(kiem, hd));
  console.log(`bản của vòng: ${that.nguon.size} nguồn, ${that.bo} bộ nguồn × phiên bản × loại; ${that.goc} bản lành ĐẠT trừ ${that.sai.length}; ${that.o} ô cấy lỗi, lọt ${that.lot.length}`);
  if (that.nguon.size !== 8) loi.push(`thấy ${that.nguon.size} nguồn, chờ 8`);
  if (that.sai.length) loi.push(`bản lành bị từ chối: ${that.sai.slice(0, 5).join(" | ")}`);
  if (that.lot.length) loi.push(`ô lọt: ${dem(that.lot)} — ${that.lot.slice(0, 5).map((x) => x.nhan).join(" | ")}`);
  const thayCho = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`KHÔNG TÌM THẤY CHỖ PHÁ: ${a.slice(0, 60)}`); return s.replace(a, b); };
  const pha = AC === "BT3-AC-4"
    ? [["bản zk nộp", execFileSync("git", ["-C", ROOT, "show", `${BAN_ZK}:collector/contract/kiem.mjs`], { encoding: "utf8" }), "meta null", that.bo],
       ["bỏ so băm", thayCho(kiem, "if (bam !== f.sha256)", "if (false)"), "băm lệch", null],
       ["bỏ so phiên bản", thayCho(kiem, "if (!khai.schemaVersions.includes(manifest.schemaVersion))", "if (false)"), "phiên bản lạ", null]]
    : [["bỏ đòi meta", thayCho(kiem, "if (thieu.length > 0)", "if (false)"), "thiếu meta", null],
       ["bỏ đòi payload", thayCho(kiem, "if (payloadKhai) {", "if (false) {"), "thiếu payload", null],
       ["bỏ bộ một-trong-hai", thayCho(kiem, "if (!khopBo) {", "if (false) {"), "không khớp bộ nào", null]];
  for (const [ten, ma, lop, so] of pha) {
    const r = chayMaTran(await nap(ma, hd)); const n = r.lot.filter((x) => x.lop === lop).length;
    console.log(`chiều đỏ, ${ten}: lọt ${dem(r.lot)}`);
    if (!n || (so !== null && n !== so)) loi.push(`chiều đỏ ${ten}: chờ lọt lớp «${lop}»${so ? ` đúng ${so}` : ""}, thấy ${n}`);
  }
} catch (e) { loi.push(e.message); }
rmSync(goc, { recursive: true, force: true });
if (loi.length) { for (const l of loi) console.log(`ĐỎ ${AC}: ${l}`); process.exit(1); }
console.log(`${AC} đạt`);
