#!/usr/bin/env node
// do-lai-hai-chieu.mjs — E14 (AC-10) của HT99: phép dựng lại lượt S01 ngày 20/12 (phép 12) không đổi kết quả khi thư mục có thêm bản danh
// sách mới, và vẫn đỏ khi bộ thu chọn sai bản. Máy thu giả tự dựng (mã căn giả), nên chạy được ở mọi máy; không mạng, không DB.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { chay, cuoi, khoTam, songSong } from "./lib/kho-tam.mjs";

const PHEP = "_acceptance/s01-luat-tuan-ghim-danh-sach/probes/do-lai-2012.mjs";
const BAN_KY = "ef37bcc6a"; // commit gộp của hồ sơ s01: bản phép đo trước khi sửa
const KHONG_GHIM = "không ghim: lô đầu lấy bản thử", GHIM = "ghim bản tuần: lô đầu lấy bản tuần", TEN_SAI = "ghim tên không có", CHI_DOC = "chỉ đọc:";
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out, 1500)); } };
const kho = khoTam("ht99-dolai-");
try {
  execFileSync("npx", ["tsc", "-p", "tsconfig.json"], { cwd: join(kho.dir, "collector"), stdio: ["ignore", "ignore", "pipe"] });
  const tep = join(kho.dir, "collector/dist/collectors/airbnb-listing.js"), js = readFileSync(tep, "utf8");
  const CT = (await import(pathToFileURL(tep).href)).airbnbListing.id, DS = CT.replace(/-listing$/u, "-discovery");

  // Máy thu giả: bản tuần 246 căn, bản thử 18 căn nằm trong bản tuần; lúc ấy đã thu 129 căn của bản tuần, trong đó 11 căn của bản thử.
  const id = (n) => `gia-${String(n).padStart(4, "0")}`, day = (a, b) => Array.from({ length: b - a }, (_, i) => id(a + i));
  const tuan = day(0, 246), thu = [...day(0, 11), ...day(200, 207)], luocDo = day(0, 129), thuSau = [...day(200, 207), ...day(129, 140)];
  const mayGia = (nhan, moiHon) => {
    const goc = join(kho.goc, nhan), tp = join(goc, "collector/snapshots/hanoi"), st = join(goc, "collector/state");
    mkdirSync(st, { recursive: true });
    const ban = (loai, luc, ds) => { const d = join(tp, `hanoi__${loai}__${luc}`); mkdirSync(d, { recursive: true }); writeFileSync(join(d, "items-0001.json.gz"), gzipSync(JSON.stringify(ds.map((sourceId) => ({ sourceId }))))); };
    ban(DS, "2026-12-19T130006128", day(0, 18)); ban(DS, "2026-12-20T125849571", tuan); ban(DS, "2026-12-20T130005660", thu); ban(CT, "2026-12-20T130105000", thuSau);
    if (moiHon) { ban(DS, "2026-12-27T124856117", day(100, 350)); ban(DS, "2026-12-28T130005955", [...day(0, 14), ...day(230, 234)]); }
    writeFileSync(join(st, `hanoi__${CT}.json`), JSON.stringify({ doneIds: [...luocDo, ...thuSau] }));
    return goc;
  };
  const cu = mayGia("may-luc-do", false), moi = mayGia("may-hom-nay", true);

  // Mỗi ca một bản chép dist riêng, để chạy song song mà không đè nhau.
  const phepCu = kho.git("show", `${BAN_KY}:${PHEP}`), phepMoi = readFileSync(join(kho.dir, PHEP), "utf8");
  const CHON = "if (!pin)", TRA = "return pin;", MOI_NHAT = "return dirs[dirs.length - 1];";
  for (const m of [CHON, TRA, MOI_NHAT]) if (js.split(m).length !== 2) throw new Error(`mẫu gài lỗi không còn đúng một chỗ: ${m}`);
  const chayCa = async (nhan, phep, ma, may) => {
    const d = join(kho.goc, `cay-${nhan}`); mkdirSync(join(d, PHEP, ".."), { recursive: true });
    execFileSync("cp", ["-R", join(kho.dir, "collector"), join(d, "collector")]);
    writeFileSync(join(d, PHEP), phep); writeFileSync(join(d, "collector/dist/collectors/airbnb-listing.js"), ma);
    return chay("node", [PHEP], { cwd: d, env: { MAY_THU_GOC: may } });
  };
  const ca = [
    ["phep-moi-may-luc-do", phepMoi, js, cu, []],
    ["phep-moi-may-hom-nay", phepMoi, js, moi, []],
    ["phep-cu-may-luc-do", phepCu, js, cu, []],
    ["phep-cu-may-hom-nay", phepCu, js, moi, [KHONG_GHIM]],
    ["bo-qua-ghim", phepMoi, js.replace(CHON, "if (true)"), moi, [GHIM, TEN_SAI]],
    ["khong-ghim-lay-ban-cu-nhat", phepMoi, js.replace(MOI_NHAT, "return dirs[0];"), moi, [KHONG_GHIM]],
  ];
  const kq = await songSong(ca.map(([n, p, m, g]) => () => chayCa(n, p, m, g)), 3);
  ca.forEach(([n, , , , doMuon], i) => {
    const { ma, out } = kq[i];
    const sai = [KHONG_GHIM, GHIM, TEN_SAI, CHI_DOC].filter((d) => !out.includes(`${doMuon.includes(d) ? "ĐỎ" : "đạt"}: ${d}`));
    const cuoiDung = doMuon.length ? out.includes(`DO-LAI-20-12 ĐỎ (${doMuon.length})`) : out.includes("DO-LAI-20-12 OK");
    kiem(ma === (doMuon.length ? 1 : 0) && !sai.length && cuoiDung, `${n} · thoát ${ma} · ${doMuon.length ? `đỏ đúng ${doMuon.length} dòng: ${doMuon.join(" | ")}` : "bốn dòng đạt"}`, out);
  });
} finally { kho.xoa(); }
console.log(hong ? `DO LAI HONG (${hong})` : "DO LAI OK: 6 ca");
process.exit(hong ? 1 : 0);
