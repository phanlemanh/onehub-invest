#!/usr/bin/env node
// log-that.mjs — BT35 E4 (AC-4), trên bản chép nhật ký đã che của BT6 (~/.local/share/onehub/log-bt6, 23/12, bảy mục). Chỉ in tên ngắn và số đếm.
//   soat   bản chép đủ thì 0, thiếu thì 3
//   do     trong một cụm dùng một lần: năm lượt nạp song song, mỗi lượt một schema, rồi so
import { execFileSync, fork, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { bam, khopTen } from "../../../pipeline/so-luot-chay/lich.mjs";

const DAY = import.meta.dirname;
const KHO = path.resolve(DAY, "../../..");
const SHA_CU = "9ea91f1cde34ba672dd706a63118e06d6c8e33a9";
const GOC_LOG = process.env.BT35_LOG_THAT ?? path.join(homedir(), ".local/share/onehub/log-bt6");
const BAY = ["s06-ngay", "cloud-sync", "s03-nap-15phut", "s03-nap-dem", "s03-nap-dem/doc-gop", "nap-s05", "so-luot-chay"];
const N = "buoc-moi-gia";
const tenNgan = (m) => m.ten ?? m.schedule;
const doi = (dung, cau) => {
  if (!dung) throw new Error(cau);
};

function banChep() {
  const thieu = (cau) => Object.assign(new Error(`thiếu bản chép nhật ký: ${cau}`), { ma: 3 });
  if (!existsSync(GOC_LOG)) throw thieu("không có thư mục bản chép");
  const lich = readdirSync(GOC_LOG).filter((f) => f.endsWith(".plist")).map((f) => {
    const chu = readFileSync(path.join(GOC_LOG, f), "utf8");
    const o = (k) => new RegExp(`<key>${k}</key>\\s*<string>([^<]*)`).exec(chu)?.[1] ?? "";
    return { nhan: o("Label"), log: o("StandardOutPath") };
  });
  return BAY.map((ngan) => {
    const m = MUC.find((x) => tenNgan(x) === ngan);
    doi(m, `bản khai không còn mục ${ngan}`);
    const l = lich.find((x) => khopTen(x.nhan, m.label));
    const log = l && path.join(GOC_LOG, path.basename(l.log));
    if (!log || !existsSync(log) || statSync(log).size === 0) throw thieu(`mục ${ngan}`);
    const dong = readFileSync(log, "utf8").split("\n").filter((d) => khopTen(/^JOB STEP \[([^\]]*)\]/.exec(d)?.[1] ?? "", m.job));
    if (dong.length === 0) throw thieu(`mục ${ngan} không có dòng nào`);
    return { ...m, ngan, log, cuoi: Date.parse(/ luc (\S+)$/.exec(dong.at(-1))?.[1]) || null };
  });
}
/** Khai giả: mọi mục thêm một bước cuối; dạng ngắn nào hôm nay chạy tới bước cuối thì cũng chạy bước mới. */
const khaiGia = (m) => ({ ...m, steps: [...m.steps, N], oldSteps: m.steps, shortForms: m.shortForms?.map((d) => (d.at(-1) === m.steps.at(-1) ? [...d, N] : d)) });

/** [tên lượt nạp, mã, khai báo, mốc giờ] */
const NAP = {
  nayCu: ["cu", "nay", "that"], nayMoi: ["moi", "nay", "that"], giaMuoi: ["moi", "gia", "muoi"], giaThat: ["moi", "gia", "that"], giaCu: ["cu", "gia", "that"],
};
const mocCua = (moc, m, luc) => (moc === "muoi" && m.cuoi ? m.cuoi + 10 * 60_000 : luc);

