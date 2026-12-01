// cai.test.mjs — VH1b trien-khai-canh-bao-day: bộ cài lịch 5′, bọc token, workflow kho riêng tư.
// launchctl/plutil/git của lệnh cài đi qua bộ chạy GIẢ ghi sổ; HOME và gốc kho là thư mục tạm. Không chạm ~/Library/LaunchAgents
// thật, không gọi GitHub, không chạm Zalo/OpenClaw. Ca «VH1b-AC-n» ↔ evals.yaml E1–E6 (config:executors.test.vh1b_*).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CAI = path.join(HERE, "cai.mjs");
const BOC = path.join(HERE, "cai-boc.mjs");
const SENTINEL = "ghp_SENTINEL_VH1b_khong_duoc_lo_ra";
const tam = (ten) => mkdtempSync(path.join(realpathSync(tmpdir()), `vh1b-${ten}-`));
const bam = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const coPlutil = existsSync("/usr/bin/plutil");

const cai = await import(pathToFileURL(CAI).href);

/** Gốc kho giả là checkout chính: không nằm trong .claude/worktrees. */
function moiTruong({ token = SENTINEL, quyen = 0o600 } = {}) {
  const root = tam("root");
  const home = tam("home");
  mkdirSync(path.join(root, "state"), { recursive: true });
  mkdirSync(path.join(root, "pipeline/logs"), { recursive: true });
  writeFileSync(cai.duongTrangThai(root), "{}");
  writeFileSync(cai.duongLog(root), "dòng log cũ\n");
  if (token !== null) {
    mkdirSync(path.dirname(cai.duongToken(home)), { recursive: true });
    writeFileSync(cai.duongToken(home), `${token}\n`);
    chmodSync(cai.duongToken(home), quyen);
  }
  return { root, home, node: "/opt/node/bin/node", uid: 501 };
}

/** Bộ chạy giả: ghi sổ [lệnh, đối số], trả nhánh git theo cấu hình. */
function boChayGia({ nhanh = "main" } = {}) {
  const so = [];
  const boChay = (cmd, args) => {
    so.push([cmd, args]);
    if (cmd === "git") return { status: 0, stdout: `${nhanh}\n` };
    return { status: 0, stdout: "" };
  };
  return { boChay, so };
}

function chayCai(lenh, argv, mt, bc) {
  const dong = [];
  const ma = cai.chay(lenh, argv, { ...mt, boChay: bc.boChay, ghi: (l) => dong.push(l) });
  return { ma, dong };
}

/** Đọc plist bằng bộ đọc THẬT của hệ (plutil → JSON), không tự viết bộ đọc khuôn. */
function docPlist(xml) {
  const f = path.join(tam("plist"), "x.plist");
  writeFileSync(f, xml);
  const lint = spawnSync("/usr/bin/plutil", ["-lint", f], { encoding: "utf8" });
  const json = spawnSync("/usr/bin/plutil", ["-convert", "json", "-o", "-", f], { encoding: "utf8" });
  return { lintOk: lint.status === 0, obj: json.status === 0 ? JSON.parse(json.stdout) : null };
}

// Ma trận viết TRƯỚC: mỗi khoá một dòng mong đợi (AC-1).
const MONG_PLIST = (root, node) => [
  ["Label", "com.oneinvest.canh-bao-day"],
  ["StartInterval", 300],
  ["RunAtLoad", true],
  ["ProgramArguments", [node, path.join(root, "scripts/canh-bao-day/cai-boc.mjs")]],
  ["WorkingDirectory", root],
  ["StandardOutPath", path.join(root, "pipeline/logs/canh-bao-day.log")],
  ["StandardErrorPath", path.join(root, "pipeline/logs/canh-bao-day.log")],
];

/** Trả danh sách khoá lệch (rỗng = khớp). */
function lechPlist(obj, root, node, home) {
  const lech = [];
  for (const [k, v] of MONG_PLIST(root, node)) if (JSON.stringify(obj?.[k]) !== JSON.stringify(v)) lech.push(k);
  const env = obj?.EnvironmentVariables ?? {};
  if (JSON.stringify(Object.keys(env).sort()) !== JSON.stringify(["CANH_BAO_TOKEN_TEP", "PATH"])) lech.push("EnvironmentVariables");
  if (env.CANH_BAO_TOKEN_TEP !== cai.duongToken(home)) lech.push("CANH_BAO_TOKEN_TEP");
  return lech;
}

