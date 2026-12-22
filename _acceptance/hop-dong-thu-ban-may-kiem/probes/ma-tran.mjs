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

const MAU = { string: "a", number: 1, boolean: true, object: {}, array: [], any: 1 };
const mau = (kieu) => structuredClone(MAU[(kieu ?? "any").split("|")[0]]);
const saiKieu = (kieu) => (!kieu || kieu.includes("any") ? undefined : structuredClone(MAU[["number", "string", "object", "array"].find((k) => !kieu.split("|").includes(k))]));

function chayMaTran({ HOP_DONG, khuonCua, kiemSnapshot }) {
  const kq = { goc: 0, o: 0, lot: [], sai: [], nguon: new Set(), bo: 0 };
  let loaiLuot;
  const dung = (ma, khai, v, items, { suaM, suaTep, ten: tenRieng } = {}) => {
    const ten = tenRieng ?? (/^S\d\d$/.test(ma) ? `gia-${ma.toLowerCase()}` : ma);
    const city = [khai.cityTheoVersion?.[String(v)] ?? khai.city].flat()[0];
    const id = `${city}__${ten}__g${++stt}`; const d = join(goc, id); mkdirSync(d);
    const than = Array.isArray(items) ? items.map((x) => (x && typeof x === "object" ? { source: ten, ...x } : x)) : items;
    const z = gzipSync(JSON.stringify(than));
    const m = { snapshotId: id, city, source: ten, startedAt: "2026-12-21T00:00:00.000Z", finishedAt: "2026-12-21T00:01:00.000Z",
      schemaVersion: v, counts: { items: Array.isArray(than) ? than.length : 0 }, coverage: loaiLuot ? { loai: loaiLuot } : {},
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
  // mỗi loại bản ghi một bộ; loại có nhánh theo meta (S08) thêm mỗi giá trị một bộ; loại lượt riêng (S03 tải bù ảnh) một bộ ở phiên bản mới nhất
  const cacBo = (khai, v) => {
    const kinds = Array.isArray(khai.kinds) ? khai.kinds : [`gia-${khai.kinds.chua[0]}loai`];
    const bo = kinds.flatMap((kind) => { const nh = khai.nhanhTheoMeta?.[kind]; return nh ? khai.metaEnum[kind][nh.truong].map((g) => ({ kind, ep: { [nh.truong]: g } })) : [{ kind, ep: {} }]; });
    return v === khai.schemaVersions.at(-1) ? [...bo, ...Object.keys(khai.khuonTheoLoai ?? {}).map((loai) => ({ loai, ep: {} }))] : bo;
  };
  for (const [ma, khai] of Object.entries(HOP_DONG.nguon)) for (const v of khai.schemaVersions)
    for (const { kind, loai, ep } of cacBo(khai, v)) {
      kq.bo++; kq.nguon.add(khai.ma); loaiLuot = loai;
      const k = khuonCua(ma, { kind, version: v, loai, meta: ep }); const { meta, payload, kieuMeta, kieuPayload } = k;
      const boHai = khai.metaMotTrongHai?.[kind]; const liet = khai.metaEnum?.[kind] ?? {};
      const lam0 = (bo = 0) => ({ sourceId: "ma-1", ...(kind ? { kind } : {}), fetchedAt: "2026-12-21T00:00:30.000Z",
        meta: { ...Object.fromEntries([...meta, ...(boHai?.[bo] ?? [])].map((t) => [t, liet[t]?.[0] ?? mau(kieuMeta[t])])), ...ep },
        payload: Object.fromEntries(payload.map((t) => [t, mau(kieuPayload[t])])) });
      const seller = khai.sellerBatBuocTheoVersion?.[String(v)];
      const lamGoc = lam0; const lam = (bo) => (seller ? { ...lamGoc(bo), seller: { accountRef: "a", displayName: null, phone: "+84900000000", phoneStatus: "available", seenAt: "2026-12-21T00:00:30.000Z" } } : lamGoc(bo));
      const metaTuyChon = khai.metaTuyChonVersion?.includes(v);
      const n = `${khai.ma} v${v} ${kind ?? loai}${Object.values(ep).map((x) => `/${x}`).join("")}`;
      const thu = (sua, chu, lop, tuy) => { const i = lam(); const them = sua(i); doPhai(dung(ma, khai, v, them ?? [i], tuy), chu, lop, `${n} ${lop} ${chu}`); };
      if (AC === "BT3-AC-4") {
        xanh(dung(ma, khai, v, [lam()]), `${n} nguyên bản`);
        xanh(dung(ma, khai, v, []), `${n} 0 bản ghi`);
        xanh(dung(ma, khai, v, [lam()], { suaM: (m) => { m.error = "lượt đứt giữa chừng"; } }), `${n} có error`);
        for (const t of ["source", "sourceId", ...(kind ? ["kind"] : []), "fetchedAt", "payload", ...(metaTuyChon ? [] : ["meta"])]) thu((i) => { i[t] = undefined; if (t === "source") return [{ ...i, source: undefined }]; }, `'${t}'`, "bản ghi thiếu trường");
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
        for (const g of [undefined, "1", null]) thu(() => {}, "counts.items", "số bản ghi không phải số", { suaM: (m) => { m.counts.items = g; } });
        for (const t of Object.keys(HOP_DONG.manifest.filesMoiDong)) {
          thu(() => {}, `'${t}'`, "dòng tệp thiếu trường", { suaM: (m) => { delete m.files[0][t]; } });
          for (const g of [null, t === "bytes" ? "9" : 7]) thu(() => {}, `'${t}'`, "dòng tệp sai kiểu", { suaM: (m) => { m.files[0][t] = g; } });
        }
        for (const g of [".", "../manifest.json", ""]) thu(() => {}, "'name'", "đường tệp ra ngoài", { suaM: (m) => { m.files[0].name = g; } });
        for (const g of ["1", "Dec 21 2026"]) {
          for (const t of ["startedAt", "finishedAt"]) thu(() => {}, `'${t}'`, "mốc giờ không ISO", { suaM: (m) => { m[t] = g; } });
          thu((i) => { i.fetchedAt = g; }, "'fetchedAt'", "mốc giờ không ISO");
        }
        for (const [t, k] of Object.entries(HOP_DONG.manifest.tuYChon)) thu(() => {}, `'${t}'`, "trường tuỳ chọn sai kiểu", { suaM: (m) => { m[t] = saiKieu(k); } });
        thu(() => {}, "bytes", "bytes lệch", { suaM: (m) => { m.files[0].bytes += 1; } });
        thu(() => {}, "checksum", "băm lệch", { suaTep: (z) => Buffer.concat([z, Buffer.from([0])]) });
        thu(() => {}, "không có trên đĩa", "thiếu tệp", { suaM: (m) => { m.files[0].name = "items-0002.json.gz"; } });
      } else {
        for (let b = 0; b < (boHai?.length ?? 1); b++) xanh(dung(ma, khai, v, [lam(b)]), `${n} bộ ${b + 1}`);
        for (const t of meta) thu((i) => { delete i.meta[t]; }, `'${t}'`, "thiếu meta");
        for (const t of payload) thu((i) => { delete i.payload[t]; }, `'${t}'`, "thiếu payload");
        for (const [nhom, ds, kieu] of [["meta", meta, kieuMeta], ["payload", payload, kieuPayload]]) for (const t of ds) {
          const choNull = (kieu[t] ?? "").split("|").some((x) => x === "null" || x === "any");
          if (!choNull) thu((i) => { i[nhom][t] = null; }, `'${t}'`, `${nhom} null`);
          else { const i = lam(); i[nhom][t] = null; xanh(dung(ma, khai, v, [i]), `${n} ${nhom}.${t} null được phép`); }
          const g = saiKieu(kieu[t]); if (g !== undefined) thu((i) => { i[nhom][t] = g; }, `'${t}'`, `${nhom} sai kiểu`);
        }
        for (const t of Object.keys(liet)) thu((i) => { i.meta[t] = "giá trị lạ"; }, `meta.${t}`, "meta ngoài danh sách");
        for (const t of seller ?? []) thu((i) => { delete i.seller[t]; }, `'seller.${t}'`, "thiếu seller");
        if (seller) {
          thu((i) => { delete i.seller; }, "'seller'", "thiếu seller");
          thu((i) => { i.seller.phone = "0900000000"; }, "seller.phone", "seller sai khuôn");
          thu((i) => { i.seller.phoneStatus = "la"; }, "seller.phoneStatus", "seller sai khuôn");
          for (const [t, g] of [["accountRef", null], ["accountRef", ""], ["accountRef", 7], ["displayName", 5], ["seenAt", "rac"], ["seenAt", null], ["phone", null], ["phone", 84900000000], ["phoneStatus", null]])
            thu((i) => { i.seller[t] = g; }, `seller.${t}`, "seller sai giá trị");
        }
        if (boHai) { thu((i) => { i.meta = {}; }, `'${boHai[0][0]}'`, "không khớp bộ nào"); }
        // mỗi trường của mỗi bộ một-trong-hai: bỏ, null, sai kiểu (danh sách trường đọc từ bảng, bản lành của đúng bộ ấy đã ĐẠT ở trên)
        for (const [b, ds] of (boHai ?? []).entries()) for (const t of ds) {
          const thuBo = (sua, lop) => { const i = lam(b); sua(i); doPhai(dung(ma, khai, v, [i]), `'${t}'`, lop, `${n} bộ ${b + 1} ${lop} ${t}`); };
          thuBo((i) => { delete i.meta[t]; }, "thiếu trường của bộ");
          if (!(kieuMeta[t] ?? "").includes("null")) thuBo((i) => { i.meta[t] = null; }, "trường của bộ null");
          thuBo((i) => { i.meta[t] = {}; }, "trường của bộ sai kiểu");
        }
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
       ["bỏ xét dòng tệp", thayCho(kiem, "Object.entries(HOP_DONG.manifest.filesMoiDong)", "[]"), "dòng tệp thiếu trường", null],
       ["mốc giờ đọc lỏng", kiem, "mốc giờ không ISO", null, thayCho(hd, '/^\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d(\\.\\d+)?Z$/.test(giaTri) && ', "")],
       ["bỏ so phiên bản", thayCho(kiem, "if (!khai.schemaVersions.includes(manifest.schemaVersion))", "if (false)"), "phiên bản lạ", null]]
    : [["bỏ xét trường meta", thayCho(kiem, 'if (!xetTruong("meta", bang, k.kieuMeta)) du = false;', ""), "thiếu meta", null],
       ["bỏ xét trường payload", thayCho(kiem, 'xetTruong("payload", k.payload, k.kieuPayload);', ""), "thiếu payload", null],
       ["bỏ xét kiểu và null", thayCho(kiem, "kieu[t] ? !khopKieu(giaTri, kieu[t]) : giaTri === null", "false"), "payload null", null],
       ["bỏ xét kiểu của bộ", thayCho(kiem, 'if (khopBo && !xetTruong("meta", khopBo, k.kieuMeta)) du = false;', ""), "trường của bộ null", null],
       ["bỏ xét giá trị seller", thayCho(kiem, "else if (kieu[t] && (", "else if (false && ("), "seller sai giá trị", null],
       ["bỏ bộ một-trong-hai", thayCho(kiem, "if (!khopBo) {", "if (false) {"), "không khớp bộ nào", null]];
  for (const [ten, ma, lop, so, bangPha] of pha) {
    const r = chayMaTran(await nap(ma, bangPha ?? hd)); const n = r.lot.filter((x) => x.lop === lop).length;
    console.log(`chiều đỏ, ${ten}: lọt ${dem(r.lot)}`);
    if (!n || (so !== null && n !== so)) loi.push(`chiều đỏ ${ten}: chờ lọt lớp «${lop}»${so ? ` đúng ${so}` : ""}, thấy ${n}`);
  }
} catch (e) { loi.push(e.message); }
rmSync(goc, { recursive: true, force: true });
if (loi.length) { for (const l of loi) console.log(`ĐỎ ${AC}: ${l}`); process.exit(1); }
console.log(`${AC} đạt`);
