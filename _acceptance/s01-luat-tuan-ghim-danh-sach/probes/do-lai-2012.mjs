#!/usr/bin/env node
// do-lai-2012.mjs — s01-luat-tuan-ghim-danh-sach AC-3: dựng lại lô chi tiết đầu của lượt S01 ngày 20/12 bằng bản thu thật
// của lượt ấy (bản tuần 246 căn, bản thử 18 căn) và checkpoint thật — CHỈ chạy ở máy thu, vì đọc bản thô không rời máy.
//
//   node _acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs      (sau khi collector/dist đã biên dịch)
//
// Chỉ đọc: checkpoint được nạp vào BỘ NHỚ thành bản chép rồi dựng lại về trước lô chi tiết đầu của ngày ấy (bỏ mọi căn
// của các lô chi tiết ghi từ bản thử trở đi); trình duyệt là bản giả thay trên bản thể playwright-core → 0 lời gọi nguồn,
// 0 snapshot mới, 0 ghi checkpoint. Bộ thu chỉ thấy các bản danh sách có tới lúc ấy, qua một thư mục liên kết tạm: bản ghi sau
// ngày 20/12 không làm đổi kết quả (HT99, Mạnh duyệt 29/12). Cuối lệnh in số căn «còn» của lô đầu với checkpoint hiện tại chỉ để đọc.
import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, stat, symlink } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const NGAY = "2026-12-20"; // ngày của lượt cần dựng lại (giờ UTC trong tên bản)
const repo = fileURLToPath(new URL("../../..", import.meta.url));
const GOC = process.env.MAY_THU_GOC ?? join(homedir(), "dev", "onehub-invest");
const boThuTep = join(repo, "collector", "dist", "collectors", "airbnb-listing.js");
const snapshotRoot = join(GOC, "collector", "snapshots");
const stateDir = join(GOC, "collector", "state");

const { airbnbListing } = await import(pathToFileURL(boThuTep).href);
const DISCOVERY_ID = airbnbListing.id.replace(/-listing$/u, "-discovery");
const cityDir = join(snapshotRoot, "hanoi");
const stateFile = join(stateDir, `hanoi__${airbnbListing.id}.json`);

async function idsCuaBan(ten) {
  const dir = join(cityDir, ten);
  const ids = new Set();
  for (const f of (await readdir(dir)).filter((x) => x.startsWith("items-"))) {
    for (const it of JSON.parse(gunzipSync(await readFile(join(dir, f))).toString("utf8"))) ids.add(String(it.sourceId));
  }
  return ids;
}
const bam = async (f) => createHash("sha256").update(await readFile(f)).digest("hex");

// ---- dựng hình 20/12 từ thư mục snapshot thật: bản tuần là bản có nhiều căn nhất trong ngày, bản thử là bản kế ngay sau ----
const tatCa = (await readdir(cityDir)).sort();
const banNgay = tatCa.filter((d) => d.startsWith(`hanoi__${DISCOVERY_ID}__${NGAY}T`));
const theoSo = await Promise.all(banNgay.map(async (d) => ({ ten: d, ids: await idsCuaBan(d) })));
const tuan = theoSo.filter((b) => b.ids.size > 100);
const thu = tuan.length === 1 ? theoSo.filter((b) => b.ten > tuan[0].ten).slice(0, 1) : [];
if (tuan.length !== 1 || thu.length !== 1) {
  console.log(`ĐỎ: không tìm đúng hai bản danh sách ngày ${NGAY} (bản nhiều căn: ${tuan.length}, bản kế sau: ${thu.length})`);
  process.exit(1);
}
const tenTuan = tuan[0].ten;
const tenThu = thu[0].ten;
const idsTuan = tuan[0].ids;
const idsThu = thu[0].ids;
const checkpointThat = JSON.parse(await readFile(stateFile, "utf8"));
const bamTruoc = await bam(stateFile);
const soBanTruoc = tatCa.length;