describe("VH1b-AC-1 plist", { skip: !coPlutil && "không có /usr/bin/plutil (chỉ macOS)" }, () => {
  test("VH1b-AC-1 plist qua plutil -lint, mỗi khoá đúng ma trận, không sentinel", () => {
    const mt = moiTruong();
    const bc = boChayGia();
    const { ma, dong } = chayCai("ve", [], mt, bc);
    assert.equal(ma, 0);
    const xml = dong.join("\n");
    const { lintOk, obj } = docPlist(xml);
    assert.ok(lintOk, "plutil -lint đỏ");
    for (const [k, v] of MONG_PLIST(mt.root, mt.node)) assert.deepEqual(obj[k], v, `khoá ${k}`);
    assert.deepEqual(Object.keys(obj.EnvironmentVariables).sort(), ["CANH_BAO_TOKEN_TEP", "PATH"], "EnvironmentVariables chỉ PATH + CANH_BAO_TOKEN_TEP");
    assert.equal(obj.EnvironmentVariables.CANH_BAO_TOKEN_TEP, cai.duongToken(mt.home));
    assert.ok(!xml.includes(SENTINEL), "sentinel token lọt vào plist");
    assert.deepEqual(bc.so, [], "ve không gọi lệnh nào");
  });

  test("chiều đỏ VH1b-AC-1: StartInterval 600 thì ca đỏ gọi «StartInterval»", async () => {
    const mt = moiTruong();
    const pha = path.join(tam("pha"), "cai.mjs");
    const goc = readFileSync(CAI, "utf8");
    const doi = goc.replace("export const NHIP_GIAY = 300;", "export const NHIP_GIAY = 600;");
    assert.notEqual(doi, goc, "bản phá: khuôn NHIP_GIAY không khớp mã nguồn");
    writeFileSync(pha, doi);
    const m = await import(pathToFileURL(pha).href);
    const { obj } = docPlist(m.vePlist(mt));
    assert.deepEqual(lechPlist(docPlist(cai.vePlist(mt)).obj, mt.root, mt.node, mt.home), [], "bản lành phải khớp");
    assert.deepEqual(lechPlist(obj, mt.root, mt.node, mt.home), ["StartInterval"]);
  });
});

