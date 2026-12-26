#!/usr/bin/env node
// cloud-sync-kieu.mjs — HT85 bat-lai-dong-bo-tang-dan: một lệnh cho người trực đường đồng bộ lên cloud. Chỉ chạm máy thu: tệp cấu hình
// ~/.oneinvest/cloud.env và bảng cloud_sync_ledger_meta của DB local; không gọi cloud, không in giá trị khoá nào của tệp.
//   node scripts/cloud-sync-kieu.mjs bat        đặt CLOUD_SYNC_KIEU=tang-dan, CLOUD_SYNC_TRAN_GIAY=240 (từ lượt kế; cần lời riêng của Mạnh)
//   node scripts/cloud-sync-kieu.mjs tat        gỡ hai dòng ấy: mọi lượt lại chép trọn
//   node scripts/cloud-sync-kieu.mjs xem        kiểu đặt, trần, sổ, bảng đang bị chặn, lượt gần nhất, số lượt tăng dần hỏng trong 24 giờ
//   node scripts/cloud-sync-kieu.mjs ep-tron    lượt kế chép trọn, một lần
//   node scripts/cloud-sync-kieu.mjs mo-chan --bang <bảng> --xoa <số khoá> --ly-do "<vì sao>"   cho lượt kế xoá quá nửa MỘT bảng, hạn 24 giờ
// Thoát 0 xong · 2 gõ sai, tệp cấu hình vắng hay sai quyền, không nối được DB. Thoát 2 thì chưa ghi gì.
import { randomBytes } from "node:crypto";
import { chmodSync, closeSync, copyFileSync, fsyncSync, constants, openSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bienKieu, bienSo, docCauHinhTep, docSo } from "../pipeline/lib/so-bam-cloud.mjs";
import { MO_HAN_GIO, moHopLe } from "../pipeline/lib/chan-xoa-cloud.mjs";
import { docDuoi } from "./lib/canh-bao/doc-nguon.mjs";
import { demTangDanHong, dungLuot, duongLogMacDinh } from "./check-freshness.mjs";

export const HAI_DONG = Object.freeze([["CLOUD_SYNC_KIEU", "tang-dan"], ["CLOUD_SYNC_TRAN_GIAY", "240"]]);
export const TRAN_TRONG_MA = 100;
export const DOI_TOI_DA = 200000;
const LENH = ["bat", "tat", "xem", "ep-tron", "mo-chan"];

/** Lỗi người gõ hay máy chưa sẵn sàng: in một dòng, thoát 2, chưa ghi gì. */
class Dung extends Error {}

const laHaiDong = (d) => HAI_DONG.some(([k]) => d.startsWith(`${k}=`));
/** Chữ tệp sau `bat`/`tat`. Mọi dòng khác giữ từng byte, kể cả CRLF và dòng cuối thiếu xuống dòng. `bat` rồi `tat` trả đúng chữ ban đầu. */
export function doiTep(chu, bat) {
  const dong = chu.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  const giu = dong.filter((d) => !laHaiDong(d));
  if (!bat) {
    // Tệp vốn thiếu xuống dòng cuối: `bat` ghi hai dòng LÊN ĐẦU nên bỏ chúng là đủ.
    return giu.join("");
  }
  return HAI_DONG.map(([k, v]) => `${k}=${v}\n`).join("") + giu.join("");
}

function docTep(tep) {
  let st;
  try {
    st = statSync(tep);
  } catch {
    throw new Dung(`không thấy tệp cấu hình ${path.basename(tep)}`);
  }
  if ((st.mode & 0o777) !== 0o600) throw new Dung(`tệp cấu hình ${path.basename(tep)} mang quyền ${(st.mode & 0o777).toString(8)}, phải là 600 — sửa quyền rồi chạy lại`);
  return readFileSync(tep, "utf8");
}

/** Ghi tệp mới cạnh tệp cũ rồi đổi tên: lượt đồng bộ đang đọc luôn thấy tệp cũ trọn hay tệp mới trọn. Bản cũ giữ ở `<tệp>.truoc-<giờ>`. */
function ghiTep(tep, chu, now) {
  const saoLuu = `${tep}.truoc-${now.toISOString().replace(/[-:]/g, "").replace(/\..*/, "Z")}-${randomBytes(2).toString("hex")}`;
  copyFileSync(tep, saoLuu, constants.COPYFILE_EXCL);
  chmodSync(saoLuu, 0o600);
  const tam = `${tep}.tam-${randomBytes(4).toString("hex")}`;
  const fd = openSync(tam, "wx", 0o600);
  try {
    writeSync(fd, chu);
    fsyncSync(fd);
  } catch (e) {
    rmSync(tam, { force: true });
    throw e;
  } finally {
    closeSync(fd);
  }
  chmodSync(tam, 0o600);
  renameSync(tam, tep);
  return saoLuu;
}

