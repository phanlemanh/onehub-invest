// node --test scripts/ranh-gioi.test.mjs
// BT1 bảng sáu số của nền (hồ sơ _acceptance/bang-sau-so-cua-nen): test của thước sáu số scripts/ranh-gioi/sau-so.mjs.
// Tên ca mở đầu «BT1-AC-<n> » — evals chạy theo mẫu tên và đòi đúng số ca khai (probes/ca.sh).
// Kho mẫu là một kho git tạm dựng trong ca, dùng bảng luật THẬT (luat.json); mỗi phép đo có đối chứng trên cùng kho mẫu.
// Tệp nằm ngoài scripts/ranh-gioi/ vì CI chỉ chạy glob scripts/*.test.mjs.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

import { canhBaoLuatKhac, doSauSo, docNhap, inBang, inChenh, inTomTatCi, napLuat, napTs, soMoc } from "./ranh-gioi/sau-so.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LENH = path.join(REPO, "scripts/ranh-gioi/sau-so.mjs");
const luat = napLuat();
const ts = napTs();

const tam = [];
after(() => {
  for (const d of tam) rmSync(d, { recursive: true, force: true });
});

/** Dựng kho git tạm từ {đường: nội dung}, trả gốc. */
function khoMau(tep) {
  const goc = mkdtempSync(path.join(tmpdir(), "bt1-kho-mau-"));
  tam.push(goc);
  execFileSync("git", ["init", "-q"], { cwd: goc });
  for (const [p, s] of Object.entries(tep)) {
    mkdirSync(path.dirname(path.join(goc, p)), { recursive: true });
    writeFileSync(path.join(goc, p), s);
  }
  execFileSync("git", ["add", "-A"], { cwd: goc });
  return goc;
}

const NEN = { "app/x.ts": "export const x = 1;\nexport type X = number;\n", "db/d.mjs": "export const d = 1;\n" };
const doMau = (them = {}, l = luat) => doSauSo(khoMau({ ...NEN, ...them }), { luat: l, ts });
const so = (kq, n) => kq.so[n - 1].gia_tri;

// ---------- AC-3: số 4, nhập mã thật tách khỏi chuỗi ----------

test("BT1-AC-3 bốn dạng nhập trái luật, mỗi dạng +1 số 4 kèm tệp:dòng → đích", () => {
  assert.equal(so(doMau(), 4), 0, "đối chứng: kho mẫu lành có số 4 = 0");
  const dang = {
    import: 'import { x } from "../app/x.ts";',
    "export … from": 'export { x } from "../app/x.ts";',
    "import()": 'const m = await import("../app/x.ts");',
    "require()": 'const m = require("../app/x.ts");',
  };
  for (const [ten, dong] of Object.entries(dang)) {
    const kq = doMau({ "pipeline/b.mjs": `// tệp đường ống\n${dong}\n` });
    assert.equal(so(kq, 4), 1, `dạng ${ten}: số 4 phải tăng đúng 1`);
    assert.deepEqual(kq.chi_tiet.so_4, [{ tep: "pipeline/b.mjs", dong: 2, dich: "app/x.ts", canh: "pipeline→app" }], `dạng ${ten}: chi tiết`);
  }
});

test("BT1-AC-3 require qua biến do createRequire tạo +1 số 4", () => {
  for (const ten of ["require", "req"]) {
    const kq = doMau({
      "pipeline/b.mjs": `import { createRequire } from "node:module";\nconst ${ten} = createRequire(import.meta.url);\nconst m = ${ten}("../app/x.ts");\n`,
    });
    assert.equal(so(kq, 4), 1, `biến «${ten}» do createRequire tạo phải tính như require()`);
    assert.equal(kq.chi_tiet.so_4[0].dong, 3);
  }
});

