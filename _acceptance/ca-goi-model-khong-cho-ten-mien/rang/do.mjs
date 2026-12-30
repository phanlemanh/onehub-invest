#!/usr/bin/env node
// do.mjs — ba phép đo của HT117, không DB, không gọi nhà cung cấp. Bản phá luôn dựng ở thư mục tạm, cây đang đứng không bị sửa.
//   node _acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs E1|E2|E3      thoát 0 đạt · 1 không đạt · 2 không đo được
import { spawnSync, execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RANG = dirname(fileURLToPath(import.meta.url));
const GOC = resolve(RANG, "../../..");
const TEP = "tests/goi-model.test.ts", NGUON = "src/runtime/goi-model.ts";
const TEN_CA = "chưa nối được: nhận cổng đóng và tên miền không có; đứt sau khi gửi hay quá giờ thì không";
const DONG_URL = 'http://${"x".repeat(64)}.invalid/';
const DONG_NHAN = "assert.equal(laChuaNoi(khongTen), true);";
let hong = 0;
const xet = (dat, cau) => { console.log(`${dat ? "ok" : "LỆCH"} · ${cau}`); if (!dat) hong++; };
const khongDo = (cau) => { console.log(`KHÔNG ĐO ĐƯỢC · ${cau}`); process.exit(2); };
if (!existsSync(join(GOC, "agent/node_modules/tsx"))) khongDo("agent/node_modules chưa cài");

/** Bản chép agent/ đủ chạy tệp ca; `sua` = { tệp: [chữ cũ, chữ mới] }, không thấy đúng một chỗ để sửa thì không đo được. */
const tam = [];
process.on("exit", () => { for (const t of tam) rmSync(t, { recursive: true, force: true }); });
function banChep(sua = {}) {
  const t = mkdtempSync(join(tmpdir(), "ht117-")); tam.push(t);
  for (const x of ["agent/src", "agent/config", "agent/package.json", "agent/tsconfig.json", `agent/${TEP}`, "pipeline/lib", "pipeline/package.json"]) cpSync(join(GOC, x), join(t, x), { recursive: true });
  for (const x of ["agent/node_modules", "pipeline/node_modules"]) if (existsSync(join(GOC, x))) symlinkSync(realpathSync(join(GOC, x)), join(t, x));
  for (const [tep, [cu, moi]] of Object.entries(sua)) {
    const p = join(t, "agent", tep), s = readFileSync(p, "utf8");
    if (s.split(cu).length !== 2) khongDo(`${tep}: không thấy đúng một chỗ «${cu}» để phá`);
    writeFileSync(p, s.replace(cu, () => moi));
  }
  return join(t, "agent");
}
function chay(cwd, im) {
  const { DATABASE_URL, NODE_OPTIONS, ...env } = process.env;
  const r = spawnSync("node", ["--import", "tsx", ...(im ? ["--import", join(RANG, "may-chu-ten-im.mjs")] : []), "--test", "--test-reporter=tap", TEP], { cwd, env, encoding: "utf8", timeout: 60_000 });
  const ra = r.stdout + r.stderr, i = ra.indexOf(` - ${TEN_CA}`);
  if (i < 0) khongDo(`không thấy ca trong đầu ra:\n${ra.slice(-1500)}`);
  const so = (k) => Number(new RegExp(`^# ${k} (\\d+)`, "m").exec(ra)?.[1]);
  const doan = ra.slice(i), dong = /goi-model\.test\.ts:(\d+):\d+\)/.exec(doan)?.[1];
  return {
    dat: ra.slice(ra.lastIndexOf("\n", i) + 1, i).startsWith("ok "), ms: Number(/duration_ms: ([\d.]+)/.exec(doan)?.[1]),
    pass: so("pass"), fail: so("fail"), skip: so("skipped"), ra,
    chu: dong ? readFileSync(join(cwd, TEP), "utf8").split("\n")[dong - 1].trim() : "",
  };
}