function docCo(argv) {
  const co = {};
  for (let i = 0; i < argv.length; i += 2) {
    const k = { "--bang": "bang", "--xoa": "xoa", "--ly-do": "lyDo" }[argv[i]];
    if (!k || argv[i + 1] === undefined || k in co) throw new Dung(`cờ sai: ${argv[i]} — cần --bang <bảng> --xoa <số khoá> --ly-do "<vì sao>"`);
    co[k] = argv[i + 1];
  }
  if (!/^[a-z0-9_]+$/.test(co.bang ?? "")) throw new Dung("--bang phải là tên bảng");
  if (!/^[1-9]\d{0,9}$/.test(co.xoa ?? "")) throw new Dung("--xoa phải là số khoá nguyên dương");
  if (!co.lyDo?.trim()) throw new Dung("thiếu --ly-do");
  return { bang: co.bang, xoa: Number(co.xoa), lyDo: co.lyDo.trim() };
}

async function noiDb(url) {
  const pg = createRequire(new URL("../app/package.json", import.meta.url))("pg");
  const c = new pg.Client({ connectionString: url });
  try {
    await c.connect();
  } catch (e) {
    throw new Dung(`không nối được DB máy thu (${e.code ?? "lỗi nối"})`);
  }
  return c;
}
const DAT = "INSERT INTO cloud_sync_ledger_meta (k, v) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v";

/** Ghi lệnh mở cho một bảng đang bị chặn, cùng giao dịch với một dòng ops_audit. */
async function moChan(c, { bang, xoa, lyDo }, { now }) {
  const so = await docSo(c, { doc: false });
  if (so.trangThai === "vang") throw new Dung("DB này chưa có bảng sổ của đường đồng bộ");
  const bi = so.chan?.[bang];
  if (!bi) throw new Dung(`bảng ${bang} không đang bị chặn${so.chan ? ` — đang chặn: ${Object.keys(so.chan).join(", ")}` : ""}`);
  if (xoa < bi.xoa) throw new Dung(`bảng ${bang} đang mất ${bi.xoa} khoá, --xoa ${xoa} nhỏ hơn — chưa mở`);
  await c.query("BEGIN");
  try {
    await c.query(DAT, [`mo:${bang}`, JSON.stringify({ xoa, ly_do: lyDo, luc: now.toISOString() })]);
    await c.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('cloud-sync-kieu', 'cloud-sync:mo-chan', 'local', $1::jsonb)",
      [JSON.stringify({ bang, xoa, dang_mat: bi.xoa, tren: bi.so, ly_do: lyDo })]);
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  }
  return bi;
}

