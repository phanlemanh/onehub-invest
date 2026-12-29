// chuoi-mot.mjs <co-dong|khong-dong|dang-ky|mat-nk2> <cây ở 1f98ef2bb> <tệp E11 bản đang ký> <thư mục kết quả> — một lượt của E1, E2 trên DB chép của riêng nó.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";
import { ngayVn } from "../../../pipeline/lib/do-hang-ngay.mjs";

const [KIEU, CU, TEP_KY, RA] = process.argv.slice(2), REPO = process.cwd();
const TEP = path.join(REPO, "_acceptance/chuan-dau-ra-moi-dem/rang/chuoi-15-phut.mjs"), GIO_GIA = path.join(REPO, "_acceptance/sua-phep-do-e11/rang/gio-gia.mjs");
const DB = chotDbThu({ ten: "chuoi-mot" });
const c = new (createRequire(path.join(REPO, "app/package.json"))("pg").Client)({ connectionString: DB });
await c.connect();
const TAM = mkdtempSync(path.join(tmpdir(), "bt36-"));
const TEN = "scorecard:chuan-dau-ra", QUA_NGAY = "KHÔNG ĐO ĐƯỢC: lượt vắt qua nửa đêm";
let hong = 0;
const xet = (ten, dat, chu = "") => { if (!dat) hong++; console.log(`${dat ? "ĐẠT  " : "HỎNG "} [bộ kiểm] ${ten}${chu ? `: ${chu}` : ""}`); };
const cuaC2 = async () => (await c.query("SELECT * FROM dq_check_results WHERE check_name = $1 ORDER BY id", [TEN])).rows;
/** Chạy một tệp E11. Trả mã thoát, đầu ra, và các mục { dat, ten, dong }. */
function e11(tep, { cwd = REPO, env = {}, gia = false } = {}) {
  const r = spawnSync(process.execPath, [...(gia ? ["--import", GIO_GIA] : []), tep, CU], { cwd, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 1 << 26 });
  const muc = r.stdout.split("\n").flatMap((l) => { const m = /^\d+s (ĐẠT  |HỎNG ) ([^:]+(?:: (?:bản|mã thoát|bước|không|dừng)[^:]*)?)/.exec(l); return m ? [{ dat: m[1] === "ĐẠT  ", ten: m[2], dong: l }] : []; });
  return { ma: r.status, out: r.stdout, err: r.stderr, muc, hong: muc.filter((m) => !m.dat), cuoi: r.stdout.trim().split("\n").at(-1) };
}
/** Cây của kho, chỉ do-lam-giau.mjs là tệp riêng với `cu` thay bằng `moi`. */
function cayKho(cu, moi) {
  const t = mkdtempSync(path.join(TAM, "kho-"));
  for (const x of readdirSync(REPO)) if (!["pipeline", ".git"].includes(x)) symlinkSync(path.join(REPO, x), path.join(t, x));
  mkdirSync(path.join(t, "pipeline"));
  for (const x of readdirSync(path.join(REPO, "pipeline"))) if (x !== "do-lam-giau.mjs") symlinkSync(path.join(REPO, "pipeline", x), path.join(t, "pipeline", x));
  const chu = readFileSync(path.join(REPO, "pipeline/do-lam-giau.mjs"), "utf8");
  if (chu.split(cu).length !== 2) throw new Error(`«${cu}» phải có đúng một lần trong do-lam-giau.mjs`);
  writeFileSync(path.join(t, "pipeline/do-lam-giau.mjs"), chu.replace(cu, () => moi));
  return t;
}
const HOM_NAY = ngayVn(Date.now()), lui = (n) => new Date(Date.parse(`${HOM_NAY}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);

/** Nhân các dòng thật của ngày mới nhất ra bốn ngày, tính lùi từ ngày đang đo. Trả số dòng mỗi ngày. */
async function gieo(that) {
  await c.query("DELETE FROM dq_check_results WHERE check_name = $1", [TEN]);
  for (const n of [3, 2, 1, 0]) for (const r of that) {
    const d = JSON.parse(r.detail), measured_at = `${lui(n)}${d.measured_at.slice(10)}`;
    await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES ($1, $2, $3, $4, $5)", [measured_at, TEN, r.entity, r.status, JSON.stringify({ ...d, day: lui(n), measured_at })]);
  }
  return that.length;
}
const MUC_GHI = ["bản hiện tại", "bản bỏ NK2", "bản bỏ DO3", "bản cũ"];
/** Bốn mục «ghi lại» của một lượt xanh: đủ, đạt, và số dòng từng tên kiểm đúng chiều. */
function soatGhiLai(r) {
  const so = MUC_GHI.map((ten) => { const l = r.muc.find((m) => m.ten === `ghi lại, ${ten}`)?.dong ?? ""; const m = /do3-thay-doi (\d+), do3-kiem-nguoc (\d+), kho-luot-thu (\d+); sau khi xoá (\d+)/.exec(l); return m ? m.slice(1).map(Number) : null; });
  const [nay, boNk2, boDo3, cu] = so;
  const dat = so.every(Boolean) && nay.slice(0, 3).every((x) => x > 0) && so.every((x) => x[3] === 0) && `${boNk2}` === `${[nay[0], nay[1], 0, 0]}` && `${boDo3}` === `${[0, 0, nay[2], 0]}` && `${cu}` === `${nay}`;
  xet("bốn mục ghi lại đúng chiều (thay đổi, kiểm ngược, lượt thu, sau khi xoá)", dat, MUC_GHI.map((t, i) => `${t} ${so[i]}`).join(" · "));
}
const xanh = (r, xoa) => {
  xet("tệp mới đạt mọi mục", r.ma === 0 && r.cuoi === "ĐẠT: mọi mục" && !r.hong.length, `mã ${r.ma}, ${r.muc.length} mục${r.ma ? `; ${r.err.trim().split("\n").at(-1)}` : ""}`);
  xet("số dòng đã xoá bằng số dòng của ngày đang đo", r.out.includes(`đã xoá ${xoa} dòng của bước mới, ngày ${HOM_NAY}\n`), `muốn ${xoa}`);
  soatGhiLai(r);
  writeFileSync(path.join(RA, `${KIEU}.json`), JSON.stringify({ muc: r.muc.map((m) => m.ten) }));
};

try {
  const co = await cuaC2(), ngayThat = [...new Set(co.map((r) => JSON.parse(r.detail).day))].sort().at(-1);
  const that = co.filter((r) => JSON.parse(r.detail).day === ngayThat);
  if (that.length < 7) throw new Error("bản chép chưa có dòng C2 thật");
  console.log(`bản chép có ${co.length} dòng C2 thật, ngày mới nhất ${ngayThat}: ${that.length} dòng`);

  if (KIEU === "co-dong" || KIEU === "dang-ky") {
    const n = await gieo(that), cua = (rows) => JSON.stringify(rows.filter((r) => JSON.parse(r.detail).day !== HOM_NAY)), truoc = cua(await cuaC2());
    const r = e11(KIEU === "co-dong" ? TEP : TEP_KY); console.log(r.out);
    if (KIEU === "co-dong") {
      xanh(r, n);
      const sau = cua(await cuaC2());
      xet("dòng của ba ngày trước trùng từng cột", sau === truoc && JSON.parse(truoc).length === 3 * n, `${JSON.parse(truoc).length} dòng`);
    } else xet("bản đang ký hỏng ở đúng một mục", r.ma === 1 && r.hong.length === 1 && r.hong[0].ten === "bước mới ghi đủ mỗi nguồn đang thu một dòng, không cảnh báo", `mã ${r.ma}; ${r.hong.map((m) => m.ten).join(" | ")}`);
  } else if (KIEU === "khong-dong") {
    await c.query("DELETE FROM dq_check_results WHERE check_name = $1", [TEN]);
    const r = e11(TEP); console.log(r.out); xanh(r, 0);
  } else if (KIEU === "mat-nk2") {
    // Bộ kiểm ngày bằng giờ giả. Hai ca đầu trỏ DB không có thật: không được tới bước nối DB, hay tới đúng bước ấy.
    const chet = { DATABASE_URL: "postgres://x:x@127.0.0.1:1/oneinvest_suite_khong_co" };
    const muon = e11(TEP, { gia: true, env: { ...chet, GIO_GIA: `${HOM_NAY}T23:10:00+07:00` } });
    xet("23:10 thì không bắt đầu", muon.ma === 2 && muon.out.includes(QUA_NGAY) && !muon.out.includes("HỎNG") && !muon.out.includes("đo ngày"), `mã ${muon.ma}`);
    const som = e11(TEP, { gia: true, env: { ...chet, GIO_GIA: `${HOM_NAY}T22:50:00+07:00` } });
    xet("22:50 thì bắt đầu", som.ma === 1 && som.out.includes(`đo ngày ${HOM_NAY}`) && !som.out.includes(QUA_NGAY) && /ECONNREFUSED/.test(som.err), `mã ${som.ma}`);
    const anh = async () => JSON.stringify((await c.query("SELECT * FROM dq_check_results ORDER BY id")).rows);
    const nhay = (sau) => e11(TEP, { gia: true, env: { GIO_GIA: `${HOM_NAY}T22:50:00+07:00`, GIO_NHAY: `${lui(-1)}T00:01:00+07:00`, GIO_NHAY_SAU: sau } });
    const truoc = await anh(), n1 = nhay("đo ngày");
    xet("đổi ngày trước khi xoá: dừng, không đổi dòng nào", n1.ma === 2 && n1.cuoi.startsWith(QUA_NGAY) && !n1.out.includes("HỎNG") && truoc === await anh(), `mã ${n1.ma}`);
    const n2 = nhay("có dòng của cả hai bước");
    xet("đổi ngày giữa lượt: dừng", n2.ma === 2 && n2.cuoi.startsWith(QUA_NGAY) && !n2.out.includes("HỎNG") && n2.muc.length === 2, `mã ${n2.ma}, ${n2.muc.length} mục trước khi dừng`);

    const NK2 = "await nguonKhoAnToan(ghi);";
    const r = e11(TEP, { cwd: cayKho(NK2, "") }); console.log(r.out);
    xet("chuỗi mất NK2 thì E11 hỏng ngay ở «bản hiện tại», nêu kho-luot-thu", r.ma === 1 && r.hong.length === 1 && r.muc.at(-1).ten === "ghi lại, bản hiện tại" && /lệch điểm nghỉ ở kho-luot-thu$/.test(r.hong[0].dong) && r.cuoi === "CHƯA ĐẠT: 1 mục", `mã ${r.ma}`);
    for (const [ten, moi, n] of [["hai chỗ", `${NK2} ${NK2}`, 2], ["không chỗ nào", "await nguonKhoAnToan( ghi );", 0]]) {
      const x = e11(TEP, { cwd: cayKho(NK2, moi) });
      xet(`lời gọi NK2 có ${ten} để bỏ thì E11 đỏ`, x.ma === 1 && x.err.includes(`thay ${n} chỗ`) && !x.out.includes("ĐẠT: mọi mục"), `mã ${x.ma}`);
    }
  } else throw new Error(`kiểu lạ: ${KIEU}`);
} catch (e) { hong++; console.log(`HỎNG  [bộ kiểm] ${e.message}`); } finally { await c.end(); rmSync(TAM, { recursive: true, force: true }); }
process.exitCode = hong ? 1 : 0;
