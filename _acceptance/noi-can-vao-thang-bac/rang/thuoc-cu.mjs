#!/usr/bin/env node
// thuoc-cu.mjs — DO5 E8: mười sáu lệnh kiểm cũ của các hồ sơ đã ký (design doc §5.3) trên một DB của lượt đã áp 194, và danh sách mọi tệp gọi hai hàm.
// Câu lệnh đọc từ _acceptance/config.yaml khi có khoá ở đó, không chép lại. Lệnh nào tự gọi db-thu --chay thì thấy DATABASE_URL đã trỏ DB của lượt
// nên chạy thẳng trên DB ấy. Bộ chạy trong giao dịch ROLLBACK đứng trước, ba lệnh ghi thật đứng cuối.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { kiemThan } from "../../../pipeline/tests/gia-gan-can.mjs";
import { sql194 } from "../../../pipeline/tests/noi-can-fixture.mjs";
import { GOC, git, khoang, phepDo, tepTai } from "./chung.mjs";

const CAU_HINH = tepTai(null, "_acceptance/config.yaml");
function khoa(ten) {
  const m = CAU_HINH.match(new RegExp(`^ {4}${ten}: "((?:[^"\\\\]|\\\\.)*)"`, "m"));
  if (!m) throw new Error(`config.yaml không có khoá ${ten}`);
  return JSON.parse(`"${m[1]}"`);
}
const DB = process.env.DATABASE_URL ?? "";
const CAN = "căn";   // bộ có kiểm bậc căn: phải in dấu 194 của thân đang đo
// [tên, lệnh, số ca bỏ qua trên main, có kiểm bậc căn]
const LENH = [
  ["tb_db", khoa("tb_db"), 0, CAN],
  ["tb_app_db", khoa("tb_app_db"), 0],
  ["do1_dd", khoa("do1_dd"), 0],
  ["do-hang-ngay.test.mjs", "cd pipeline && node --test --test-concurrency=1 scripts/do-hang-ngay.test.mjs", 0, CAN],
  ["bac_level", khoa("bac_level"), 0],
  ["bac_db", khoa("bac_db"), 0],
  ["dv7_db", khoa("dv7_db"), 0],
  ["dv7_lui", khoa("dv7_lui"), 0],
  ["dv7_app", khoa("dv7_app"), 0],
  ["tg_db", khoa("tg_db"), 0],
  ["ghi-tam E8", "cd agent && node --import tsx --test --test-name-pattern='^E8 AC-8' tests/ghi-tam.test.ts", 0, CAN],
  ["bac-b1 db.sh", "for m in 1 2 3 4 5 8; do bash _acceptance/bac-b1-chi-khu-cap-phuong/probes/db.sh DA14B-AC-$m || exit $?; done", 0],
  ["gt6 b5", "node _acceptance/doi-gia-cung-can/probes/gt6-db.mjs kiem-lich-su --pha b5", 0, CAN],
  ["s03_len_cong_db", "cd pipeline && node --test scripts/s03-len-cong.itest.mjs", 0],
  ["bac_roundtrip", khoa("bac_roundtrip"), 0],
  ["tg_roundtrip", khoa("tg_roundtrip"), 0],
];
const chay = (lenh, them = {}) => new Promise((xong) => {
  const p = spawn("bash", ["-c", lenh], { cwd: GOC, env: { ...process.env, BAC_DB_URL: DB, TG_DB_URL: DB, ...them } });
  let ra = "";
  p.stdout.on("data", (d) => { ra += d; }); p.stderr.on("data", (d) => { ra += d; });
  p.on("close", (ma) => xong({ ma, ra }));
});
const dem = (ra, ten) => [...ra.matchAll(new RegExp(`^(?:ℹ|#) ${ten} (\\d+)`, "gm"))].reduce((s, m) => s + Number(m[1]), 0);

