// HT107 AC-9: lệnh gộp của bộ soát đồng bộ cloud, đo bằng lệnh con giả (không DB, không Docker).
// Chạy: node --test pipeline/scripts/check-cloud-sync-gop.test.mjs
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { DOI_CHUNG } from "../lib/check-cloud-sync-khai.mjs";
import { CA, chayGop, soatDoiChung, VIEC } from "./check-cloud-sync-gop.mjs";

const GOP = path.join(path.dirname(fileURLToPath(import.meta.url)), "check-cloud-sync-gop.mjs");
const tam = mkdtempSync(path.join(tmpdir(), "ccs-gop-"));
after(() => rmSync(tam, { recursive: true, force: true }));

const js = (chu) => [process.execPath, "-e", chu];
const CCS3 = "console.log('PASS mot\\nPASS hai\\nPASS ba')";
/** Chạy lệnh gộp trên một ca giả `x` (mặc định đòi 3 phép); trả { ma, ra, dong }. */
async function mot(lenh, { ca = {}, viec = {}, them = {} } = {}) {
  const ra = [];
  const ma = await chayGop({
    viec: [{ ten: "x", lenh, tran: 20, ...viec }], ca: [{ ten: "x", viec: ["x"], doc: "ccs", toiThieu: 3, hoSo: "gia", ...ca }],
    motLuc: 2, ghi: (d) => ra.push(d), thuMuc: mkdtempSync(path.join(tam, "l-")), dongBo: { tai: () => 0, ram: () => 99 }, nhipMo: 0, ...them,
  });
  return { ma, ra: ra.join("\n"), dong: ra.find((d) => d.startsWith("ca x:")) };
}

test("ca đủ phép: đạt, thoát 0, dòng cuối đếm đủ", async () => {
  const k = await mot(js(CCS3));
  assert.equal(k.ma, 0, k.ra);
  assert.match(k.dong, /^ca x: dat ma=0 phep=3 /);
  assert.match(k.ra, /^do 0 tren 1$/m);
});
for (const [ten, lenh, them, mong] of [
  ["thoát 0 mà 0 phép đo", js("console.log('xong')"), {}, /0 phép đo/],
  ["ít phép hơn số ghim", js("console.log('PASS mot')"), {}, /1 phép, ghim 3/],
  ["thoát 0 mà có dòng FAIL", js(`${CCS3};console.log('FAIL hỏng')`), {}, /FAIL hỏng/],
  ["thoát khác 0", js(`${CCS3};process.exit(3)`), {}, /thoát 3/],
  ["quá giờ", js(`${CCS3};setTimeout(()=>{},60000)`), { viec: { tran: 1 } }, /quá trần 1 s/],
  ["tệp ca vắng", [process.execPath, path.join(tam, "khong-co.mjs")], {}, /thoát 1/],
  ["lệnh không mở được", [path.join(tam, "khong-co-lenh")], {}, /không mở được lệnh/],
  ["ca trỏ việc không ai chạy", js(CCS3), { ca: { viec: ["y"] } }, /việc y không chạy/],
]) {
  test(`đỏ: ${ten}`, async () => {
    const k = await mot(lenh, them);
    assert.equal(k.ma, 1, k.ra);
    assert.match(k.dong, /^ca x: DO /);
    assert.match(k.dong, mong);
    assert.match(k.ra, /^do 1 tren 1$/m);
  });
}

const TAP = "TAP version 13\\nok 1 - SN-AC-1 doi ten\\nok 2 - SN-AC-1b them\\nnot ok 3 - SN-AC-2 tep\\nok 4 - SN-AC-3 bo # SKIP\\n";
test("ca đọc TAP: chỉ lấy dòng của mình; vắng dòng, bỏ qua, đỏ đều là đỏ", async () => {
  const chay = (mau, ma = 0) => mot(js(`console.log('${TAP}');process.exit(${ma})`), { ca: { doc: mau, toiThieu: 1 } });
  assert.match((await chay(/^SN-AC-1\b(?!b)/)).dong, /^ca x: dat ma=0 phep=1 /);
  assert.match((await chay(/^SN-AC-2\b/)).dong, /DO .*SN-AC-2 tep/);
  assert.match((await chay(/^SN-AC-3\b/)).dong, /DO .*bỏ qua/);
  assert.match((await chay(/^SN-AC-9\b/)).dong, /DO .*0 phép đo/);
  assert.match((await chay(/^SN-AC-1\b/, 1)).dong, /DO .*thoát 1/);
});