test("BT1-AC-3 nhập trong tệp test theo từng mẫu khai: số 4 giữ, số trong test +1", () => {
  const ca = [
    ...luat.mau_test.thu_muc.map((d) => `pipeline/${d}/b.mjs`),
    ...luat.mau_test.duoi.map((d) => `pipeline/b${d}mjs`),
  ];
  assert.ok(ca.length >= 9, "mẫu test khai đủ sáu thư mục và ba đuôi");
  for (const p of ca) {
    const sau = p.split("/").length - 1;
    const kq = doMau({ [p]: `import { x } from "${"../".repeat(sau)}app/x.ts";\n` });
    assert.equal(so(kq, 4), 0, `${p}: tệp test không vào số 4`);
    assert.equal(kq.chi_tiet.so_4_test, 1, `${p}: số trong test phải tăng đúng 1`);
  }
});

test("BT1-AC-3 import type và export type … from: số 4 giữ, số chỉ kiểu +1", () => {
  for (const dong of ['import type { X } from "../app/x.ts";', 'export type { X } from "../app/x.ts";']) {
    const kq = doMau({ "pipeline/b.ts": `${dong}\n` });
    assert.equal(so(kq, 4), 0, `«${dong}» không vào số 4`);
    assert.equal(kq.chi_tiet.so_4_chi_kieu, 1, `«${dong}» vào số chỉ kiểu`);
  }
});

test("BT1-AC-3 tệp chạy thật tên chứa chữ test mà không khớp mẫu vẫn vào số 4", () => {
  for (const p of ["pipeline/test-helper.mjs", "pipeline/latest.mjs", "pipeline/testing/b.mjs", "pipeline/ops-facts-fixture.mjs"]) {
    const sau = p.split("/").length - 1;
    const kq = doMau({ [p]: `import { x } from "${"../".repeat(sau)}app/x.ts";\n` });
    assert.equal(so(kq, 4), 1, `${p} là tệp chạy thật`);
  }
});

test("BT1-AC-3 đường dẫn ở dạng chuỗi, chú thích, template, path.join, createRequire gọi thẳng: số 4 giữ", () => {
  const ca = {
    chuỗi: `const s = 'import { x } from "../app/x.ts"';`,
    "chú thích dòng": `// import { x } from "../app/x.ts";`,
    "chú thích khối": `/* const m = require("../app/x.ts"); */`,
    template: "const s = `import { x } from \"../app/x.ts\"`;",
    "path.join": `import path from "node:path";\nconst p = path.join(import.meta.dirname, "../app/x.ts");`,
    "createRequire gọi thẳng": `import { createRequire } from "node:module";\nconst m = createRequire(import.meta.url)("../app/x.ts");`,
  };
  for (const [ten, noi] of Object.entries(ca)) {
    const kq = doMau({ "pipeline/b.mjs": `${noi}\n` });
    assert.equal(so(kq, 4), 0, `dạng ${ten} không phải nhập mã`);
  }
});

test("BT1-AC-3 cạnh được phép và đường không giải được giữ số 4; tệp cú pháp hỏng vào cảnh báo", () => {
  assert.equal(so(doMau({ "pipeline/b.mjs": 'import { d } from "../db/d.mjs";\n' }), 4), 0, "pipeline→db được phép");
  assert.equal(so(doMau({ "pipeline/b.mjs": 'import { y } from "../app/khong-co.ts";\n' }), 4), 0, "đường không giải ra tệp có thật");
  const hong = doMau({ "pipeline/hong.mjs": 'import { x } from "../app/x.ts";\nconst = ;\n' });
  assert.ok(hong.canh_bao.some((c) => c.startsWith("pipeline/hong.mjs:")), "tệp cú pháp hỏng phải có tên trong cảnh báo");
});