if (process.argv[2] === "E1") {
  const moi = chay(banChep(), true);
  xet(moi.dat && moi.pass >= 9 && !moi.fail && !moi.skip, `máy chủ tên miền im: ca mới đạt, cả tệp ${moi.pass} đạt, ${moi.fail} đỏ, ${moi.skip} bỏ qua, ${Math.round(moi.ms)} ms`);
  xet(moi.ms < 3000, "ca mới không chờ hạn 5 giây");
  const cu = chay(banChep({ [TEP]: [DONG_URL, "http://khong-co.invalid/"] }), true);
  xet(!cu.dat && cu.fail === 1 && cu.ms >= 4900 && /TimeoutError/.test(cu.ra) && cu.ra.includes("giữ khong-co.invalid"), `đối chứng: tên cũ khong-co.invalid thì đỏ vì TimeoutError sau ${Math.round(cu.ms)} ms`);
  // Hết phần giả: hỏi getaddrinfo thật của máy này bằng tên ngẫu nhiên, mỗi loại một tiến trình riêng.
  const hoi = (byte, n) => {
    const tu = new Date(Date.now() - 1000), d = (x) => String(x).padStart(2, "0");
    const r = spawnSync("node", ["-e", `const dns=require("dns"),c=require("crypto");(async()=>{const ra=[];for(let i=0;i<${n};i++){const t=performance.now();ra.push(await new Promise((x)=>dns.lookup(c.randomBytes(${byte}).toString("hex")+".invalid",(e)=>x([e?.syscall+":"+e?.code,Math.round(performance.now()-t)]))));}console.log(JSON.stringify(ra))})()`], { encoding: "utf8", timeout: 60_000 });
    if (r.status !== 0) khongDo(`tiến trình tra tên thoát ${r.status}: ${r.stderr.slice(-300)}`);
    return { pid: r.pid, ra: JSON.parse(r.stdout), tu: `${tu.getFullYear()}-${d(tu.getMonth() + 1)}-${d(tu.getDate())} ${d(tu.getHours())}:${d(tu.getMinutes())}:${d(tu.getSeconds())}` };
  };
  const dai = hoi(32, 20), ma = [...new Set(dai.ra.map((x) => x[0]))], lau = Math.max(...dai.ra.map((x) => x[1]));
  xet(ma.every((x) => x.startsWith("getaddrinfo:")) && lau < 3000, `getaddrinfo thật, 20 tên nhãn 64 ký tự: ${ma.join(", ")}, lâu nhất ${lau} ms`);
  if (process.platform === "darwin") {
    // Dịch vụ tra tên của macOS ghi mỗi câu nó nhận kèm số tiến trình hỏi. Đối chứng là tên thường: phải thấy câu hỏi thì số 0 của nhãn 64 mới có nghĩa.
    const thuong = hoi(6, 3);
    let dem = [0, 0];
    for (let k = 0; k < 10 && !dem[0]; k++) {
      await new Promise((r) => setTimeout(r, 1500));
      const l = spawnSync("/usr/bin/log", ["show", "--start", dai.tu, "--info", "--debug", "--style", "compact", "--predicate", 'process == "mDNSResponder" AND eventMessage CONTAINS "DNSServiceQueryRecord START"'], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout ?? "";
      dem = [thuong, dai].map((x) => l.split("\n").filter((y) => y.includes(`client pid: ${x.pid} `)).length);
    }
    if (!dem[0]) khongDo("nhật ký mDNSResponder không cho thấy câu hỏi của tên thường, nên không kết luận được cho tên 64 ký tự");
    xet(dem[1] === 0, `nhật ký dịch vụ tra tên của macOS: 3 tên thường ra ${dem[0]} câu hỏi, 20 tên nhãn 64 ký tự ra ${dem[1]}`);
  } else console.log("ghi chú · không phải macOS: không có nhật ký mDNSResponder để đếm câu hỏi");
} else if (process.argv[2] === "E2") {
  const lanh = chay(banChep(), false);
  xet(lanh.dat && lanh.pass >= 9 && !lanh.fail && !lanh.skip, `bản lành: ${lanh.pass} đạt, ${lanh.fail} đỏ, ${lanh.skip} bỏ qua`);
  const ten = chay(banChep({ [NGUON]: ["/^(connect|getaddrinfo)$/", "/^(connect)$/"] }), false);
  xet(!ten.dat && ten.fail === 1 && ten.chu === DONG_NHAN, `gỡ nhánh nhận lỗi tên miền: đỏ đúng dòng «${ten.chu}»`);
  const cong = chay(banChep({ [NGUON]: ["/^(connect|getaddrinfo)$/", "/^(getaddrinfo)$/"] }), false);
  xet(!cong.dat && cong.fail === 1 && cong.chu.includes("127.0.0.1:${cong}"), `gỡ nhánh nhận cổng đóng: vẫn đỏ đúng dòng «${cong.chu}»`);
} else if (process.argv[2] === "E3") {
  const { goc, chot } = JSON.parse(readFileSync(join(RANG, "moc.json"), "utf8"));
  const git = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8" });
  for (const c of [goc, chot]) if (spawnSync("git", ["-C", GOC, "cat-file", "-e", `${c}^{commit}`]).status) khongDo(`thiếu commit ${c}`);
  const phu = /^(_acceptance\/ca-goi-model-khong-cho-ten-mien\/|docs\/superpowers\/|docs\/plan\/lo-trinh\.json$|PRODUCT-MAP\.md$|LO-TRINH\.html$)/;
  const ngoai = (ds) => ds.filter((x) => x && !phu.test(x));
  const doi = ngoai(git("diff", "--name-only", goc, chot).split("\n"));
  xet(doi.length === 1 && doi[0] === `agent/${TEP}`, `từ gốc tới chốt, tệp đổi ngoài hồ sơ và kế hoạch: ${doi.join(", ")}`);
  const vaTep = git("diff", "-U0", goc, chot, "--", `agent/${TEP}`).split("\n");
  const bot = vaTep.filter((x) => /^-(?!--)/.test(x)), them = vaTep.filter((x) => /^\+(?!\+\+)/.test(x));
  xet(bot.length === 1 && bot[0].includes("http://khong-co.invalid/"), `chỉ một dòng cũ bị thay: ${bot.join(" ")}`);
  const ca = git("show", `${chot}:agent/${TEP}`).split(TEN_CA)[1]?.split("\n});")[0] ?? "";
  const cau = ca.match(/assert\.equal\(laChuaNoi\(/g)?.length;
  xet(ca.includes("ms = 5000") && !them.some((x) => /AbortSignal|\bms\b|skip|todo/.test(x)), "hạn 5 giây giữ nguyên, không dòng mới nào chạm hạn hay bỏ qua ca");
  xet(cau === 7, `đủ bảy câu hỏi laChuaNoi: ${cau}`);
  // Sau chốt: khi đang đứng ở nhánh của hàng (chốt nằm trên dòng cha thứ nhất), không commit riêng nào của nhánh được chạm agent/. Phần đến từ
  // main đi qua commit gộp nên không tính; ở nhánh khác hay sau khi gộp thì vế này không áp.
  const sauChot = (kho, dau) => {
    const g = (...a) => execFileSync("git", ["-C", kho, ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).trim();
    if (!g("rev-list", "--first-parent", `${goc}..${dau}`).split("\n").includes(chot)) return null;
    return g("log", "--first-parent", "--no-merges", "--name-only", "--format=", `${chot}..${dau}`, "--", "agent").split("\n").filter(Boolean);
  };
  const them2 = sauChot(GOC, "HEAD");
  if (them2 === null) console.log("ghi chú · không đứng ở nhánh của hàng: chỉ so gốc với chốt");
  else xet(!them2.length, `sau chốt, commit riêng của nhánh chạm agent/: ${them2.join(", ") || "không"}`);
  const t = mkdtempSync(join(tmpdir(), "ht117-kho-")); tam.push(t);
  execFileSync("git", ["clone", "-q", "--shared", "--no-checkout", GOC, t]);
  const k = (vao, ...a) => execFileSync("git", ["-C", t, "-c", "user.name=thu", "-c", "user.email=thu@example.invalid", ...a], { encoding: "utf8", input: vao }).trim();
  k("", "read-tree", chot);
  k("", "update-index", "--cacheinfo", `100644,${k("// lén\n", "hash-object", "-w", "--stdin")},agent/${NGUON}`);
  const len = k("", "commit-tree", k("", "write-tree"), "-p", chot, "-m", "len");
  xet(sauChot(t, len)?.join() === `agent/${NGUON}`, `đối chứng trên kho tạm: một commit sau chốt sửa goi-model.ts thì bị gọi tên: ${sauChot(t, len)}`);
} else khongDo("dùng: do.mjs E1|E2|E3");
console.log(hong ? `KHÔNG ĐẠT · ${hong} lệch` : `ĐẠT AC-${process.argv[2].slice(1)}`);
process.exit(hong ? 1 : 0);
