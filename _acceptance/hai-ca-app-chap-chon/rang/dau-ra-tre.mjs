// Hai ca của app/tests/api-surface-tep-an.test.tsx, không DB:
//   1. «HT90-AC-1 đầu ra tới sau khi tiến trình con thoát», test hiện tại (đợi close) → xanh
//   2. cùng ca, bản đợi exit (hành vi trước HT90), sinh bằng thay đúng một chỗ → đỏ vì đọc ra chuỗi rỗng thay cho «4321»
//   3. «TA-AC-3» trên bản chép kho, mã sản phẩm lành → xanh (đối chứng của 4)
//   4. «TA-AC-3» trên bản chép kho, mã sản phẩm hỏng (bộ quét đọc tệp ẩn và không chịu ENOENT) → đỏ đúng câu «bản mới đỏ dưới
//      tải». ENOENT là cuộc đua nên cho tối đa 5 lần chạy, cùng lối «gặp trong trần» của chính ca đã ký.
// Bản chép nằm dưới os.tmpdir(): app/src chép thật (không nối tắt) để tiến trình sinh-xoá không ghi vào cây kho.
import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEN = "tests/api-surface-tep-an.test.tsx", TRE = "HT90-AC-1", TAI = "TA-AC-3";
const doi = (src, tu, sang, ten) => {
  if (src.split(tu).length !== 2) { console.error(`dau-ra-tre: không tìm thấy đúng một chỗ để làm hỏng (${ten})`); process.exit(2); }
  return src.replace(tu, () => sang);
};
const chay = (goc, ca) => {
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-reporter=spec", `--test-name-pattern=^${ca} `, TEN], { cwd: join(goc, "app"), encoding: "utf8" });
  const ra = r.stdout + r.stderr;
  return { ra, ma: r.status, xanh: new RegExp(`^✔ ${ca} `, "m").test(ra), do: new RegExp(`^✖ ${ca} `, "m").test(ra) };
};
let loi = 0;
const soat = (ten, k, dat, them = "") => {
  console.log(`${dat ? "ĐẠT" : "TRƯỢT"} ${ten}: mã ${k.ma}, xanh ${k.xanh}, đỏ ${k.do}${them}`);
  if (!dat) { loi++; console.log(k.ra.split("\n").slice(-40).join("\n")); }
};
const tam = realpathSync(mkdtempSync(join(tmpdir(), "ht90-kho-")));
try {
  mkdirSync(join(tam, "app/tests"), { recursive: true });
  mkdirSync(join(tam, "scripts"));
  cpSync(join(ROOT, "app/src"), join(tam, "app/src"), { recursive: true, filter: (s) => !basename(s).startsWith(".") });
  for (const f of ["app/package.json", "app/tsconfig.json", `app/${TEN}`, "scripts/check-api-surface.mjs", "scripts/check-deals-api.mjs"]) copyFileSync(join(ROOT, f), join(tam, f));
  symlinkSync(realpathSync(join(ROOT, "app/node_modules")), join(tam, "app/node_modules"));
  const test = readFileSync(join(ROOT, "app", TEN), "utf8"), sp = readFileSync(join(ROOT, "scripts/check-api-surface.mjs"), "utf8");

  const a = chay(tam, TRE);
  soat("1 đầu ra tới muộn, test hiện tại đợi close", a, a.ma === 0 && a.xanh && !a.do);
  writeFileSync(join(tam, "app", TEN), doi(test, 'suKien: "close" | "exit" = "close"', 'suKien: "close" | "exit" = "exit"', "sự kiện đợi"));
  const b = chay(tam, TRE), rong = /actual: ''/.test(b.ra) && /expected: '4321'/.test(b.ra);
  soat("2 đầu ra tới muộn, bản trước HT90 đợi exit", b, b.ma !== 0 && b.do && rong, `, đọc ra rỗng ${rong}`);
  writeFileSync(join(tam, "app", TEN), test);

  const c = chay(tam, TAI);
  soat("3 mã sản phẩm lành, TA-AC-3", c, c.ma === 0 && c.xanh && !c.do);
  let hong = doi(sp, 'const matGiuaChung = (e) => e?.code === "ENOENT";', "const matGiuaChung = () => false;", "chịu ENOENT");
  hong = doi(hong, `    else if (name.startsWith(".")) continue;\n`, `    else if (name.startsWith(".qv-mut-")) out.push(p);\n    else if (name.startsWith(".")) continue;\n`, "bỏ tệp ẩn");
  writeFileSync(join(tam, "scripts/check-api-surface.mjs"), hong);
  let d, lan = 0;
  do { d = chay(tam, TAI); lan++; } while (!d.do && lan < 5);
  const dung = /TA-AC-3: bản mới đỏ dưới tải sinh-xoá/.test(d.ra);
  soat("4 mã sản phẩm hỏng, TA-AC-3", d, d.ma !== 0 && d.do && dung, `, đúng câu đỏ ${dung}, chạy ${lan} lần`);
} finally {
  rmSync(tam, { recursive: true, force: true });
}
console.log(loi ? `dau-ra-tre: TRƯỢT ${loi}/4` : "dau-ra-tre: ĐẠT 4/4");
process.exit(loi ? 1 : 0);