test("BT1-AC-3 bản phá: bộ đọc regex theo dòng như bản thử đếm nhầm chuỗi, bộ đọc cú pháp thì không", () => {
  // bộ đọc regex của bản thử kiến trúc (rao-ranh-gioi.mjs), chép để làm bản phá
  const RX = /(?:\bfrom\s+|\brequire\(\s*|\bimport\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g;
  const docRegex = (s) => [...s.matchAll(RX)].map((m) => m[1]);
  const noi = `const s = 'import { x } from "../app/x.ts"';\n`;
  assert.equal(docRegex(noi).length, 1, "bản phá: regex theo dòng thấy một «nhập» trong chuỗi");
  assert.equal(docNhap(ts, "pipeline/b.mjs", noi).length, 0, "bộ đọc cú pháp không thấy nhập nào trong chuỗi");
});

// ---------- AC-4: bảng luật đối chiếu ADR-0020, khối lạ ----------

// Năm cặp rút từ ba dòng «không được» của bảng luật ADR-0020 có nói tới nhập mã. Viết tay ở đây, không rút từ luat.json.
const CAP_ADR = [
  ["collector", "pipeline", "dòng Thu: «nhập mã của đường ống»"],
  ["pipeline", "app", "dòng Đường ống: «nhập mã của sản phẩm»"],
  ["pipeline", "data-api", "dòng Đường ống: «nhập mã của sản phẩm»"],
  ["app", "pipeline", "dòng Sản phẩm: «nhập mã của đường ống»"],
  ["data-api", "pipeline", "dòng Sản phẩm: «nhập mã của đường ống»"],
];
const capPhamADR = (l) =>
  CAP_ADR.filter(([tu, den]) => (l.duoc_phep[tu] ?? []).includes(den)).map(([tu, den, dong]) => `${tu}→${den} được phép mà ADR-0020 cấm (${dong})`);

test("BT1-AC-4 mỗi khối gắn đúng một tầng của ADR-0020", () => {
  assert.deepEqual(Object.keys(luat.tang).sort(), [...luat.khoi].sort(), "mỗi khối đúng một dòng tầng, không thừa không thiếu");
  assert.equal(luat.tang.collector, "thu");
  assert.equal(luat.tang.pipeline, "đường ống");
  assert.equal(luat.tang.app, "sản phẩm");
  assert.equal(luat.tang["data-api"], "sản phẩm");
  for (const k of luat.khoi) assert.match(luat.tang[k], /^(thu|đường ống|sản phẩm|khung: .+)$/, `tầng của ${k}`);
});

test("BT1-AC-4 năm cặp khối ADR-0020 cấm nhập mã vắng khỏi bảng cho phép", () => {
  assert.deepEqual(capPhamADR(luat), [], "bảng luật thật không cho cặp nào ADR cấm");
  for (const [tu, den, dong] of CAP_ADR) {
    const ban = structuredClone(luat);
    ban.duoc_phep[tu] = [...ban.duoc_phep[tu], den];
    assert.deepEqual(capPhamADR(ban), [`${tu}→${den} được phép mà ADR-0020 cấm (${dong})`], `bản phá cấy ${tu}→${den} phải bị gọi tên`);
  }
});

test("BT1-AC-4 thư mục cấp một có mã chưa khai in «khối lạ»; không có thì không in", () => {
  const co = doMau({ "la/b.mjs": "export const b = 1;\n" });
  assert.deepEqual(co.khoi_la, ["la"]);
  assert.match(inBang(co), /Khối lạ .*: la$/m);
  const khong = doMau({ ".github/b.mjs": "x\n", "_acceptance/h/b.mjs": "x\n", "docs/b.mjs": "x\n", "la/ghi-chu.md": "x\n" });
  assert.deepEqual(khong.khoi_la, [], "thư mục ẩn, ngoài khối khai, thư mục không có mã: không phải khối lạ");
  assert.doesNotMatch(inBang(khong), /Khối lạ/);
});

// ---------- AC-5: số 2 ----------

test("BT1-AC-5 tệp chạy thật ngoài agent mang dấu hiệu gọi model +1 số 2", () => {
  assert.equal(so(doMau(), 2), 0, "đối chứng: kho mẫu lành có số 2 = 0");
  const ca = {
    "pipeline/b.mjs": 'import Anthropic from "@anthropic-ai/sdk";\n',
    "app/b.ts": 'import { openai } from "@ai-sdk/openai";\n',
    "scripts/b.mjs": 'await fetch("https://api.anthropic.com/v1/messages", { method: "POST" });\n',
    "pipeline/c.mjs": "const url = `${base}/chat/completions`;\n",
    "pipeline/d.sh": "curl -s https://ai-gateway.vercel.sh/v1/chat/completions -d @body.json\n",
  };
  for (const [p, noi] of Object.entries(ca)) {
    const kq = doMau({ [p]: noi });
    assert.equal(so(kq, 2), 1, `${p}: số 2 phải tăng đúng 1`);
    assert.deepEqual(kq.chi_tiet.so_2, [p]);
  }
});

test("BT1-AC-5 dấu hiệu trong chú thích, trong agent/, trong test giữ số 2", () => {
  const ca = {
    "pipeline/b.mjs": "// gọi api.anthropic.com/v1/messages qua cửa agent\nexport const b = 1;\n",
    "pipeline/c.sh": "# curl https://api.anthropic.com/v1/messages\necho xong\n",
    "agent/src/b.ts": 'import Anthropic from "@anthropic-ai/sdk";\nfetch("https://api.anthropic.com/v1/messages");\n',
    "pipeline/b.test.mjs": 'import Anthropic from "@anthropic-ai/sdk";\n',
    "app/tests/b.ts": 'fetch("https://api.anthropic.com/v1/messages");\n',
  };
  for (const [p, noi] of Object.entries(ca)) assert.equal(so(doMau({ [p]: noi }), 2), 0, `${p}: không vào số 2`);
});

// ---------- AC-6: số 3, số 6 ----------

test("BT1-AC-6 dời một tệp thu đã khai vào collector giảm số 3 đúng 1", () => {
  const truoc = doMau({ "pipeline/collect-chotot.mjs": "x\n", "pipeline/thu-so-s06.mjs": "x\n" });
  assert.equal(so(truoc, 3), 2);
  assert.deepEqual(truoc.chi_tiet.so_3, ["pipeline/collect-chotot.mjs", "pipeline/thu-so-s06.mjs"]);
  const sau = doMau({ "collector/thu/collect-chotot.mjs": "x\n", "pipeline/thu-so-s06.mjs": "x\n" });
  assert.equal(so(sau, 3), 1, "dời vào collector/ thì số 3 giảm đúng 1");
});

test("BT1-AC-6 tên tệp thu đã khai mà không có trong kho: cảnh báo gọi tên, không đếm", () => {
  const kq = doMau({ "pipeline/collect-chotot.mjs": "x\n" });
  assert.equal(so(kq, 3), 1);
  assert.ok(kq.canh_bao.includes("tệp thu đã khai không có trong kho: thu-so-s06.mjs"), "cảnh báo gọi tên tệp vắng");
  assert.ok(!kq.canh_bao.some((c) => c.includes("collect-chotot.mjs")), "tệp có mặt thì không cảnh báo");
});

test("BT1-AC-6 lịch chép từ tệp lịch thật chạy tệp vừa thu vừa chế biến +1 số 6; chỉ thu hoặc thu trong chú thích giữ", () => {
  // khuôn chép nguyên từ hai tệp lịch thật: một dạng __ROOT__/…, một dạng đường tuyệt đối; chỉ đổi tên tệp lệnh
  const lichRoot = readFileSync(path.join(REPO, "pipeline/cron/com.oneinvest.chotot.plist"), "utf8");
  const lichTuyetDoi = readFileSync(path.join(REPO, "pipeline/cron/com.oneinvest.s08-danh-muc.plist"), "utf8");
  assert.match(lichRoot, /<string>__ROOT__\/scripts\/chotot-daily\.sh<\/string>/, "khuôn __ROOT__ của tệp lịch thật đổi — cập nhật ca");
  assert.match(lichTuyetDoi, /<string>\/[^<]*\/scripts\/s08-danh-muc\/s08-weekly\.sh<\/string>/, "khuôn đường tuyệt đối của tệp lịch thật đổi — cập nhật ca");
  const doiLenh = (xml, tep) => xml.replace(/<string>([^<]*?)scripts\/[^<]*\.sh<\/string>/, `<string>$1${tep}</string>`);
  const nen = { "pipeline/collect-chotot.mjs": "x\n", "pipeline/transform-x.mjs": "x\n", "pipeline/lib/vong-doi.mjs": "x\n" };
  const THU = 'node "$ROOT/pipeline/collect-chotot.mjs"\n';
  const ONG = 'node "$ROOT/pipeline/transform-x.mjs"\n';
  const CONG = 'node "$ROOT"/pipeline/lib/vong-doi.mjs S06\n';
  for (const [ten, xml] of [["__ROOT__", lichRoot], ["đường tuyệt đối", lichTuyetDoi]]) {
    const lich = (lenh) => ({ ...nen, "pipeline/cron/com.oneinvest.thu.plist": doiLenh(xml, "scripts/lenh-thu.sh"), "scripts/lenh-thu.sh": lenh });
    const vua = doMau(lich(`#!/bin/bash\n${CONG}${THU}${ONG}`));
    assert.equal(so(vua, 6), 1, `${ten}: tệp vừa thu vừa chế biến phải +1 số 6`);
    assert.deepEqual(vua.chi_tiet.so_6, ["scripts/lenh-thu.sh"]);
    assert.equal(so(doMau(lich(`#!/bin/bash\n${CONG}${THU}`)), 6), 0, `${ten}: chỉ thu (kể cả cổng vòng đời) không vào số 6`);
    assert.equal(so(doMau(lich(`#!/bin/bash\n# ${THU}${ONG}`)), 6), 0, `${ten}: bước thu trong chú thích không vào số 6`);
  }
});

// ---------- AC-7: số 1, số 5 ----------

test("BT1-AC-7 số 1 ở ba thế: chưa khai sổ, khai mà không migration, có migration", () => {
  const khongBang = structuredClone(luat);
  khongBang.so_luot_chay.bang = null;
  const chuaKhai = doMau({}, khongBang).so[0];
  assert.equal(chuaKhai.gia_tri, "0%");
  assert.equal(chuaKhai.ly_do, "chưa có sổ lượt chạy");
  const coBang = structuredClone(luat);
  coBang.so_luot_chay.bang = "so_luot_chay";
  const khongMig = doMau({}, coBang).so[0];
  assert.equal(khongMig.gia_tri, "0%");
  assert.match(khongMig.ly_do, /^chưa có sổ lượt chạy: bảng so_luot_chay/);
  const coMig = doMau({ "db/migrations/900_so_luot_chay.sql": "CREATE TABLE IF NOT EXISTS so_luot_chay (id bigint);\n" }, coBang).so[0];
  assert.equal(coMig.gia_tri, null, "có sổ thì không bịa phần trăm");
  assert.equal(coMig.trang_thai, "chưa đo ở đây");
  assert.match(coMig.ly_do, /cần DB máy thu, chưa đo ở đây/);
});

test("BT1-AC-7 số 5 ở ba thế: danh sách rỗng, đường vắng, đủ", () => {
  const chuaKhai = structuredClone(luat);
  chuaKhai.hop_dong_thu = { ban_may_kiem: [], test_ben_thu: [], test_ben_nap: [] };
  const rong = doMau({}, chuaKhai).so[4];
  assert.equal(rong.gia_tri, "chưa có");
  assert.match(rong.ly_do, /chưa khai bản máy kiểm/);
  const hd = structuredClone(luat);
  hd.hop_dong_thu = { ban_may_kiem: ["collector/hop-dong.json"], test_ben_thu: ["collector/hd.test.mjs"], test_ben_nap: ["pipeline/hd.test.mjs"] };
  const vang = doMau({ "collector/hop-dong.json": "{}\n", "collector/hd.test.mjs": "x\n" }, hd).so[4];
  assert.equal(vang.gia_tri, "chưa có");
  assert.match(vang.ly_do, /test bên nạp không có trong kho: pipeline\/hd\.test\.mjs/);
  const du = doMau({ "collector/hop-dong.json": "{}\n", "collector/hd.test.mjs": "x\n", "pipeline/hd.test.mjs": "x\n" }, hd).so[4];
  assert.equal(du.gia_tri, "có");
  assert.equal(du.trang_thai, "đo được");
});

// BT4: bảng luật thật đã khai đủ ba danh sách; vắng một tệp đã khai thì số 5 lùi về «chưa có» và gọi tên tệp.
test("BT4-AC-9 số 5 của bảng luật thật là «có»; bỏ một tệp đã khai thì về «chưa có»", () => {
  const khai = Object.values(luat.hop_dong_thu).flat();
  assert.ok(khai.length >= 3, "bảng luật chưa khai hợp đồng thu");
  for (const t of khai) assert.ok(readFileSync(path.join(REPO, t), "utf8").length > 0, `tệp đã khai không có trong kho: ${t}`);
  const du = Object.fromEntries(khai.map((t) => [t, "x\n"]));
  assert.equal(doMau(du, luat).so[4].gia_tri, "có");
  for (const bo of khai) {
    const { [bo]: _, ...con } = du;
    const s5 = doMau(con, luat).so[4];
    assert.equal(s5.gia_tri, "chưa có");
    assert.ok(s5.ly_do.includes(bo), `lý do phải gọi tên ${bo}: ${s5.ly_do}`);
  }
});

// ---------- AC-1: lệnh trên cây thật ----------

// Tên sáu số chép tay từ ADR-0020 «Sáu số của chặng 2», cột Số — không rút từ luat.json.
const TEN_ADR = [
  "Lượt chạy tra được bằng truy vấn (nguồn, bước, kết quả, thời lượng)",
  "Tệp chạy thật gọi model ngoài cửa agent",
  "Tệp thu nằm ngoài khối thu",
  "Nhập mã thật giữa các khối trái bảng luật",
  "Hợp đồng thu có bản máy kiểm và test ở cả hai phía",
  "Lệnh hằng ngày nối bước thu với bước chế biến trong cùng một tệp",
];
const chayLenh = (args, env = {}) =>
  spawnSync(process.execPath, [LENH, ...args], { cwd: REPO, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 1 << 26 });
const dongSo = (out) => out.split("\n").filter((d) => /^\| [1-6] \|/.test(d));
const lechThuTu = (dong, ten) =>
  ten.flatMap((t, i) => (dong[i]?.startsWith(`| ${i + 1} | ${t} |`) ? [] : [`dòng ${i + 1} phải là «${t}», gặp «${dong[i] ?? "(không có)"}»`]));

test("BT1-AC-1 lệnh in đúng sáu dòng theo thứ tự và tên của ADR-0020", () => {
  const adr = readFileSync(path.join(REPO, "docs/adr/0020-ba-tang-tach-khoi-thu.md"), "utf8");
  for (const t of TEN_ADR) assert.ok(adr.includes(`| ${t} |`), `tên «${t}» phải có trong bảng của ADR-0020`);
  const r = chayLenh([]);
  assert.equal(r.status, 0, r.stderr);
  const dong = dongSo(r.stdout);
  assert.equal(dong.length, 6, "đúng sáu dòng số");
  assert.deepEqual(lechThuTu(dong, TEN_ADR), []);
  for (const d of dong) assert.match(d, /\| (đo được|chưa có|chưa đo ở đây)( — [^|]+)? \|$/, `dòng có trạng thái: ${d}`);
  assert.equal(lechThuTu([...dong].reverse(), TEN_ADR)[0], `dòng 1 phải là «${TEN_ADR[0]}», gặp «${dong[5]}»`, "bản phá: đảo thứ tự thì gọi tên dòng");
});

test("BT1-AC-1 --json mang cùng giá trị với bảng chữ", () => {
  const chu = chayLenh([]);
  const js = chayLenh(["--json"]);
  assert.equal(js.status, 0, js.stderr);
  const kq = JSON.parse(js.stdout);
  const dong = dongSo(chu.stdout);
  assert.equal(kq.so.length, 6);
  kq.so.forEach((h, i) => {
    const o = dong[i].split(" | ");
    assert.equal(o[2], h.gia_tri === null ? "—" : String(h.gia_tri), `số ${h.so}: giá trị trong bảng chữ = JSON`);
  });
  assert.equal(kq.so[3].gia_tri, kq.chi_tiet.so_4.length, "số 4 bằng số mục chi tiết");
});

test("BT1-AC-1 lệnh không đổi cây: trạng thái git trước và sau như nhau", () => {
  const trangThai = () => execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: REPO, encoding: "utf8" });
  const truoc = trangThai();
  for (const a of [[], ["--json"], ["--so-moc"], ["--chi-tiet", "4"]]) assert.equal(chayLenh(a).status, 0, `cờ ${a.join(" ")}`);
  assert.equal(trangThai(), truoc);
});