// ---- dựng lại checkpoint trong bộ nhớ về trước lô chi tiết đầu của lượt ấy ----
// So theo phần thời điểm trong tên (sau tiền tố hai lần «__»), không so nguyên tên: hai bộ thu có tiền tố khác nhau.
const thoiDiem = (ten) => ten.split("__")[2] ?? "";
const daThuSau = new Set();
for (const d of tatCa.filter((x) => x.startsWith(`hanoi__${airbnbListing.id}__`) && thoiDiem(x) >= thoiDiem(tenThu))) {
  for (const id of await idsCuaBan(d)) daThuSau.add(id);
}
const doneThat = checkpointThat.doneIds ?? [];
const doneLucDo = new Set(doneThat.filter((id) => !daThuSau.has(id)));
const noTuan = [...idsTuan].filter((id) => !doneLucDo.has(id));
const chiThu = [...idsThu].filter((id) => !doneLucDo.has(id) && !idsTuan.has(id));
console.log(`hình ${NGAY}: bản tuần ${idsTuan.size} căn · bản thử ${idsThu.size} căn · checkpoint đã thu lúc đó ${doneLucDo.size} (bỏ ${doneThat.length - doneLucDo.size} căn của các lô ghi sau)`);
console.log(`tính tay: nợ của bản tuần ${noTuan.length} căn · bản thử ghi trước đó mà không nằm trong bản tuần ${chiThu.length} căn`);

// ---- chạy collect() thật với trình duyệt giả ----
const pw = join(dirname(createRequire(boThuTep).resolve("playwright-core")), "index.mjs");
const { chromium } = await import(pathToFileURL(pw).href);
const tenViet = (ten) => (ten === tenTuan ? "bản tuần" : ten === tenThu ? "bản thử" : "bản khác");

// Thư mục snapshot như lúc lô đầu chạy: chỉ các bản danh sách có tới bản thử, mỗi bản là một liên kết tới bản thật.
const gocLucDo = await mkdtemp(join(tmpdir(), "s01-2012-"));
process.on("exit", () => rmSync(gocLucDo, { recursive: true, force: true }));
await mkdir(join(gocLucDo, "hanoi"));
const banLucDo = tatCa.filter((d) => d.startsWith(`hanoi__${DISCOVERY_ID}__`) && d <= tenThu);
for (const d of banLucDo) await symlink(join(cityDir, d), join(gocLucDo, "hanoi", d));

async function doLai(bien) {
  const kho = { ...checkpointThat, doneIds: [...doneLucDo] };
  const launchGoc = chromium.launch;
  const dem = { mo: 0, goi: [] };
  chromium.launch = async () => {
    dem.mo++;
    return {
      newPage: async () => ({
        waitForResponse: async () => null,
        goto: async (url) => {
          dem.goi.push(String(new URL(url).pathname.split("/").pop() ?? ""));
          return { status: () => 200 };
        },
        evaluate: async () => {},
        $eval: async () => '{"song":1}',
        title: async () => "Trang giả",
      }),
      close: async () => {},
    };
  };
  const dongLog = [];
  const cu = Object.fromEntries(Object.entries(process.env).filter(([k]) => /^S01_|LISTING_BATCH$/.test(k)));
  for (const k of Object.keys(cu)) delete process.env[k];
  if (bien !== undefined) process.env.S01_DISCOVERY_SNAPSHOT = bien;
  let ra;
  try {
    const kq = await airbnbListing.collect({
      city: { id: "hanoi", name: "Hà Nội", country: "vn", center: [105.8, 21.0] },
      checkpoint: { get: (k) => kho[k], set: (k, v) => void (kho[k] = v), save: async () => {} },
      rateLimit: { take: async () => {} },
      log: (...a) => void dongLog.push(a.join(" ")),
      paths: { snapshotRoot: gocLucDo, stateDir },
    });
    ra = { kq };
  } catch (err) {
    ra = { loi: err instanceof Error ? err.message : String(err) };
  } finally {
    chromium.launch = launchGoc;
    for (const k of Object.keys(process.env)) if (/^S01_|LISTING_BATCH$/.test(k)) delete process.env[k];
    Object.assign(process.env, cu);
  }
  return { ...ra, ...dem, dongLog };
}
const phaDong = (dong) => dong.match(/discovery=(\d+) \(từ (\S+)\), đã fetch=(\d+), còn=(\d+)/u);