// Mọi tệp mã có tên một trong ba hàm, viết trước (design doc §5). Tài liệu, trang nghiệm thu và vật của lượt chấm cũ không tính.
const BEN_GOI = `
_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/kiem-sau.sql
_acceptance/bac-b1-chi-khu-cap-phuong/probes/may-thu.mjs
_acceptance/doi-gia-cung-can/probes/gt6-db.mjs
_acceptance/du-an-cua-tin-len-dinh-vi/ap-may-thu/105-lui.sql
_acceptance/du-an-cua-tin-len-dinh-vi/ap-may-thu/kiem-sau.sql
_acceptance/ghi-tam-do-sau-co-han/probes/129-tay.sql
_acceptance/ghi-tam-do-sau-co-han/probes/ban-chep.sh
_acceptance/ghi-tam-do-sau-co-han/probes/dot-bien.mjs
_acceptance/ghi-tam-do-sau-co-han/probes/lui-129.sql
_acceptance/ghi-tam-do-sau-co-han/probes/sinh-129.mjs
_acceptance/gia-tot-khong-lap-can/probes/viec.mjs
agent/tests/ghi-tam.test.ts
agent/tests/helpers/db.ts
app/scripts/bac-dem-sql.ts
app/scripts/bac-roundtrip.ts
app/tests/data-level-sql.itest.tsx
app/tests/do-hang-ngay-quality.test.tsx
app/tests/offer-project-app.itest.tsx
app/tests/thang-bac-db.itest.tsx
db/migrations/087_thang_bac_moi.sql
db/migrations/105_offer_project.sql
db/migrations/129_ghi_tam_lo.sql
db/migrations/146_bac_b1_chi_khu_cap_phuong.sql
db/migrations/194_noi_can_vao_thang_bac.sql
db/migrations/lui/lui-194.sql
pipeline/bac-du-lieu.mjs
pipeline/do-hang-ngay.mjs
pipeline/scripts/bac-du-lieu.itest.mjs
pipeline/scripts/do-hang-ngay-doi-thang.itest.mjs
pipeline/scripts/do-hang-ngay.test.mjs
pipeline/scripts/offer-project-that.mjs
pipeline/scripts/s03-len-cong.itest.mjs
pipeline/scripts/thang-bac.itest.mjs
pipeline/scripts/trang-thai-roundtrip.mjs
pipeline/sql/600_data_flow.sql
pipeline/sql/610_data_level.sql
pipeline/tests/bac-b1-khu-cap-phuong.itest.mjs
pipeline/tests/gia-gan-can.mjs
pipeline/tests/noi-can-fixture.mjs
pipeline/tests/noi-can-thang-bac.itest.mjs
pipeline/tests/offer-project-lui.itest.mjs
pipeline/tests/offer-project.itest.mjs
scripts/bao-cao-ngay.mjs
scripts/lib/bao-cao-ngay.mjs`.trim().split("\n");
function soatBenGoi(danhSach) {
  const co = git("grep", "-lE", "unit_data_level|data_level_units|offer_unit_key", "--", ":(exclude)_acceptance/noi-can-vao-thang-bac/**", ":(exclude)docs/**").trim().split("\n")
    .filter((f) => /\.(mjs|cjs|js|ts|tsx|sql|sh|py)$/.test(f));
  return { la: co.filter((f) => !danhSach.includes(f)), vang: danhSach.filter((f) => !co.includes(f)), n: co.length };
}