// ---------- AC-8: chế độ chỉ đo ----------

const tepTam = (ten, noi) => {
  const d = mkdtempSync(path.join(tmpdir(), "bt1-"));
  tam.push(d);
  const p = path.join(d, ten);
  writeFileSync(p, noi);
  return p;
};

test("BT1-AC-8 thước hỏng với --ci: thoát 0, cảnh báo gọi tên lỗi", () => {
  const hong = tepTam("luat.json", "{ khong phai json");
  const tomTat = tepTam("tom-tat.md", "");
  const r = chayLenh(["--ci", "--luat", hong], { GITHUB_STEP_SUMMARY: tomTat });
  assert.equal(r.status, 0, "--ci không bao giờ đỏ");
  assert.match(r.stdout, /^::warning title=Sáu số của nền::thước hỏng — bảng luật .* không phải JSON/m);
  assert.match(readFileSync(tomTat, "utf8"), /thước hỏng — bảng luật/);
});

test("BT1-AC-8 thước hỏng không --ci: thoát 2 gọi tên lỗi", () => {
  const r = chayLenh(["--luat", tepTam("luat.json", "{ khong phai json")]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /sau-so: thước hỏng — bảng luật .* không phải JSON/);
  const thieuTang = structuredClone(luat);
  delete thieuTang.tang.pipeline;
  const r2 = chayLenh(["--luat", tepTam("luat.json", JSON.stringify(thieuTang))]);
  assert.equal(r2.status, 2);
  assert.match(r2.stderr, /khối «pipeline» chưa gắn tầng/);
});