test("ca ghép hai nửa: cộng phép, đòi tổng ô; thiếu một nửa là đỏ", async () => {
  const nua = (n) => js(`console.log('PASS a\\nPASS AC-8 ma trận gỡ: ${n}/${n} ô')`);
  const ca = { viec: ["x", "y"], toiThieu: 4, tong: { mau: /AC-8 ma trận gỡ: (\d+)\//, bang: 9 } };
  const hai = (b) => mot(null, { ca, them: { viec: [{ ten: "x", lenh: nua(4), tran: 20 }, ...(b ? [{ ten: "y", lenh: nua(b), tran: 20 }] : [])] } });
  assert.match((await hai(5)).dong, /^ca x: dat ma=0 phep=4 /);
  assert.match((await hai(3)).dong, /DO .*tổng 7, đòi 9/);
  assert.match((await hai(0)).dong, /DO .*việc y không chạy/);
});

test("lỗi thật đã khai: đỏ đúng câu thì đếm riêng, vẫn thoát 1; xanh, sai câu, thiếu mã hàng đều là đỏ", async () => {
  const do3 = js(`${CCS3};console.log('FAIL đêm lùi một ngày');process.exit(1)`);
  const khai = (o) => ({ them: { loiThat: { x: { hang: "HT999", cau: "đêm lùi một ngày", ...o } } } });
  const dung = await mot(do3, khai({}));
  assert.equal(dung.ma, 1);
  assert.match(dung.dong, /^ca x: LOI-THAT HT999 /);
  assert.match(dung.ra, /^do 0 tren 1, loi that da khai 1$/m);
  assert.match((await mot(js(CCS3), khai({}))).dong, /DO .*khai lỗi thật mà ca xanh/);
  assert.match((await mot(do3, khai({ cau: "câu khác" }))).dong, /DO .*đỏ sai câu đã khai/);
  assert.match((await mot(do3, khai({ hang: "" }))).dong, /DO .*thiếu mã hàng sửa/);
  assert.match((await mot(js("console.log('FAIL đêm lùi một ngày');process.exit(1)"), khai({}))).dong, /DO .*0 phép đo/, "lỗi thật phải chạy tới phép đo");
});

test("một ca đỏ không làm mất kết quả ca khác; không quá số việc cho phép cùng lúc", async () => {
  const dem = path.join(tam, "dem");
  writeFileSync(dem, "");
  const viec = [1, 2, 3, 4, 5].map((i) => ({ ten: `v${i}`, tran: 20, lenh: js(`const fs=require('fs');fs.appendFileSync('${dem}','+');
    setTimeout(()=>{fs.appendFileSync('${dem}','-');${i === 2 ? "process.exit(9)" : CCS3}},150)`) }));
  const ra = [];
  const ma = await chayGop({ viec, ca: viec.map((v) => ({ ten: v.ten, viec: [v.ten], doc: "ccs", toiThieu: 3, hoSo: "gia" })), motLuc: 2, ghi: (d) => ra.push(d),
    thuMuc: mkdtempSync(path.join(tam, "l-")), dongBo: { tai: () => 0, ram: () => 99 }, nhipMo: 0 });
  assert.equal(ma, 1);
  assert.equal(ra.filter((d) => / dat /.test(d)).length, 4);
  let song = 0, dinh = 0;
  for (const c of readFileSync(dem, "utf8")) { song += c === "+" ? 1 : -1; dinh = Math.max(dinh, song); }
  assert.equal(dinh, 2);
});

test("tải cao thì chờ rồi mới mở việc", async () => {
  let hoi = 0;
  const k = await mot(js(CCS3), { them: { dongBo: { tai: () => (++hoi < 3 ? 12 : 1), ram: () => 99 }, nhipCho: 5 } });
  assert.equal(k.ma, 0, k.ra);
  assert.ok(hoi >= 3);
});

test("máy thu không giữ khoá s4: thoát 2, không gọi lệnh con nào; vắng tệp vai cũng vậy", () => {
  const dau = path.join(tam, "da-goi");
  const kho = path.join(tam, "kho", "khoa", "s4");
  mkdirSync(kho, { recursive: true });
  const chay = (vai, worktree) => {
    rmSync(dau, { force: true });
    const tep = path.join(tam, "vai.env");
    if (vai) writeFileSync(tep, `VAI=${vai}\n`); else rmSync(tep, { force: true });
    if (worktree) writeFileSync(path.join(kho, "chu.json"), JSON.stringify({ worktree })); else rmSync(path.join(kho, "chu.json"), { force: true });
    const r = spawnSync(process.execPath, [GOP, "--nhom", "tat-ca"], { encoding: "utf8",
      env: { ...process.env, HAI_MAY_ENV: tep, CCS_GOP_DOT: path.join(tam, "kho"), CCS_GOP_LENH_THU: `require('fs').writeFileSync('${dau}','x')` } });
    return { ma: r.status, goi: existsSync(dau), ra: r.stdout + r.stderr };
  };
  for (const [vai, wt] of [["may-thu", null], ["may-thu", "/worktree/khac"], [null, null]]) {
    const k = chay(vai, wt);
    assert.equal(k.ma, 2, `${vai} ${wt}: ${k.ra}`);
    assert.equal(k.goi, false);
    assert.match(k.ra, /khoá s4/);
  }
  assert.equal(chay("may-phat-trien", null).goi, true, "đối chứng: máy phát triển thì có gọi lệnh con");
  assert.equal(chay("may-thu", realpathSync(path.join(path.dirname(GOP), "../.."))).goi, true, "đối chứng: máy thu giữ đúng khoá thì có gọi");
});

test("danh sách thật: 23 ca không trùng, mỗi ca trỏ việc có thật, 12 ca có đối chứng khai trước", () => {
  assert.equal(CA.length, 23);
  assert.equal(new Set(CA.map((c) => c.ten)).size, 23);
  const viec = new Set(VIEC.map((v) => v.ten));
  for (const c of CA) { assert.ok(c.viec.length && c.viec.every((v) => viec.has(v)), c.ten); assert.ok(c.toiThieu > 0 && c.hoSo, c.ten); }
  assert.deepEqual(Object.keys(DOI_CHUNG).sort(), CA.filter((c) => c.doc === "ccs").map((c) => c.ten).sort());
});

test("soatDoiChung: thiếu dòng đối chứng thì gọi tên ca; gỡ một mục khỏi danh sách cũng đỏ", () => {
  const khai = { a: { loai: "co-san", cau: [/^PASS ĐỎ-ĐÚNG a/m] }, b: { loai: "them", cau: [/^PASS ĐỎ-ĐÚNG b1/m, /^PASS ĐỎ-ĐÚNG b2/m] } };
  const ra = { a: "PASS ĐỎ-ĐÚNG a: x", b: "PASS ĐỎ-ĐÚNG b1\nPASS ĐỎ-ĐÚNG b2" };
  assert.deepEqual(soatDoiChung(["a", "b"], ra, khai), []);
  assert.match(soatDoiChung(["a", "b"], { ...ra, b: "PASS ĐỎ-ĐÚNG b1" }, khai).join(), /^b: không in đối chứng/);
  assert.match(soatDoiChung(["a", "b"], ra, { a: khai.a }).join(), /^b: chưa khai đối chứng/);
});

test("lối thử không chạm tệp luot.json của lượt thật", () => {
  const goc = path.join(path.dirname(GOP), "../..");
  const thuMuc = path.join(goc, ".acceptance-runs/soat-dong-bo-cloud-xanh-lai/gop");
  const tep = path.join(thuMuc, "luot.json");
  const cu = existsSync(tep) ? readFileSync(tep, "utf8") : null;
  mkdirSync(thuMuc, { recursive: true });
  const moc = cu ?? '{"cay":"moc-cua-test"}';
  if (cu === null) writeFileSync(tep, moc);
  try {
    const vai = path.join(tam, "vai-luot.env");
    writeFileSync(vai, "VAI=may-phat-trien\n");
    const r = spawnSync(process.execPath, [GOP, "--nhom", "stage"], { encoding: "utf8", env: { ...process.env, HAI_MAY_ENV: vai, CCS_GOP_LENH_THU: "console.log('PASS x')" } });
    assert.match(r.stdout, /^ca stage: /m, "đối chứng: lối thử có chạy tới ca");
    assert.equal(existsSync(tep) ? readFileSync(tep, "utf8") : null, moc);
  } finally {
    if (cu === null) rmSync(tep, { force: true });
    else writeFileSync(tep, cu);
  }
});

test("docker lỗi lúc đọc RAM: chờ rồi đọc lại, không mất kết quả ca nào; lỗi mãi thì ca chưa mở là đỏ, ca đang chạy vẫn có dòng", async () => {
  const chay = async (ram, choToiDa) => {
    const ra = [];
    const viec = ["a", "b"].map((ten) => ({ ten, tran: 20, lenh: js(`setTimeout(()=>${CCS3},200)`) }));
    const ma = await chayGop({ viec, ca: viec.map((v) => ({ ten: v.ten, viec: [v.ten], doc: "ccs", toiThieu: 3, hoSo: "gia" })), motLuc: 2, ghi: (d) => ra.push(d),
      thuMuc: mkdtempSync(path.join(tam, "l-")), dongBo: { tai: () => 0, ram }, nhipMo: 0, nhipCho: 5, choToiDa });
    return { ma, ra: ra.join("\n") };
  };
  let lan = 0;
  const thoang = await chay(() => { if (++lan === 2) throw new Error("docker bận"); return 99; }, 5);
  assert.equal(thoang.ma, 0, thoang.ra);
  assert.match(thoang.ra, /^khong doc duoc RAM: docker bận/m);
  assert.match(thoang.ra, /^do 0 tren 2$/m);
  lan = 0;
  const mai = await chay(() => { if (++lan >= 2) throw new Error("docker chết"); return 99; }, 0.1);
  assert.equal(mai.ma, 1, mai.ra);
  assert.match(mai.ra, /^ca a: dat /m);
  assert.match(mai.ra, /^ca b: DO .*việc b không chạy/m);
});

test("hồ sơ HT107: phép đo nào nạp thư viện của bộ soát thì khai thư viện ấy ở paths", () => {
  const goc = path.join(path.dirname(GOP), "../..");
  const khoi = readFileSync(path.join(goc, "_acceptance/soat-dong-bo-cloud-xanh-lai/evals.yaml"), "utf8").split(/^ {2}- id: /m).slice(1);
  // Lần theo lệnh nạp; sync-pii-mutation.mjs có chuỗi cấy lỗi trỏ tệp không tồn tại nên tệp vắng thì bỏ qua.
  const cay = (f, thay = new Set()) => {
    if (thay.has(f) || !existsSync(path.join(goc, f))) return thay;
    thay.add(f);
    for (const m of readFileSync(path.join(goc, f), "utf8").matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g)) cay(path.posix.join(path.posix.dirname(f), m[1]), thay);
    return thay;
  };
  const thieu = [], nap = [];
  for (const k of khoi) {
    const ten = k.split("\n")[0].trim();
    const tep = [...k.match(/^ {4}cmd: (.*)$/m)[1].matchAll(/\bpipeline\/[\w./-]+\.mjs\b/g)].map((m) => m[0]);
    const mau = [...k.match(/^ {4}paths: \[(.*)\]$/m)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    const lib = tep.flatMap((f) => [...cay(f)]).filter((f) => f.startsWith("pipeline/lib/check-cloud-sync"));
    if (lib.length) nap.push(ten);
    if (lib.some((f) => !mau.some((g) => path.matchesGlob(f, g)))) thieu.push(ten);
  }
  assert.ok(nap.includes("E1") && nap.includes("E8"), `phép rút mù: chỉ thấy ${nap.join(", ")}`);
  assert.deepEqual(thieu, []);
});

for (const [ten, doi] of [["--rang atomic", ["--rang", "atomic"]], ["--nhom tat-ca", ["--nhom", "tat-ca"]]]) {
  test(`${ten} nhận SIGTERM: ngắt cả lệnh con lờ tín hiệu, không mở thêm lệnh nào, thoát 143 trong 8 giây`, async () => {
    const dau = path.join(tam, `ngat${doi[1]}`), vai = path.join(tam, "vai-ngat.env");
    writeFileSync(dau, "");
    writeFileSync(vai, "VAI=may-phat-trien\n");
    const mo = () => readFileSync(dau, "utf8").split("\n").filter(Boolean).map(Number);
    const song = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
    const p = spawn(process.execPath, [GOP, ...doi], { stdio: "ignore", env: { ...process.env, HAI_MAY_ENV: vai,
      CCS_GOP_LENH_THU: `process.on('SIGTERM',()=>{});require('fs').appendFileSync('${dau}',process.pid+'\\n');setTimeout(()=>{},60000)` } });
    const thoat = new Promise((r) => p.on("exit", (ma, th) => r(ma ?? th)));
    try {
      const can = doi[1] === "atomic" ? 2 : 3;
      for (let i = 0; i < 100 && mo().length < can; i++) await new Promise((r) => setTimeout(r, 50));
      assert.equal(mo().length, can, "đối chứng: lệnh con đã mở");
      const t0 = Date.now();
      p.kill("SIGTERM");
      const ma = await Promise.race([thoat, new Promise((r) => setTimeout(r, 8000, "chưa thoát").unref())]);
      assert.equal(ma, 143, `sau ${Date.now() - t0} ms, đã mở ${mo().length} lệnh`);
      assert.equal(mo().length, can, "không mở thêm lệnh sau tín hiệu");
      assert.deepEqual(mo().filter(song), [], "không lệnh con nào còn sống");
    } finally {
      p.kill("SIGKILL");
      for (const pid of mo()) if (song(pid)) process.kill(pid, "SIGKILL");
    }
  });
}