/** Tiến trình con: nạp bảy mục hai lần vào schema riêng, ghi mã lượt của từng dòng và trạng thái từng lượt. */
async function nap(ten, thuMucNap, luc, ra) {
  const [, khai, moc] = NAP[ten];
  const { napJob } = await import(pathToFileURL(path.join(thuMucNap, "so-luot-chay/nap.mjs")));
  const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
  const schema = `bt35_${ten.toLowerCase()}`;
  const url = process.env.DATABASE_URL;
  const db = new Client({ connectionString: `${url}${url.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}` });
  await db.connect();
  try {
    await db.query(`CREATE SCHEMA ${schema}`);
    for (const t of ["178_so_luot_chay", "182_so_luot_chay_theo_lich", "186_luot_ngan_hien_xong_ngay"]) await db.query(readFileSync(path.join(KHO, `db/migrations/${t}.sql`), "utf8"));
    const muc = banChep();
    const mot = async (m) => (await napJob(db, khai === "gia" ? khaiGia(m) : m, { log: m.log, luc: mocCua(moc, m, luc) })).them;
    for (const m of muc) doi((await mot(m)) > 0, `${m.ngan}: không nạp dòng nào`);
    let lai = 0;
    for (const m of muc) lai += await mot(m);
    doi(lai === 0, `nạp lại thêm ${lai} dòng`);
    const dong = (await db.query("SELECT schedule, job, line_hash || '#' || repeat_no AS k, run_key FROM job_step_runs")).rows.map((r) => [`${r.schedule}|${bam(r.job)}|${r.k}`, r.run_key]);
    const luot = (await db.query("SELECT schedule, job, run_key, status FROM job_runs")).rows
      .map((r) => [`${tenNgan(muc.find((m) => m.schedule === r.schedule && khopTen(r.job, m.job)))}|${r.run_key}`, r.status]);
    writeFileSync(ra, JSON.stringify({ dong, luot }));
  } finally {
    await db.end();
  }
}

/** Lượt đang ok ở khai báo hôm nay mà thôi ok khi khai giả, phải bằng đúng hai tập bộ đếm riêng cho phép; lượt khác giữ nguyên trạng thái. */
function soGia(nay, gia, rieng) {
  const phep = new Set(Object.entries(rieng).flatMap(([ten, r]) => [...r.moiNhat, ...r.hon1Doi].map((k) => `${ten}|${k}`)));
  const sau = new Map(gia.luot);
  doi(sau.size === nay.luot.length && nay.luot.every(([k]) => sau.has(k)), "BT35 khai giả làm đổi mã lượt");
  const lech = nay.luot.filter(([k, t]) => t === "ok" && sau.get(k) !== "ok").map(([k]) => k);
  const oan = lech.filter((k) => !phep.has(k));
  doi(oan.length === 0, `BT35 lượt xong thành dở: ${oan.length} lượt ngoài hai tập được trừ`);
  doi(lech.length === phep.size, `BT35 bộ đếm riêng trừ ${phep.size} lượt mà chỉ ${lech.length} lượt đổi`);
  const khac = nay.luot.filter(([k, t]) => t !== "ok" && sau.get(k) !== t);
  doi(khac.length === 0, `BT35 lượt dở hay hỏng đổi trạng thái: ${khac.length}`);
  return lech.length;
}