let doSo = 0;
function kiem(nhan, dk, chiTiet) {
  if (dk) console.log(`đạt: ${nhan} — ${chiTiet}`);
  else {
    console.log(`ĐỎ: ${nhan} — ${chiTiet}`);
    doSo++;
  }
}
const dongDau = (r) => phaDong(r.dongLog.find((d) => d.startsWith("discovery=")) ?? "");

// 1. không ghim: y như lượt thật ngày ấy — lấy bản thử, còn 7
{
  const r = await doLai(undefined);
  const m = dongDau(r);
  kiem("không ghim: lô đầu lấy bản thử và còn đúng 7 căn (bằng số lượt thật ngày ấy đã ghi)", !!m && tenViet(m[2]) === "bản thử" && Number(m[1]) === idsThu.size && Number(m[4]) === 7 && r.kq.items.length === 7,
    m ? `discovery=${m[1]} (${tenViet(m[2])}), đã fetch=${m[3]}, còn=${m[4]} · lô ${r.kq.items.length} item` : `không có dòng đầu (${r.loi ?? "không lỗi"})`);
}
// 2. ghim bản tuần: còn 117 căn, tất cả thuộc bản tuần (246 − 129 căn của bản tuần đã thu lúc đó), trong đó có đúng
//    7 căn là những căn bản thử đã lấy (bản thử là tập con của bản tuần); lô đầu 25
{
  const r = await doLai(tenTuan);
  const m = dongDau(r);
  const thuChua = [...idsThu].filter((id) => !doneLucDo.has(id));
  kiem("ghim bản tuần: lô đầu lấy bản tuần, còn 117 căn đều thuộc bản tuần (246 − 129), đủ 7 căn của bản thử ở vế không ghim", !!m && tenViet(m[2]) === "bản tuần" && Number(m[1]) === idsTuan.size && Number(m[4]) === noTuan.length && noTuan.length === 117 && chiThu.length === 0 && thuChua.length === 7 && thuChua.every((id) => idsTuan.has(id)) && r.kq.items.length === 25,
    m ? `discovery=${m[1]} (${tenViet(m[2])}), đã fetch=${m[3]}, còn=${m[4]} (tính tay ${noTuan.length}) · lô ${r.kq.items.length} item` : `không có dòng đầu (${r.loi ?? "không lỗi"})`);
}
// 3. ghim tên không có: lỗi trước khi mở trình duyệt
{
  const r = await doLai(`hanoi__${DISCOVERY_ID}__2026-12-19T000000000`);
  kiem("ghim tên không có: dừng bằng lỗi «bản danh sách được ghim không có», 0 trình duyệt, 0 trang", !!r.loi && /bản danh sách được ghim không có/u.test(r.loi) && r.mo === 0 && r.goi.length === 0,
    r.loi ? `lỗi «${r.loi.split(":")[0]}» · trình duyệt ${r.mo} · trang ${r.goi.length}` : `không ném lỗi, ${r.goi.length} trang`);
}
// 4. không ghi gì: checkpoint và thư mục snapshot y như trước
{
  const giong = (await bam(stateFile)) === bamTruoc && (await readdir(cityDir)).length === soBanTruoc;
  kiem("chỉ đọc: checkpoint thật và thư mục snapshot không đổi sau phép đo", giong, `checkpoint ${(await stat(stateFile)).size} byte · ${soBanTruoc} bản trong thư mục`);
}
// chỉ để đọc: với checkpoint hiện tại, ghim bản tuần còn bao nhiêu
{
  const conHienTai = [...idsTuan].filter((id) => !doneThat.includes(id)).length;
  console.log(`để đọc (không chấm): checkpoint hiện tại đã thu ${doneThat.length} căn → ghim bản tuần ngày ấy còn ${conHienTai} căn`);
}
console.log(doSo ? `DO-LAI-20-12 ĐỎ (${doSo})` : "DO-LAI-20-12 OK");
process.exit(doSo ? 1 : 0);