await phepDo("thuoc-cu", async ({ c, can }) => {
  const r = soatBenGoi(BEN_GOI);
  can(!r.la.length && !r.vang.length, `${r.n} tệp gọi ba hàm, viết trước ${BEN_GOI.length}${r.la.length ? ` · tệp ngoài danh sách: ${r.la.join(", ")}` : ""}${r.vang.length ? ` · không còn gọi: ${r.vang.join(", ")}` : ""}`);
  const bo = "pipeline/sql/610_data_level.sql", x = soatBenGoi(BEN_GOI.filter((f) => f !== bo));
  can(x.la.length === 1 && x.la[0] === bo, `chiều đỏ: bỏ một dòng khỏi danh sách → tệp ngoài danh sách: ${x.la.join(", ")}`);

  // Điều phải đạt của bốn bộ giả việc gắn căn không đổi.
  const [tu, toi] = khoang();
  const KHANG = /assert[.(]|phaLoi:|loi\.push\(|process\.exit\(/;
  const cau = (ref, f) => tepTai(ref, f).split("\n").map((l) => l.trim()).filter((l) => KHANG.test(l) && !l.startsWith("//"));
  for (const f of ["pipeline/scripts/thang-bac.itest.mjs", "pipeline/scripts/do-hang-ngay.test.mjs", "agent/tests/ghi-tam.test.ts", "_acceptance/doi-gia-cung-can/probes/gt6-db.mjs"]) {
    const a = cau(tu, f), b = cau(toi, f);
    can(a.length > 0 && JSON.stringify(a) === JSON.stringify(b), `${f}: ${b.length} câu kiểm, như ${tu.slice(0, 9)}${JSON.stringify(a) === JSON.stringify(b) ? "" : ` · khác: ${b.find((l, i) => l !== a[i]) ?? "bớt câu"}`}`);
  }

  await c.query(sql194());
  console.log(`DB của lượt: thân hàm ${await kiemThan(c)}`);
  const kho = join(GOC, ".acceptance-runs/noi-can-vao-thang-bac/thuoc-cu"); mkdirSync(kho, { recursive: true });
  let dat = 0;
  const dau0 = Number(process.argv[2] ?? 1);
  for (const [i, [ten, lenh, boQuaCu, loai]] of LENH.entries()) {
    if (i + 1 < dau0) { console.log(`${i + 1}. ${ten}: không chạy ở lượt này (chạy tiếp từ lệnh ${dau0})`); continue; }
    const t0 = Date.now(), { ma, ra } = await chay(lenh);
    writeFileSync(join(kho, `${String(i + 1).padStart(2, "0")}-${ten.replace(/[^\w.-]/g, "_")}.txt`), ra);
    const qua = dem(ra, "pass"), hong = dem(ra, "fail"), bo = dem(ra, "skipped");
    // Phần «b5» là chiều đỏ của hồ sơ GT6: đúng khi thoát 1 và thông điệp ghim đúng căn vừa dựng.
    const b5 = ten === "gt6 b5" ? ra.match(/phá «b5» ở (\S+)/)?.[1] : null;
    const xanh = ten === "gt6 b5" ? ma === 1 && b5 && ra.split("\n").some((l) => l.startsWith("ĐỎ: căn B5 nhờ lịch sử mà không có hai mốc giá khác nhau") && l.includes(b5))
      : ma === 0 && hong === 0 && (/_roundtrip$/.test(ten) || qua > 0);
    const dau = loai !== CAN || ra.includes("thân hàm đang đo: 194 (DO5)");
    const ok = can(xanh && bo <= boQuaCu && dau, `${i + 1}. ${ten}: mã ${ma} · ${qua} ca đạt · ${hong} hỏng · ${bo} bỏ qua (main ${boQuaCu})${loai === CAN ? ` · ${dau ? "in dấu 194" : "KHÔNG in dấu 194"}` : ""} · ${Math.round((Date.now() - t0) / 1000)} giây`);
    if (ok) dat++; else console.log(ra.split("\n").filter((l) => /✖|not ok|Error|ĐỎ|LỆCH/.test(l)).slice(0, 12).join("\n") || ra.slice(-1500));
  }
  can(dat === LENH.length && LENH.length === 16, `${dat}/${LENH.length} lệnh`);
  const d = await chay("cd pipeline && node --test --test-concurrency=1 scripts/thang-bac.itest.mjs", { DO5_BO_194: "1" });
  can(d.ma !== 0 && d.ra.includes("đang đo thân cũ"), `chiều đỏ: bộ thang bậc không nạp lại 194 → mã ${d.ma}, ${d.ra.match(/đang đo thân cũ[^\n]{0,80}/)?.[0] ?? "không có thông điệp"}`);
});