test("BT1-AC-8 cây thật: thoát 0 với đủ sáu số, --ci ghi tóm tắt sáu dòng", () => {
  const js = chayLenh(["--json"]);
  assert.equal(js.status, 0, js.stderr);
  const kq = JSON.parse(js.stdout);
  assert.deepEqual(kq.so.map((h) => h.so), [1, 2, 3, 4, 5, 6]);
  for (const n of [2, 3, 4, 6]) assert.equal(typeof kq.so[n - 1].gia_tri, "number", `số ${n} là số đếm`);
  assert.ok(["0%", null].includes(kq.so[0].gia_tri));
  assert.ok(["có", "chưa có"].includes(kq.so[4].gia_tri));
  const tomTat = tepTam("tom-tat.md", "");
  const ci = chayLenh(["--ci"], { GITHUB_STEP_SUMMARY: tomTat });
  assert.equal(ci.status, 0);
  assert.equal(readFileSync(tomTat, "utf8").split("\n").filter((d) => /^\| [1-6] \|/.test(d)).length, 6);
});

// ---------- ngoài hợp đồng, từ lượt soát của lượt chấm 1: so mốc, cờ thiếu giá trị ----------
// Tên ca không mở bằng «BT1-AC-» để không đổi số ca mà probes/ca.sh đếm theo từng tiêu chí.

