// con-song.mjs — HT106 E11 (AC-7): chạy lại mọi lệnh của 28 phép còn dùng trong bốn hồ sơ, lấy từ chính evals.yaml. Năm lệnh do E1–E4, E12
// của hồ sơ này chạy thì chỉ in tên. Hai lệnh một lúc (trần cụm dùng một lần của db-thu.sh là hai); lệnh đỏ không dừng các lệnh sau.
// Cụm dùng một lần dựng hỏng trước khi ca nào chạy thì chạy lại lệnh ấy đúng một lần, in ra. Chạm DB, chỉ chạy trên M5. Thoát 0 đạt · 1 có lệnh đỏ · 3 danh sách phép khác 28 hay lệnh khác 14 (phép đo rỗng hoặc lệch).
import { spawn } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync } from "node:fs";
import path from "node:path";
import { docPhep, GOC, lenhThat, nghi, TOI } from "./ho-so.mjs";

const E = "config:executors.";
const NOI_KHAC = { [`${E}script.dapi_smp_route`]: "E1", [`${E}script.pb18_pha`]: "E2", [`${E}script.dapi_an_pha`]: "E3", [`${E}script.dapi_an_db`]: "E4", [`${E}test.app_ui`]: "E12" };
const PHEP = 28, LENH = 14, SONG_SONG = 2;

/** Gom phép còn dùng theo lệnh: Map lệnh → tên phép. */
export function gomLenh(ds) {
  const m = new Map();
  for (const e of ds.filter((x) => !nghi(x))) m.set(e.cmd, [...(m.get(e.cmd) ?? []), e.ten]);
  return m;
}
const chuaDo = (ra) => /^db-thu: dựng (DB trống từ migration|container \S+) lỗi/m.test(ra) && !/^\s*[✔✖] /m.test(ra);
/** Chạy các lệnh [{ cmd, lenh, phep }], trả lỗi. Nhật ký trọn ở .acceptance-runs. */
async function chayHet(viec, thuMuc) {
  mkdirSync(thuMuc, { recursive: true });
  const loi = [], cho = viec.map((v, i) => ({ ...v, tep: path.join(thuMuc, `${i}.log`) }));
  const tho = async () => {
    for (let v = cho.shift(); v; v = cho.shift()) {
      const t0 = Date.now();
      const chay = () => { const fd = openSync(v.tep, "w"); return new Promise((x) => spawn("bash", ["-c", v.lenh], { cwd: GOC, stdio: ["ignore", fd, fd] }).on("close", (m, th) => { closeSync(fd); x(m ?? th); })); };
      let ma = await chay();
      if (ma !== 0 && chuaDo(readFileSync(v.tep, "utf8"))) { console.log(`cụm dùng một lần dựng hỏng, chưa ca nào chạy; chạy lại một lần · ${v.cmd}`); ma = await chay(); }
      console.log(`${ma === 0 ? "đạt" : "ĐỎ"} · mã ${ma} · ${Math.round((Date.now() - t0) / 1000)} s · ${v.cmd} · ${v.phep.join(", ")}`);
      if (ma !== 0) {
        loi.push(`${v.phep.join(", ")}: ${v.cmd} thoát ${ma}`);
        console.log(readFileSync(v.tep, "utf8").split("\n").filter((l) => /^\s*✖ |^ℹ (pass|fail)|Error|ĐỎ|đỏ|db-thu:/.test(l)).slice(0, 25).join("\n"));
      }
    }
  };
  await Promise.all(Array.from({ length: SONG_SONG }, tho));
  return loi;
}

const ds = docPhep(), m = gomLenh(ds), so = ds.filter((e) => !nghi(e)).length;
console.log(`con-song: ${so} phép còn dùng, ${m.size} lệnh khác nhau`);
if (so !== PHEP || m.size !== LENH) { console.log(`con-song: cần ${PHEP} phép, ${LENH} lệnh`); process.exit(3); }
const thieu = Object.keys(NOI_KHAC).filter((c) => !m.has(c));
if (thieu.length) { console.log(`con-song: bốn hồ sơ không còn dùng ${thieu.join(", ")}`); process.exit(3); }
for (const [c, e] of Object.entries(NOI_KHAC)) console.log(`chạy ở ${e} · ${c} · ${m.get(c).join(", ")}`);
const viec = [...m].filter(([c]) => !NOI_KHAC[c]).map(([cmd, phep]) => ({ cmd, phep, lenh: lenhThat(cmd) }));
if (process.argv.includes("--ke")) { for (const v of viec) console.log(`sẽ chạy · ${v.cmd} · ${v.phep.join(", ")}\n    ${v.lenh}`); process.exit(0); }
const noi = path.join(GOC, ".acceptance-runs", TOI, `con-song-${process.pid}`);
// Chiều đỏ trước: danh sách có một lệnh thoát 1 đứng đầu thì phải ra đúng một lỗi nêu phép, và lệnh sau vẫn chạy.
const gia = await chayHet([{ cmd: "lệnh giả", phep: ["ho-so-gia/E1"], lenh: "exit 1" }, { cmd: "lệnh giả đạt", phep: ["ho-so-gia/E2"], lenh: "true" }], path.join(noi, "gia"));
if (gia.join() !== "ho-so-gia/E1: lệnh giả thoát 1") { console.log(`con-song: thước không đỏ ở lệnh giả: ${gia.join()}`); process.exit(1); }
console.log("chieu-do: lệnh giả thoát 1 → đỏ, nêu ho-so-gia/E1");
const loi = await chayHet(viec, noi);
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `con-song: ${loi.length} lệnh đỏ` : `con-song: đạt — ${viec.length} lệnh thoát 0`);
process.exit(loi.length ? 1 : 0);