describe("VH1b-AC-2 cài, gỡ, từ chối", () => {
  const CHUOI_CAI = (mt) => {
    const p = cai.duongPlist(mt.home);
    return [
      ["git", ["-C", mt.root, "rev-parse", "--abbrev-ref", "HEAD"]],
      ["plutil", ["-lint", p]],
      ["launchctl", ["bootout", `gui/${mt.uid}`, p]],
      ["launchctl", ["bootstrap", `gui/${mt.uid}`, p]],
    ];
  };

  test("VH1b-AC-2 cai: plist 0600, chuỗi plutil → bootout → bootstrap gui/<uid>", () => {
    const mt = moiTruong();
    const bc = boChayGia();
    const { ma } = chayCai("cai", [], mt, bc);
    assert.equal(ma, 0);
    const p = cai.duongPlist(mt.home);
    assert.equal(statSync(p).mode & 0o777, 0o600, "quyền plist");
    assert.deepEqual(bc.so, CHUOI_CAI(mt));
  });

  test("VH1b-AC-2 cai lần hai: cùng băm, cùng chuỗi lời gọi", () => {
    const mt = moiTruong();
    const bc1 = boChayGia();
    chayCai("cai", [], mt, bc1);
    const b1 = bam(cai.duongPlist(mt.home));
    const bc2 = boChayGia();
    const { ma } = chayCai("cai", [], mt, bc2);
    assert.equal(ma, 0);
    assert.equal(bam(cai.duongPlist(mt.home)), b1);
    assert.deepEqual(bc2.so, bc1.so);
  });

  test("VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi", () => {
    const mt = moiTruong();
    chayCai("cai", [], mt, boChayGia());
    const bamToken = bam(cai.duongToken(mt.home));
    const bamLog = bam(cai.duongLog(mt.root));
    const bc = boChayGia();
    const { ma, dong } = chayCai("go", [], mt, bc);
    assert.equal(ma, 0);
    assert.deepEqual(bc.so, [["launchctl", ["bootout", `gui/${mt.uid}`, cai.duongPlist(mt.home)]]]);
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "plist còn");
    assert.ok(!existsSync(cai.duongTrangThai(mt.root)), "tệp trạng thái còn");
    assert.equal(bam(cai.duongLog(mt.root)), bamLog, "log bị đụng");
    assert.equal(bam(cai.duongToken(mt.home)), bamToken, "token bị đụng");
    assert.equal(dong.filter((l) => l.includes("thu hồi")).length, 1, "đúng một dòng nhắc thu hồi");
    assert.ok(!dong.join("\n").includes(SENTINEL));
  });

  test("VH1b-AC-2 go --xoa-token: xoá thêm tệp token", () => {
    const mt = moiTruong();
    chayCai("cai", [], mt, boChayGia());
    const { ma } = chayCai("go", ["--xoa-token"], mt, boChayGia());
    assert.equal(ma, 0);
    assert.ok(!existsSync(cai.duongToken(mt.home)), "token còn");
    assert.ok(existsSync(cai.duongLog(mt.root)), "log mất");
  });

  // Bốn ca từ chối viết trước: tên ca · cách dựng · chữ phải có trong thông điệp.
  const TU_CHOI = [
    ["worktree", () => ({ mt: { ...moiTruong(), root: path.join(tam("wt"), ".claude/worktrees/x") }, bc: boChayGia() }), "worktree"],
    ["nhánh", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "feat/x" }) }), "nhánh"],
    ["token vắng", () => ({ mt: moiTruong({ token: null }), bc: boChayGia() }), "token vắng"],
    ["quyền token", () => ({ mt: moiTruong({ quyen: 0o644 }), bc: boChayGia() }), "quyền token"],
  ];
  for (const [ten, dung, chu] of TU_CHOI) {
    test(`VH1b-AC-2 từ chối «${ten}»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist`, () => {
      const { mt, bc } = dung();
      const { ma, dong } = chayCai("cai", [], mt, bc);
      assert.notEqual(ma, 0);
      assert.ok(dong.some((l) => l.includes(chu)), `thông điệp thiếu «${chu}»: ${dong.join(" | ")}`);
      assert.equal(bc.so.filter(([c]) => c === "launchctl").length, 0);
      assert.ok(!existsSync(cai.duongPlist(mt.home)));
      assert.ok(!dong.join("\n").includes(SENTINEL));
    });
  }
});

/** Gốc kho tạm cho bọc: bản chép cai-boc.mjs (hoặc bản phá) + con giả đứng ở chỗ bộ đẩy. */
function gocBoc(nguonBoc = readFileSync(BOC, "utf8")) {
  const root = tam("boc");
  mkdirSync(path.join(root, "scripts/canh-bao-day"), { recursive: true });
  writeFileSync(path.join(root, "scripts/canh-bao-day/cai-boc.mjs"), nguonBoc);
  writeFileSync(
    path.join(root, "scripts/canh-bao-day.mjs"),
    `import { writeFileSync } from "node:fs";
writeFileSync(process.env.CON_RA, JSON.stringify({ token: process.env.GH_TOKEN, argv: process.argv.slice(2) }));
process.exit(Number(process.env.CON_MA ?? 0));
`,
  );
  return root;
}

function chayBocThat(root, { argv = [], ma = 0, token = SENTINEL, quyen = 0o600 } = {}) {
  const home = tam("bochome");
  const tep = path.join(home, "canh-bao-day.token");
  if (token !== null) {
    writeFileSync(tep, `${token}\n`);
    chmodSync(tep, quyen);
  }
  const ra = path.join(home, "con.json");
  const r = spawnSync(process.execPath, [path.join(root, "scripts/canh-bao-day/cai-boc.mjs"), ...argv], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: home, CANH_BAO_TOKEN_TEP: tep, CON_RA: ra, CON_MA: String(ma) },
  });
  const con = existsSync(ra) ? JSON.parse(readFileSync(ra, "utf8")) : null;
  return { ma: r.status, out: `${r.stdout}${r.stderr}`, con };
}