const NHAP_TRAI = { "pipeline/p.mjs": 'import { x } from "../app/x.ts";\nexport const p = x;\n' };

test("BT1-soat cột chênh của tóm tắt CI: cấy một nhập trái luật thì số 4 chênh +1 và mục mới gọi tên tệp", () => {
  const moc = doMau();
  const kq = doMau(NHAP_TRAI);
  const chenh = soMoc(kq, moc);
  const dong4 = inTomTatCi(kq, chenh).split("\n").find((d) => d.startsWith("| 4 |")).split(" | ");
  assert.deepEqual([dong4[2], dong4[3], dong4[4]], [String(so(moc, 4)), String(so(moc, 4) + 1), "+1"], "Mốc · Bây giờ · Chênh của số 4");
  assert.match(inTomTatCi(kq, chenh), /- mới ở so 4: `pipeline\/p\.mjs → app\/x\.ts`/);
  const cung = inTomTatCi(moc, soMoc(moc, moc)).split("\n").find((d) => d.startsWith("| 4 |")).split(" | ");
  assert.equal(cung[4], "0", "cùng cây thì chênh 0");
});

test("BT1-soat bảng luật khác mốc nền: chênh lệch mang cảnh báo đổi định nghĩa; cùng bảng thì không", () => {
  const moc = doMau();
  const kq = doMau(NHAP_TRAI);
  assert.equal(canhBaoLuatKhac(soMoc(kq, moc)), null, "cùng bảng luật: không cảnh báo");
  assert.doesNotMatch(inChenh(soMoc(kq, moc)), /bảng luật đã đổi/);
  const chenh = soMoc(kq, { ...moc, luat_bam: "0".repeat(64) });
  assert.match(canhBaoLuatKhac(chenh), /^bảng luật đã đổi so với mốc nền \(mốc 00000000, nay [0-9a-f]{8}\)/);
  assert.match(inChenh(chenh), /Cảnh báo: bảng luật đã đổi/);
  assert.match(inTomTatCi(kq, chenh), /^> Cảnh báo: bảng luật đã đổi/m);
  const khacLuat = structuredClone(luat);
  khacLuat._ghi_chu = `${khacLuat._ghi_chu} (bản sửa của phép thử)`;
  const ci = chayLenh(["--ci", "--luat", tepTam("luat.json", JSON.stringify(khacLuat))], { GITHUB_STEP_SUMMARY: tepTam("t.md", "") });
  assert.equal(ci.status, 0);
  assert.match(ci.stdout, /^::warning title=Sáu số của nền::bảng luật đã đổi so với mốc nền/m, "CI gọi tên khi bảng luật khác mốc");
});

test("BT1-soat cờ thiếu giá trị và --ghi-moc không --goc: thước hỏng, không rơi về mặc định", () => {
  for (const [args, loi] of [
    [["--goc"], /--goc thiếu giá trị/],
    [["--luat", "--json"], /--luat thiếu giá trị/],
    [["--chi-tiet"], /--chi-tiet thiếu giá trị/],
    [["--ghi-moc"], /--ghi-moc cần --goc/],
  ]) {
    const r = chayLenh(args);
    assert.equal(r.status, 2, `${args.join(" ")} phải thoát 2`);
    assert.match(r.stderr, loi);
  }
  const moc = readFileSync(path.join(REPO, "scripts/ranh-gioi/moc-nen.json"), "utf8");
  chayLenh(["--ghi-moc"]);
  assert.equal(readFileSync(path.join(REPO, "scripts/ranh-gioi/moc-nen.json"), "utf8"), moc, "mốc nền không bị ghi đè");
});