const giay = (v, macDinh, ten, sai = "lượt sẽ dừng ngay") => {
  try {
    return `${bienSo({ [ten]: v }, ten, macDinh)}`;
  } catch {
    return `${ten} sai khuôn, ${sai}`;
  }
};
/** Lệnh mở quá hạn hay thiếu số thì lượt kế vẫn chặn: nói ra, đừng để người trực tưởng đã mở. */
const chuMo = (m, xoa, now) => (!m ? "" : moHopLe(m, xoa, now) ? ` (có lệnh mở ${m.xoa} khoá)` : ` (lệnh mở ${m.xoa} khoá đã hết hiệu lực: quá 24 giờ hay ít hơn số đang mất)`);
async function xem(c, chuTep, { now, logTep, out }) {
  const cau = docCauHinhTep(chuTep);
  let kieu = cau.CLOUD_SYNC_KIEU === "tang-dan" ? "tăng dần (tang-dan)" : "chép trọn (tron)";
  try {
    bienKieu(cau);
  } catch {
    kieu = "CLOUD_SYNC_KIEU sai khuôn, lượt sẽ dừng ngay; chạy bat hay tat để sửa";
  }
  out(`kiểu đặt: ${kieu}`);
  out(`trần lượt tăng dần: ${giay(cau.CLOUD_SYNC_TRAN_GIAY, TRAN_TRONG_MA, "CLOUD_SYNC_TRAN_GIAY")} giây; đổi quá ${giay(cau.CLOUD_SYNC_DOI_TOI_DA, DOI_TOI_DA, "CLOUD_SYNC_DOI_TOI_DA", "lượt tăng dần sẽ dừng ngay")} dòng thì chép trọn`);
  const so = await docSo(c, { doc: false });
  const chu = { vang: "chưa có bảng sổ", rong: "rỗng", tot: "tốt", hong: `hỏng (${so.lyDo})` }[so.trangThai];
  out(`sổ: ${chu}; ${so.soDong} dòng; đối soát gần nhất ${so.tronNgay ?? "chưa có"}; đã gửi chưa xong ${so.thuLai} lượt liền${so.epTron ? "; đang chờ một lượt trọn do người ép" : ""}`);
  const chan = Object.entries(so.chan ?? {});
  out(`bảng đang bị chặn xoá: ${chan.length ? chan.map(([t, b]) => `${t} ${b.xoa} khoá trên ${b.so} từ ${b.tu}${chuMo(so.mo.get(t), b.xoa, now)}`).join("; ") : "không"}`);
  let luot;
  try {
    luot = dungLuot(docDuoi(logTep));
  } catch {
    out("lượt gần nhất: không đọc được nhật ký");
    out("lượt tăng dần hỏng trong 24 giờ: không đọc được nhật ký");
    return;
  }
  const cuoi = luot.findLast((l) => l.ket || l.ma !== null);
  out(`lượt gần nhất: ${cuoi ? `${cuoi.kieu ?? "không rõ kiểu"}, mã ${cuoi.ma ?? "không có"}${cuoi.pha ? `, hỏng ở pha ${cuoi.pha}` : ""}, bắt đầu ${cuoi.batDau?.toISOString() ?? "không rõ"}` : "chưa có"}`);
  out(`lượt tăng dần hỏng trong 24 giờ: ${demTangDanHong(luot, now)}`);
}

export async function chayLenh(argv, { tep, dbUrl, logTep, now = new Date(), out = console.log, err = console.error } = {}) {
  const [lenh, ...con] = argv;
  try {
    if (!LENH.includes(lenh)) throw new Dung(`lệnh là một trong: ${LENH.join(", ")}`);
    const co = lenh === "mo-chan" ? docCo(con) : con.length ? (() => { throw new Dung(`${lenh} không nhận thêm chữ nào`); })() : null;
    if (lenh === "bat" || lenh === "tat") {
      const cu = docTep(tep);
      const moi = doiTep(cu, lenh === "bat");
      if (moi === cu) out(lenh === "bat" ? "đã bật từ trước, tệp không đổi" : "đã tắt từ trước, tệp không đổi");
      else {
        const sl = ghiTep(tep, moi, now);
        out(`${lenh === "bat" ? "đã bật: lượt kế chỉ gửi dòng đổi, trần 240 giây" : "đã tắt: từ lượt kế mọi lượt chép trọn"}; bản cũ ở ${path.basename(sl)}`);
      }
      return 0;
    }
    const chuTep = lenh === "xem" ? docTep(tep) : null;
    const c = await noiDb(dbUrl);
    try {
      if (lenh === "xem") await xem(c, chuTep, { now, logTep, out });
      else if (lenh === "ep-tron") {
        if ((await docSo(c, { doc: false })).trangThai === "vang") throw new Dung("DB này chưa có bảng sổ của đường đồng bộ");
        await c.query(DAT, ["ep_tron", `${now.toISOString()} ${randomBytes(6).toString("hex")}`]);
        out("lượt kế sẽ chép trọn, một lần");
      } else {
        const bi = await moChan(c, co, { now });
        out(`đã mở ${co.bang}: lượt kế được xoá tới ${co.xoa} khoá (đang mất ${bi.xoa} trên ${bi.so}); hết hạn sau ${MO_HAN_GIO} giờ hay sau một lượt xong`);
      }
    } finally {
      await c.end().catch(() => {});
    }
    return 0;
  } catch (e) {
    err(`cloud-sync-kieu: ${e instanceof Dung ? e.message : `lỗi ${e.code ?? e.name}`}`);
    return 2;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 10).map((d) => d.replace(/^\/\/ ?/, "")).join("\n"));
  } else {
    process.exitCode = await chayLenh(process.argv.slice(2), {
      tep: path.join(homedir(), ".oneinvest/cloud.env"),
      dbUrl: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest",
      logTep: process.env.CLOUD_SYNC_LOG || duongLogMacDinh(),
    });
  }
}