describe("VH1b-AC-3 bọc token", () => {
  const ARGV = ["--goc", "X", "--trang-thai", "Y", "--thu"];

  test("VH1b-AC-3 bọc chuyển GH_TOKEN, argv (--goc X --trang-thai Y --thu) và mã thoát 0/3/4", () => {
    const root = gocBoc();
    for (const ma of [0, 3, 4]) {
      const r = chayBocThat(root, { argv: ARGV, ma });
      assert.equal(r.ma, ma, `mã ${ma}`);
      assert.equal(r.con.token, SENTINEL, "GH_TOKEN");
      assert.deepEqual(r.con.argv, ARGV, "argv");
      assert.ok(!r.out.includes(SENTINEL), "sentinel lọt ra stdout/stderr");
    }
  });

  test("VH1b-AC-3 token vắng/quyền sai/chủ khác → thoát 5, không chạy con", async () => {
    const root = gocBoc();
    const vang = chayBocThat(root, { token: null });
    assert.equal(vang.ma, 5);
    assert.equal(vang.con, null);
    assert.match(vang.out, /token vắng/);
    const long = chayBocThat(root, { quyen: 0o644 });
    assert.equal(long.ma, 5);
    assert.equal(long.con, null);
    assert.match(long.out, /quyền token/);
    // Chủ khác: không chown được trong test → tiêm stat của bọc.
    const { chayBoc } = await import(pathToFileURL(BOC).href);
    const home = tam("chu");
    const tep = path.join(home, "t");
    writeFileSync(tep, SENTINEL);
    chmodSync(tep, 0o600);
    const log = [];
    const ma = await chayBoc({
      tepToken: tep,
      conPath: path.join(root, "scripts/canh-bao-day.mjs"),
      argv: [],
      env: { CON_RA: path.join(home, "ra.json") },
      ghiLog: (l) => log.push(l),
      stat: (f) => ({ ...statSync(f), mode: statSync(f).mode, uid: process.getuid() + 1 }),
    });
    assert.equal(ma, 5);
    assert.ok(!existsSync(path.join(home, "ra.json")), "con đã chạy");
    assert.match(log.join("\n"), /chủ tệp token/);
  });

  test("VH1b-AC-3 sentinel không có trong stdout, stderr, log ở mọi ca", () => {
    const root = gocBoc();
    const ca = [
      chayBocThat(root, { argv: ARGV }),
      chayBocThat(root, { ma: 4 }),
      chayBocThat(root, { token: null }),
      chayBocThat(root, { quyen: 0o640 }),
    ];
    for (const r of ca) assert.ok(!r.out.includes(SENTINEL), "sentinel lọt");
  });

  test("chiều đỏ VH1b-AC-3: bọc bỏ argv thì ca đỏ gọi «argv»", () => {
    const goc = readFileSync(BOC, "utf8");
    const pha = goc.replace("argv: process.argv.slice(2)", "argv: []");
    assert.notEqual(pha, goc, "bản phá: khuôn argv không khớp mã nguồn");
    const r = chayBocThat(gocBoc(pha), { argv: ARGV });
    assert.throws(() => assert.deepEqual(r.con.argv, ARGV, "argv"), /argv/);
  });

  test("chiều đỏ VH1b-AC-3: bọc in biến môi trường thì ca đỏ gọi «sentinel»", () => {
    const goc = readFileSync(BOC, "utf8");
    const pha = goc.replace("const ma = await chayBoc(", "console.log(JSON.stringify(process.env)); const ma = await chayBoc(");
    assert.notEqual(pha, goc, "bản phá: khuôn gọi chayBoc không khớp mã nguồn");
    const r = chayBocThat(gocBoc(pha), {});
    // Bản phá in env (CANH_BAO_TOKEN_TEP là đường, không giá trị) — sentinel vẫn không lộ vì bọc không đặt token vào env của chính nó.
    // Phá mạnh hơn: in nội dung tệp token.
    const pha2 = goc.replace("const ma = await chayBoc(", "console.log(readFileSync(process.env.CANH_BAO_TOKEN_TEP, 'utf8')); const ma = await chayBoc(");
    assert.notEqual(pha2, goc);
    const r2 = chayBocThat(gocBoc(pha2), {});
    assert.ok(!r.out.includes(SENTINEL), "bọc không giữ token trong env của chính nó");
    assert.throws(() => assert.ok(!r2.out.includes(SENTINEL), "sentinel lọt"), /sentinel/);
  });
});