async function chinh() {
  const muc = banChep();
  const luc = Date.now();
  const tam = mkdtempSync(path.join(tmpdir(), "bt35-log-"));
  try {
    const thuMuc = {};
    for (const ma of ["cu", "moi"]) {
      thuMuc[ma] = path.join(tam, ma);
      mkdirSync(thuMuc[ma]);
      symlinkSync(path.join(KHO, "pipeline/node_modules"), path.join(thuMuc[ma], "node_modules"));
      cpSync(path.join(KHO, "pipeline/so-luot-chay"), path.join(thuMuc[ma], "so-luot-chay"), { recursive: true });
    }
    for (const t of ["doc", "gom", "job", "job-theo-lich", "kiem", "lich", "nap", "phu"]) {
      writeFileSync(path.join(thuMuc.cu, "so-luot-chay", `${t}.mjs`), execFileSync("git", ["-C", KHO, "show", `${SHA_CU}:pipeline/so-luot-chay/${t}.mjs`]));
    }
    const kq = Object.fromEntries(await Promise.all(Object.entries(NAP).map(([ten, [ma]]) => new Promise((xong, hong) => {
      const ra = path.join(tam, `${ten}.json`);
      fork(import.meta.filename, ["nap", ten, thuMuc[ma], String(luc), ra]).on("close", (m) => (m === 0 ? xong([ten, JSON.parse(readFileSync(ra, "utf8"))]) : hong(new Error(`lượt nạp ${ten} thoát ${m}`))));
    }))));
    const demRieng = (moc) => {
      const tep = path.join(tam, `muc-${moc}.json`);
      writeFileSync(tep, JSON.stringify(muc.map((m) => ({ ten: m.ngan, job: m.job, steps: m.steps, oldSteps: m.oldSteps, shortForms: m.shortForms, dauKet: m.dauKet, log: m.log, luc: mocCua(moc, m, luc) / 1000 }))));
      return JSON.parse(execFileSync("python3", ["-I", path.join(DAY, "dem-rieng.py"), tep], { encoding: "utf8" }));
    };

    // 1. Khai báo hôm nay: mã cũ và mã mới như nhau.
    const cu = new Map(kq.nayCu.dong);
    doi(cu.size > 0 && cu.size === kq.nayMoi.dong.length, `BT35 khác số dòng: ${cu.size} và ${kq.nayMoi.dong.length}`);
    const lechDong = kq.nayMoi.dong.filter(([k, v]) => cu.get(k) !== v).length;
    const ttCu = new Map(kq.nayCu.luot);
    const lechTt = kq.nayMoi.luot.filter(([k, t]) => ttCu.get(k) !== t).length;
    doi(lechDong === 0 && lechTt === 0, `BT35 khai báo hôm nay: ${lechDong} dòng khác mã lượt, ${lechTt} lượt khác trạng thái`);

    // 2. Khai giả, ở hai mốc giờ.
    const tru = {};
    for (const [ten, moc] of [["giaMuoi", "muoi"], ["giaThat", "that"]]) {
      const rieng = demRieng(moc);
      for (const m of muc) {
        const xong = kq.nayMoi.luot.filter(([k, t]) => k.startsWith(`${m.ngan}|`) && t === "ok").length;
        doi(xong === rieng[m.ngan].xong, `BT35 lệch bộ đếm riêng ở ${m.ngan}: sổ ${xong} lượt xong, đếm riêng ${rieng[m.ngan].xong}`);
        console.log(`${moc === "muoi" ? "10 phút sau dòng cuối" : "giờ chạy"} · ${m.ngan}: ${xong} lượt xong, trừ ${rieng[m.ngan].moiNhat.length} mới nhất, ${rieng[m.ngan].hon1Doi.length} hơn một đời`);
      }
      tru[ten] = soGia(kq.nayMoi, kq[ten], rieng);
    }
    doi(tru.giaMuoi > tru.giaThat, "mốc 10 phút phải còn lượt đang chờ, nếu không thì mức chờ chưa được đo");

    // 3. Chiều đỏ: cùng khai giả với mã cũ; thiếu bản chép.
    let cau = "";
    try {
      soGia(kq.nayMoi, kq.giaCu, demRieng("that"));
    } catch (e) {
      cau = e.message;
    }
    doi(/^BT35 lượt xong thành dở: [1-9]/.test(cau), `chiều đỏ lọt: mã cũ ra «${cau}»`);
    const trong = spawnSync(process.execPath, [import.meta.filename, "soat"], { env: { ...process.env, BT35_LOG_THAT: path.join(tmpdir(), "bt35-khong-co") }, encoding: "utf8" });
    doi(trong.status === 3, `thiếu bản chép phải thoát 3, đang thoát ${trong.status}`);
    console.log(`không có trong bản chép: ${MUC.map(tenNgan).filter((t) => !BAY.includes(t)).join(", ")}`);
    console.log(`BT35-AC-4 đạt: ${cu.size} dòng, ${ttCu.size} lượt; khai báo hôm nay 0 dòng khác mã lượt, 0 lượt khác trạng thái · khai giả trừ đúng ${tru.giaMuoi} lượt ở mốc 10 phút, ${tru.giaThat} lượt ở giờ chạy, 0 lượt dở hay hỏng đổi trạng thái · mã cũ: ${cau} · ${Math.round((Date.now() - luc) / 1000)} giây`);
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

try {
  const [lenh, ...o] = process.argv.slice(2);
  if (lenh === "soat") banChep();
  else if (lenh === "nap") await nap(o[0], o[1], Number(o[2]), o[3]);
  else if (lenh === "do") await chinh();
  else throw new Error("dùng: log-that.mjs soat | do");
} catch (e) {
  console.error(e.message);
  process.exitCode = e.ma ?? 1;
}
