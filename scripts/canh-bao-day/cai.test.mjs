// cai.test.mjs — VH1b trien-khai-canh-bao-day: bộ cài lịch 5′, bọc token, workflow kho riêng tư.
// launchctl/plutil/git của lệnh cài đi qua bộ chạy GIẢ ghi sổ; HOME và gốc kho là thư mục tạm. Không chạm ~/Library/LaunchAgents
// thật, không gọi GitHub, không chạm Zalo/OpenClaw. Ca «VH1b-AC-n» ↔ evals.yaml E1–E6 (config:executors.test.vh1b_*).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, statSync, symlinkSync, writeFileSync } from "node:fs";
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
/** Bộ chạy giả: ghi sổ [lệnh, đối số], trả nhánh git theo cấu hình; launchctl giả giữ tập nhãn đã nạp (`nap`, dùng chung
 * được giữa các lượt): bootstrap thêm, bootout bớt (trừ khi `bootoutHong`), print trả 0 khi nhãn đang nạp. */
function boChayGia({ nhanh = "main", nap = new Set(), bootoutHong = false, gitMa = 0 } = {}) {
  const so = [];
  const boChay = (cmd, args) => {
    so.push([cmd, args]);
    if (cmd === "git") return gitMa ? { status: gitMa, stdout: "", stderr: "fatal: not a git repository" } : { status: 0, stdout: `${nhanh}\n` };
    if (cmd === "launchctl") {
      if (args[0] === "bootstrap") nap.add(cai.TEN);
      if (args[0] === "bootout") {
        if (bootoutHong || !nap.has(cai.TEN)) return { status: bootoutHong ? 5 : 3, stdout: "" };
        nap.delete(cai.TEN);
      }
      if (args[0] === "print") return { status: nap.has(args[1].split("/").pop()) ? 0 : 113, stdout: "" };
    }
    return { status: 0, stdout: "" };
  };
  return { boChay, so, nap };
}

/** Chạy cai.chay với bộ ghi tiêm; `ngoai` gom mọi dòng in thẳng ra console (phải rỗng: mọi đầu ra đi qua `ghi`). */
function chayCai(lenh, argv, mt, bc) {
  const dong = [];
  const ngoai = [];
  // cai.chay đồng bộ: chặn console và process.stdout/stderr.write trong đúng lời gọi, trả lại ngay sau.
  const goc = { log: console.log, info: console.info, warn: console.warn, error: console.error };
  const gocWrite = { out: process.stdout.write, err: process.stderr.write };
  for (const k of Object.keys(goc)) console[k] = (...a) => ngoai.push(a.join(" "));
  process.stdout.write = (c) => (ngoai.push(String(c)), true);
  process.stderr.write = (c) => (ngoai.push(String(c)), true);
  let ma;
  try {
    ma = cai.chay(lenh, argv, { ...mt, boChay: bc.boChay, ghi: (l) => dong.push(l) });
  } finally {
    Object.assign(console, goc);
    process.stdout.write = gocWrite.out;
    process.stderr.write = gocWrite.err;
  }
  return { ma, dong, ngoai };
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

  test("VH1b-AC-1 cai.mjs ve chạy thật (không tiêm): node tuyệt đối của tiến trình, WorkingDirectory = gốc kho, bọc = <gốc>/scripts/canh-bao-day/cai-boc.mjs", () => {
    const home = tam("vehome");
    // VH15: node lấy như `command -v node` và đường mang số phiên bản bị từ chối, nên PATH của tiến trình (CI: hostedtoolcache/<phiên
    // bản>) không dùng được ở đây — dựng <tạm>/bin/node là symlink ổn định tới node của tiến trình, đặt đầu PATH.
    const bin = path.join(tam("vebin"), "bin");
    mkdirSync(bin);
    symlinkSync(process.execPath, path.join(bin, "node"));
    // cwd là thư mục tạm: gốc mặc định phải theo vị trí cai.mjs, không theo thư mục đang đứng.
    const r = spawnSync(process.execPath, [CAI, "ve"], { encoding: "utf8", cwd: home, env: { PATH: `${bin}:${process.env.PATH}`, HOME: home } });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    const { lintOk, obj } = docPlist(r.stdout);
    assert.ok(lintOk, "plutil -lint đỏ");
    const goc = realpathSync(path.resolve(HERE, "../.."));
    assert.deepEqual(obj.ProgramArguments, [path.join(bin, "node"), path.join(goc, "scripts/canh-bao-day/cai-boc.mjs")]);
    assert.equal(obj.EnvironmentVariables.PATH.split(":")[0], bin, "PATH của plist mở đầu bằng thư mục chưa giải symlink");
    assert.ok(path.isAbsolute(obj.ProgramArguments[0]), "node phải là đường tuyệt đối");
    assert.equal(obj.WorkingDirectory, goc);
    assert.equal(obj.EnvironmentVariables.CANH_BAO_TOKEN_TEP, path.join(home, ".config/onehub/canh-bao-day.token"));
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
  test("VH1b-AC-2 tệp token ở chỗ đã chốt: ~/.config/onehub/canh-bao-day.token", () => {
    assert.equal(cai.duongToken("/H"), "/H/.config/onehub/canh-bao-day.token");
  });

  test("VH1b-AC-2 tệp trạng thái go xoá là tệp bộ đẩy VH1 ghi: <ROOT>/state/canh-bao-day.json", () => {
    assert.equal(cai.duongTrangThai("/R"), "/R/state/canh-bao-day.json");
    const day = readFileSync(path.join(HERE, "../canh-bao-day.mjs"), "utf8");
    assert.ok(day.includes('path.join(goc, "state/canh-bao-day.json")'), "bộ đẩy VH1 đổi đường trạng thái mặc định");
  });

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
    const ve = chayCai("ve", [], mt, boChayGia());
    assert.equal(readFileSync(p, "utf8").trimEnd(), ve.dong.join("\n"), "plist cai ghi khác plist ve in");
  });

  test("VH1b-AC-2 cai không tiêm uid: bootout, bootstrap ở gui/<uid của tiến trình>", () => {
    const { uid, ...mt } = moiTruong();
    const bc = boChayGia();
    const { ma } = chayCai("cai", [], mt, bc);
    assert.equal(ma, 0);
    const lc = bc.so.filter(([c]) => c === "launchctl").map(([, a]) => a.slice(0, 2));
    assert.deepEqual(lc, [["bootout", `gui/${process.getuid()}`], ["bootstrap", `gui/${process.getuid()}`]]);
  });

  test("VH1b-AC-2 cai lần hai: cùng băm, cùng chuỗi lời gọi", () => {
    const mt = moiTruong();
    const bc1 = boChayGia();
    chayCai("cai", [], mt, bc1);
    const b1 = bam(cai.duongPlist(mt.home));
    // Lượt hai chạy trên trạng thái lượt một để lại: job đang nạp (cùng tập nhãn của launchctl giả).
    const bc2 = boChayGia({ nap: bc1.nap });
    assert.ok(bc1.nap.has(cai.TEN), "lượt một phải để job nạp");
    const { ma } = chayCai("cai", [], mt, bc2);
    assert.equal(ma, 0);
    assert.ok(bc2.nap.has(cai.TEN), "lượt hai phải để job nạp");
    assert.equal(bam(cai.duongPlist(mt.home)), b1);
    assert.deepEqual(bc2.so, bc1.so);
  });

  test("VH1b-AC-2 go: bootout, không plist, không trạng thái, log còn, token còn nguyên băm, một dòng nhắc thu hồi", () => {
    const mt = moiTruong();
    chayCai("cai", [], mt, boChayGia());
    const bamToken = bam(cai.duongToken(mt.home));
    const bamLog = bam(cai.duongLog(mt.root));
    const bc = boChayGia();
    const { ma, dong, ngoai } = chayCai("go", [], mt, bc);
    assert.equal(ma, 0);
    assert.deepEqual(ngoai, [], "go in thẳng ra console ngoài bộ ghi");
    assert.deepEqual(bc.so, [
      ["launchctl", ["bootout", `gui/${mt.uid}`, cai.duongPlist(mt.home)]],
      ["launchctl", ["print", `gui/${mt.uid}/${cai.TEN}`]],
    ]);
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "plist còn");
    assert.ok(!existsSync(cai.duongTrangThai(mt.root)), "tệp trạng thái còn");
    assert.equal(bam(cai.duongLog(mt.root)), bamLog, "log bị đụng");
    assert.equal(bam(cai.duongToken(mt.home)), bamToken, "token bị đụng");
    assert.equal(dong.join("\n").split("\n").filter((l) => l.includes("thu hồi")).length, 1, "đúng một dòng nhắc thu hồi");
    assert.ok(!dong.join("\n").includes(SENTINEL));
  });

  test("VH1b-AC-2 go: bootout không gỡ được job (print vẫn thấy nhãn) → thoát 1, plist còn, không báo «đã gỡ»", () => {
    const mt = moiTruong();
    const nap = new Set();
    chayCai("cai", [], mt, boChayGia({ nap }));
    assert.ok(nap.has(cai.TEN), "cai phải nạp nhãn");
    const { ma, dong } = chayCai("go", [], mt, boChayGia({ nap, bootoutHong: true }));
    assert.equal(ma, 1);
    assert.ok(existsSync(cai.duongPlist(mt.home)), "plist bị xoá dù job còn nạp");
    assert.ok(!dong.some((l) => l.startsWith("đã gỡ")), dong.join("\n"));
  });

  test("VH1b-AC-2 go --xoa-token: xoá thêm tệp token", () => {
    const mt = moiTruong();
    chayCai("cai", [], mt, boChayGia());
    const bc = boChayGia({ nap: new Set([cai.TEN]) });
    const { ma, dong } = chayCai("go", ["--xoa-token"], mt, bc);
    assert.equal(ma, 0);
    assert.ok(!existsSync(cai.duongToken(mt.home)), "token còn");
    assert.ok(existsSync(cai.duongLog(mt.root)), "log mất");
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "plist còn");
    assert.ok(!existsSync(cai.duongTrangThai(mt.root)), "tệp trạng thái còn");
    assert.deepEqual(bc.so.filter(([c]) => c === "launchctl").map(([, a]) => a[0]), ["bootout", "print"]);
    assert.equal(bc.nap.size, 0, "job còn nạp");
    assert.equal(dong.join("\n").split("\n").filter((l) => /thu hồi/.test(l)).length, 1, "đúng một dòng nhắc thu hồi");
  });

  // Bốn ca từ chối viết trước: tên ca · cách dựng · chữ phải có trong thông điệp.
  const TU_CHOI = [
    ["worktree", () => ({ mt: { ...moiTruong(), root: path.join(tam("wt"), ".claude/worktrees/x") }, bc: boChayGia() }), "worktree"],
    ["nhánh", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "feat/x" }) }), "nhánh"],
    ["nhánh chứa chữ main", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "feat/main-x" }) }), "nhánh"],
    ["nhánh tận cùng bằng main", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "zcode/zv-main" }) }), "nhánh"],
    ["nhánh bắt đầu bằng main", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "main-cu" }) }), "nhánh"],
    ["HEAD tách rời", () => ({ mt: moiTruong(), bc: boChayGia({ nhanh: "HEAD" }) }), "nhánh"],
    ["git lỗi", () => ({ mt: moiTruong(), bc: boChayGia({ gitMa: 128 }) }), "nhánh"],
    ["token vắng", () => ({ mt: moiTruong({ token: null }), bc: boChayGia() }), "token vắng"],
    ["quyền token", () => ({ mt: moiTruong({ quyen: 0o644 }), bc: boChayGia() }), "quyền token"],
    ["quyền token 0400", () => ({ mt: moiTruong({ quyen: 0o400 }), bc: boChayGia() }), "quyền token"],
    ["quyền token 0700", () => ({ mt: moiTruong({ quyen: 0o700 }), bc: boChayGia() }), "quyền token"],
  ];
  for (const [ten, dung, chu] of TU_CHOI) {
    test(`VH1b-AC-2 từ chối «${ten}»: mã khác 0, thông điệp có tên, 0 lời gọi launchctl, không plist`, () => {
      const { mt, bc } = dung();
      const { ma, dong } = chayCai("cai", [], mt, bc);
      assert.notEqual(ma, 0);
      assert.ok(dong.some((l) => l.includes(chu)), `thông điệp thiếu «${chu}»: ${dong.join(" | ")}`);
      // Mỗi ca thông điệp riêng: không nêu tên lý do của ca khác.
      for (const khac of ["worktree", "nhánh", "token vắng", "quyền token"].filter((k) => k !== chu)) {
        assert.ok(!dong.join("\n").includes(khac), `thông điệp ca «${ten}» nêu cả «${khac}»: ${dong.join(" | ")}`);
      }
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
    // Đếm DÒNG THẬT (con không chạy nên mọi đầu ra là của bọc): một lời gọi log mang \n là hai dòng.
    const dongBoc = (out) => out.trim().split("\n");
    const soDong = (mang) => mang.join("\n").split("\n").length;
    assert.equal(dongBoc(vang.out).length, 1, `token vắng: đúng một dòng log — ${vang.out}`);
    for (const quyen of [0o644, 0o640, 0o400, 0o700]) {
      const long = chayBocThat(root, { quyen });
      assert.equal(long.ma, 5, `quyền ${quyen.toString(8)}`);
      assert.equal(long.con, null, `quyền ${quyen.toString(8)}: con đã chạy`);
      assert.match(long.out, /quyền token/);
      assert.equal(dongBoc(long.out).length, 1, `quyền ${quyen.toString(8)}: đúng một dòng log — ${long.out}`);
      assert.ok(!long.out.includes(SENTINEL), `quyền ${quyen.toString(8)}: sentinel lọt`);
    }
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
    assert.equal(soDong(log), 1, `chủ khác: đúng một dòng log — ${log.join(" | ")}`);
    assert.ok(!log.join("\n").includes(SENTINEL), "sentinel lọt vào log ca chủ khác");
    // Tệp token là thư mục quyền 600: đọc lỗi EISDIR → thoát 5 một dòng log, không ném, con không chạy.
    const thuMuc = path.join(home, "la-thu-muc");
    mkdirSync(thuMuc);
    chmodSync(thuMuc, 0o600);
    const log2 = [];
    const ma2 = await chayBoc({
      tepToken: thuMuc,
      conPath: path.join(root, "scripts/canh-bao-day.mjs"),
      argv: [],
      env: { CON_RA: path.join(home, "ra2.json") },
      ghiLog: (l) => log2.push(l),
    });
    chmodSync(thuMuc, 0o700);
    assert.equal(ma2, 5);
    assert.ok(!existsSync(path.join(home, "ra2.json")), "con đã chạy");
    assert.match(log2.join("\n"), /đọc tệp token lỗi EISDIR/);
    assert.equal(soDong(log2), 1, `EISDIR: đúng một dòng log — ${log2.join(" | ")}`);
    assert.ok(!log2.join("\n").includes(SENTINEL), "sentinel lọt vào log ca EISDIR");
    // Không chạy được tiến trình con (node vắng): một dòng lỗi + dòng lượt xong, mã 1, không lộ token.
    const log3 = [];
    const ma3 = await chayBoc({
      tepToken: tep,
      conPath: path.join(root, "scripts/canh-bao-day.mjs"),
      argv: [],
      env: { CON_RA: path.join(home, "ra3.json") },
      ghiLog: (l) => log3.push(l),
      node: path.join(home, "khong-co-node"),
    });
    assert.equal(ma3, 1);
    assert.match(log3.join("\n"), /không chạy được bộ đẩy: ENOENT/);
    assert.ok(!log3.join("\n").includes(SENTINEL), "sentinel lọt vào log ca không chạy được con");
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

// ---- VH1b-AC-4: bộ xử lý gói tin của workflow (cai-xu-ly.mjs) ----
const XU_LY = path.join(HERE, "cai-xu-ly.mjs");
const { docGoiTin } = await import(pathToFileURL(path.join(HERE, "../lib/canh-bao/gui.mjs")).href);

/** Gói tin hợp lệ theo khuôn VH1; `sua` đè từng trường của client_payload (hoặc cả gói qua `goc`). */
function goiTin(sua = {}, goc = {}) {
  const khoa = sua.khoa ?? "s03";
  return {
    event_type: "canh-bao",
    client_payload: { v: 1, khoa, trang_thai: "do", nguon: null, viec: "mo", tieu_de: "S03 đứng", than: `canh-bao-khoa: ${khoa}\nnội dung`, ...sua },
    ...goc,
  };
}

/** Lọc theo `--state` như gh thật: vắng → open; all → mọi issue. */
const locState = (args) => {
  const st = args.includes("--state") ? args[args.indexOf("--state") + 1] : "open";
  return (i) => st === "all" || i.state === st;
};

/** `gh` giả giữ danh sách issue và sổ lời gọi; chỉ hiểu đúng các lệnh bộ xử lý được phép dùng. */
function ghGia(issues = []) {
  const so = [];
  let soMoi = 100;
  const gh = (args, input) => {
    so.push(args);
    const [a, b] = args;
    const co = (k) => args[args.indexOf(k) + 1];
    if (a === "label" && b === "create") return "";
    if (a === "issue" && b === "list") {
      return JSON.stringify(issues.filter(locState(args)).map(({ number, body }) => ({ number, body })));
    }
    if (a === "issue" && b === "create") {
      const it = { number: ++soMoi, title: co("--title"), body: co("--body"), state: "open", comments: [] };
      issues.push(it);
      return `https://github.com/x/y/issues/${it.number}\n`;
    }
    const it = issues.find((i) => String(i.number) === String(args[2]));
    if (a === "issue" && b === "comment") return it.comments.push(co("--body")), "";
    if (a === "issue" && b === "close") return (it.state = "closed"), "";
    throw new Error(`gh giả không hiểu: ${args.join(" ")}`);
  };
  return { gh, so, issues };
}

const issueCo = (khoa = "s03") => ({ number: 7, title: "S03 đứng", body: `canh-bao-khoa: ${khoa}\ncũ`, state: "open", comments: [] });
const loai = (so) => so.map((a) => `${a[0]} ${a[1]}`);
const L = "issue list";
const TAO = [L, "label create", "issue create"];

/** Mười luật lệch khuôn (hợp đồng AC-4), mỗi luật một gói tin. */
const LECH = [
  ["event_type khác canh-bao", goiTin({}, { event_type: "khac" })],
  ["thiếu client_payload", { event_type: "canh-bao" }],
  ["v khác 1", goiTin({ v: 2 })],
  ["khoá lệch khuôn", goiTin({ khoa: "ten-la" })],
  ["việc ngoài mo/nhac/dong", goiTin({ viec: "xoa" })],
  ["trạng thái ngoài do/hoi", goiTin({ trang_thai: "vang" })],
  ["nguồn khác null và khác Sdd", goiTin({ nguon: "chotot" })],
  ["tieu_de không phải chuỗi", goiTin({ tieu_de: 5 })],
  ["than không phải chuỗi", goiTin({ than: null })],
  ["than không mở đầu bằng dòng khoá", goiTin({ than: "nội dung\ncanh-bao-khoa: s03\nthêm" })],
];
/** Mẫu biên của các luật (không thêm luật): mỗi mẫu hai bộ đọc phải cùng từ chối, đường vào thật thoát 1. */
const goiThieu = (k) => { const g = goiTin(); delete g.client_payload[k]; return g; };
const BIEN = [
  ["khoá có đầu lạ (neo đầu)", goiTin({ khoa: "xs03" })],
  ["khoá có đuôi lạ (neo cuối)", goiTin({ khoa: "s03;y" })],
  ["khoá auth-fail ba chữ số", goiTin({ khoa: "auth-fail-S123" })],
  ["khoá job-fail chữ hoa", goiTin({ khoa: "job-fail:ABC" })],
  ["v là chuỗi \"1\"", goiTin({ v: "1" })],
  ["nguồn ba chữ số", goiTin({ nguon: "S123" })],
  ["thiếu khoá nguon", goiThieu("nguon")],
  ["nguồn có đầu lạ (neo đầu)", goiTin({ nguon: "XS01" })],
  ["nguồn có chữ thay số", goiTin({ nguon: "S1a" })],
  ["event_type có đuôi lạ", goiTin({}, { event_type: "canh-bao-x" })],
  ["khoá job-fail rỗng", goiTin({ khoa: "job-fail:" })],
  ["khoá job-fail có dấu hai chấm", goiTin({ khoa: "job-fail:a:b" })],
  ["thiếu khoá v", goiThieu("v")],
  ["thiếu khoá viec", goiThieu("viec")],
  ["thiếu khoá trang_thai", goiThieu("trang_thai")],
  ["thiếu khoá khoa", goiThieu("khoa")],
  ["than mở đầu bằng khoá dài hơn (dòng khoá phải trọn dòng)", goiTin({ than: "canh-bao-khoa: s03-nap\nnội dung" })],
];
const HOP_LE = [
  goiTin(),
  goiTin({ viec: "nhac" }),
  goiTin({ viec: "dong", trang_thai: "hoi" }),
  goiTin({ khoa: "auth-fail-S06", nguon: "S06" }),
  goiTin({ khoa: "job-fail:s03-nap", trang_thai: "do" }),
  goiTin({ khoa: "khoa-luot-hong", viec: "nhac" }),
  goiTin({ khoa: "l5b-db" }),
  goiTin({ khoa: "facts-cu", viec: "nhac" }),
  goiTin({ khoa: "model-hong", viec: "dong", trang_thai: "hoi" }),
];

describe("VH1b-AC-4 bộ xử lý workflow", async () => {
  const xl = await import(pathToFileURL(XU_LY).href);

  describe("VH1b-AC-4 việc × issue", () => {
    // Bảng thiết kế (viết trước): có issue mở → bình luận (dong: + đóng); không có → mo/nhac tạo, dong không làm gì.
    const BANG = [
      ["mo", true, [L, "issue comment"]],
      ["mo", false, TAO],
      ["nhac", true, [L, "issue comment"]],
      ["nhac", false, TAO],
      ["dong", true, [L, "issue comment", "issue close"]],
      ["dong", false, [L]],
    ];
    for (const [viec, co, mong] of BANG) {
      test(`${viec} × ${co ? "có" : "không có"} issue mở → ${mong.slice(1).join(" + ") || "không làm gì"}`, () => {
        const g = ghGia(co ? [issueCo()] : []);
        xl.xuLy(xl.docGoiTinWf(goiTin({ viec })), { gh: g.gh });
        assert.deepEqual(loai(g.so), mong);
        assert.deepEqual(g.so[0], ["issue", "list", "--label", "canh-bao", "--state", "open", "--limit", "200", "--json", "number,body"], "tra issue MỞ nhãn canh-bao");
        if (mong.includes("issue create")) {
          assert.ok(g.so.some((a) => a[0] === "label" && a[1] === "create" && a.includes("--force")), "tạo nhãn trước khi tạo issue");
          const tao = g.so.find((a) => a[1] === "create" && a[0] === "issue");
          assert.ok(tao.includes("--label") && tao[tao.indexOf("--label") + 1] === "canh-bao");
        }
        const goi = goiTin({ viec }).client_payload;
        for (const a of g.so.slice(1)) {
          const mongArgs = {
            "label create": ["label", "create", "canh-bao", "--force", "--color", "B60205", "--description", "Cảnh báo đẩy từ máy thu (VH1)"],
            "issue create": ["issue", "create", "--title", goi.tieu_de, "--body", goi.than, "--label", "canh-bao"],
            "issue comment": ["issue", "comment", "7", "--body", goi.than],
            "issue close": ["issue", "close", "7"],
          }[`${a[0]} ${a[1]}`];
          assert.deepEqual(a, mongArgs, `đối số ${a[0]} ${a[1]}`);
        }
      });
    }

    test("issue mở của khoá KHÁC không được dùng: mo tạo issue mới", () => {
      const g = ghGia([issueCo("l5b-db")]);
      xl.xuLy(xl.docGoiTinWf(goiTin()), { gh: g.gh });
      assert.deepEqual(loai(g.so), TAO);
    });

    test("issue mở của khoá có tiền tố chung không được dùng: job-fail:s03 không nhận issue job-fail:s03-nap", () => {
      const g = ghGia([issueCo("job-fail:s03-nap")]);
      xl.xuLy(xl.docGoiTinWf(goiTin({ khoa: "job-fail:s03" })), { gh: g.gh });
      assert.deepEqual(loai(g.so), TAO);
    });

    test("VH1b-AC-4 hai gói mo cùng khoá → 1 issue", () => {
      const g = ghGia([]);
      xl.xuLy(xl.docGoiTinWf(goiTin()), { gh: g.gh });
      xl.xuLy(xl.docGoiTinWf(goiTin()), { gh: g.gh });
      assert.equal(g.issues.filter((i) => i.state === "open").length, 1, "1 issue");
      assert.deepEqual(loai(g.so), [...TAO, L, "issue comment"]);
    });

    test("nhac khi issue đã đóng tay → tạo issue mới", () => {
      const g = ghGia([{ ...issueCo(), state: "closed" }]);
      xl.xuLy(xl.docGoiTinWf(goiTin({ viec: "nhac" })), { gh: g.gh });
      assert.deepEqual(loai(g.so), TAO);
      assert.equal(g.issues[0].comments.length, 0, "không bình luận vào issue đã đóng");
    });

    test("chiều đỏ VH1b-AC-4: bản chép bỏ tra issue mở thì ca hai gói gọi «1 issue»", () => {
      const goc = readFileSync(XU_LY, "utf8");
      const tep = path.join(tam("xl-do"), "xu-ly.mjs");
      writeFileSync(tep, goc.replace("const so = timIssue(", "const so = null && timIssue("));
      assert.notEqual(readFileSync(tep, "utf8"), goc, "bản chép phải đổi được");
      const r = spawnSync(process.execPath, ["--input-type=module", "-e", `
        const xl = await import(${JSON.stringify(pathToFileURL(tep).href)});
        const issues = []; let n = 0;
        const gh = (a) => { if (a[1] === "list") { const st = a.includes("--state") ? a[a.indexOf("--state") + 1] : "open"; return JSON.stringify(issues.filter(i => st === "all" || i.state === st)); }
          if (a[0] === "issue" && a[1] === "create") { issues.push({ number: ++n, body: a[a.indexOf("--body") + 1], state: "open" }); } return ""; };
        const g = ${JSON.stringify(goiTin())};
        xl.xuLy(xl.docGoiTinWf(g), { gh }); xl.xuLy(xl.docGoiTinWf(g), { gh });
        if (issues.length !== 1) { console.error("đỏ: cần 1 issue, thấy " + issues.length); process.exit(1); }`], { encoding: "utf8" });
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /1 issue/);
    });
  });

  describe("VH1b-AC-4 gói lệch khuôn", () => {
    for (const [ten, g] of LECH) {
      test(`VH1b-AC-4 lệch khuôn: ${ten}`, () => {
        const dir = tam("xl-lech");
        const ev = path.join(dir, "event.json");
        const ghSo = path.join(dir, "gh-so.txt");
        writeFileSync(ev, JSON.stringify({ action: g.event_type, ...g }));
        const ghBin = path.join(dir, "gh");
        writeFileSync(ghBin, `#!/bin/sh\necho "$@" >> ${JSON.stringify(ghSo)}\n`);
        chmodSync(ghBin, 0o755);
        const r = spawnSync(process.execPath, [XU_LY], {
          encoding: "utf8",
          env: { PATH: `${dir}:/usr/bin:/bin`, GITHUB_EVENT_PATH: ev, GITHUB_REPOSITORY: "x/y", GITHUB_EVENT_NAME: "repository_dispatch" },
        });
        assert.equal(r.status, 1, r.stderr);
        assert.equal(existsSync(ghSo), false, "0 lời gọi gh");
      });
    }

    /** Chạy cai-xu-ly.mjs như workflow: sự kiện repository_dispatch thật mang loại ở `action`; gh giả ghi sổ. */
    const chayDuongVao = (suKien) => {
      const dir = tam("xl-vao");
      const ev = path.join(dir, "event.json");
      const ghSo = path.join(dir, "gh-so.txt");
      writeFileSync(ev, JSON.stringify(suKien));
      writeFileSync(path.join(dir, "gh"), `#!/bin/sh\nr=""; p=""; for a in "$@"; do [ "$p" = "-R" ] && r="$a"; p="$a"; done\necho "$1 $2 -R $r" >> ${JSON.stringify(ghSo)}\ncase "$1 $2" in\n  "issue list") echo "[]" ;;\n  "issue create") echo "https://github.com/x/y/issues/1" ;;\nesac\n`);
      chmodSync(path.join(dir, "gh"), 0o755);
      const r = spawnSync(process.execPath, [XU_LY], {
        encoding: "utf8",
        env: { PATH: `${dir}:/usr/bin:/bin`, GITHUB_EVENT_PATH: ev, GITHUB_REPOSITORY: "x/y", GITHUB_EVENT_NAME: "repository_dispatch" },
      });
      return { ...r, so: existsSync(ghSo) ? readFileSync(ghSo, "utf8").trim().split("\n") : [] };
    };

    test("VH1b-AC-4 đường vào thật: sự kiện repository_dispatch hợp lệ (loại ở action) → tạo issue ở đúng kho", () => {
      const r = chayDuongVao({ action: "canh-bao", client_payload: goiTin().client_payload });
      assert.equal(r.status, 0, r.stderr);
      assert.deepEqual(r.so.map((l) => l.split(" ").slice(0, 2).join(" ")), TAO);
      assert.ok(r.so.every((l) => l.endsWith("-R x/y")), r.so.join(" | "));
    });

    for (const [ten, g] of BIEN) {
      test(`VH1b-AC-4 biên luật: ${ten} → đường vào thoát 1, 0 lời gọi gh`, () => {
        const r = chayDuongVao({ action: g.event_type, client_payload: g.client_payload });
        assert.equal(r.status, 1, r.stderr);
        assert.deepEqual(r.so, []);
      });
    }

    test("VH1b-AC-4 docGoiTin và bộ đọc workflow cùng kết quả từng ca", () => {
      const ket = (f, g) => {
        try {
          return { ok: f(structuredClone(g)) };
        } catch (e) {
          return `ném: ${e.message}`; // so cả câu lỗi: luật nào bắt gói thì hai bộ đọc phải cùng nêu luật ấy
        }
      };
      for (const [ten, g] of LECH) assert.deepEqual(ket(xl.docGoiTinWf, g), ket(docGoiTin, g), ten);
      for (const g of HOP_LE) {
        assert.ok(!String(ket(docGoiTin, g)).startsWith("ném"), JSON.stringify(g.client_payload));
        assert.deepEqual(ket(xl.docGoiTinWf, g), ket(docGoiTin, g));
      }
      for (const [ten, g] of [...LECH, ...BIEN]) assert.match(String(ket(docGoiTin, g)), /^ném: goi-tin: /, ten);
      for (const [ten, g] of BIEN) assert.deepEqual(ket(xl.docGoiTinWf, g), ket(docGoiTin, g), ten);
    });
  });
});

// ---- VH1b-AC-5: workflow quyền tối thiểu + xuat-workflow ----
const WF = path.join(HERE, "cai-workflow.yml");
const REPO = path.resolve(HERE, "../..");
const YAML = (await import(pathToFileURL(path.join(REPO, "pipeline/node_modules/yaml/dist/index.js")).href)).default;

/** Kiểm một workflow; trả danh sách lỗi (rỗng = đạt). */
function soatWorkflow(van) {
  const wf = YAML.parse(van);
  const loi = [];
  const on = wf.on ?? wf[true];
  const kich = Object.keys(on ?? {});
  if (kich.length !== 1 || kich[0] !== "repository_dispatch") loi.push(`kích: ${kich.join(",")}`);
  const loai = on?.repository_dispatch?.types;
  if (!Array.isArray(loai) || loai.length !== 1 || loai[0] !== "canh-bao") loi.push(`loại: ${JSON.stringify(loai)}`);
  const quyen = wf.permissions ?? {};
  for (const [k, v] of Object.entries(quyen)) {
    const mong = { issues: "write", contents: "read" }[k];
    if (mong !== v) loi.push(`quyền ${k}: ${v}`);
  }
  if (quyen.issues !== "write" || quyen.contents !== "read") loi.push("quyền thiếu issues: write / contents: read");
  for (const [ten, job] of Object.entries(wf.jobs ?? {})) if (job.permissions) loi.push(`job ${ten} tự khai permissions`);
  const conc = typeof wf.concurrency === "string" ? wf.concurrency : wf.concurrency?.group;
  if (conc !== "canh-bao-${{ github.event.client_payload.khoa }}") loi.push(`concurrency: ${conc}`);
  if (wf.concurrency?.["cancel-in-progress"] !== false) loi.push("concurrency: cancel-in-progress phải là false");
  const moiSecret = van.match(/\bsecrets\b/g)?.length ?? 0;
  const secretDung = van.match(/\bsecrets\.GITHUB_TOKEN\b/g)?.length ?? 0;
  if (moiSecret !== secretDung) loi.push(`secrets ngoài GITHUB_TOKEN: ${moiSecret - secretDung} chỗ`);
  if (/pull_request_target|workflow_dispatch/.test(van)) loi.push("kích ngoài repository_dispatch");
  return loi;
}

describe("VH1b-AC-5 workflow quyền tối thiểu", () => {
  test("VH1b-AC-5 kích chỉ repository_dispatch canh-bao, permissions issues:write contents:read, concurrency theo khoá, không secret lạ", () => {
    assert.deepEqual(soatWorkflow(readFileSync(WF, "utf8")), []);
  });

  test("workflow chạy đúng bộ xử lý đã chép, GH_TOKEN từ secrets.GITHUB_TOKEN", () => {
    const wf = YAML.parse(readFileSync(WF, "utf8"));
    const buoc = Object.values(wf.jobs).flatMap((j) => j.steps);
    const chay = buoc.find((b) => /node \.github\/canh-bao\/xu-ly\.mjs/.test(b.run ?? ""));
    assert.ok(chay, "có bước chạy xu-ly.mjs");
    assert.equal(chay.env?.GH_TOKEN, "${{ secrets.GITHUB_TOKEN }}");
  });

  test("chiều đỏ VH1b-AC-5: contents: write thì ca đỏ gọi tên quyền", () => {
    const loi = soatWorkflow(readFileSync(WF, "utf8").replace(/contents: read/, "contents: write"));
    assert.ok(loi.some((l) => /contents/.test(l)), loi.join("; "));
  });

  test("VH1b-AC-5 xuat-workflow chép đúng hai tệp cùng băm, không gọi git", () => {
    const dich = tam("xuat");
    const so = [];
    const boChay = (lenh, args) => (so.push([lenh, ...args]), { status: 0, stdout: "", stderr: "" });
    const dong = [];
    const ma = cai.chay("xuat-workflow", ["--dich", dich], { boChay, ghi: (l) => dong.push(l) });
    assert.equal(ma, 0, dong.join("\n"));
    const wfDich = path.join(dich, ".github/workflows/canh-bao.yml");
    const xlDich = path.join(dich, ".github/canh-bao/xu-ly.mjs");
    assert.equal(bam(wfDich), bam(WF));
    assert.equal(bam(xlDich), bam(XU_LY));
    assert.equal(so.filter((s) => s[0] === "git").length, 0, "không gọi git");
    const moiTep = readdirSync(dich, { recursive: true }).filter((f) => statSync(path.join(dich, f)).isFile()).sort();
    assert.deepEqual(moiTep, [".github/canh-bao/xu-ly.mjs", ".github/workflows/canh-bao.yml"], "đúng hai tệp ở đích");
  });

  test("VH1b-AC-5 xuat-workflow chạy thật: không tiến trình git nào (git giả trên PATH ghi sổ)", () => {
    const dich = tam("xuat2");
    const gitThat = (...a) => spawnSync("git", ["-C", dich, ...a], { encoding: "utf8" });
    assert.equal(gitThat("init", "-q").status, 0);
    const bin = tam("gitgia");
    const so = path.join(bin, "so.txt");
    writeFileSync(path.join(bin, "git"), `#!/bin/sh\necho "$@" >> "${so}"\n`);
    chmodSync(path.join(bin, "git"), 0o755);
    // GIT_TRACE: mọi tiến trình git (cả gọi bằng đường tuyệt đối, cả lệnh chỉ đọc) ghi một dòng vào tệp vết.
    const vet = path.join(bin, "git-trace.txt");
    const r = spawnSync(process.execPath, [CAI, "xuat-workflow", "--dich", dich], {
      encoding: "utf8",
      env: { PATH: `${bin}:${process.env.PATH}`, HOME: tam("xuathome"), GIT_TRACE: vet },
    });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
    assert.ok(!existsSync(so), `đã gọi git: ${existsSync(so) ? readFileSync(so, "utf8") : ""}`);
    assert.ok(!existsSync(vet) || readFileSync(vet, "utf8").trim() === "", `đã chạy git (GIT_TRACE): ${existsSync(vet) ? readFileSync(vet, "utf8") : ""}`);
    // Lời gọi git đi vòng (đường tuyệt đối) cũng phải không để lại dấu: chỉ mục rỗng, không commit, hai tệp chưa theo dõi.
    assert.equal(gitThat("diff", "--cached", "--name-only").stdout.trim(), "", "đã git add");
    assert.notEqual(gitThat("rev-parse", "--verify", "-q", "HEAD").status, 0, "đã commit");
    assert.deepEqual(gitThat("status", "--porcelain", "-uall").stdout.trim().split("\n").sort(), ["?? .github/canh-bao/xu-ly.mjs", "?? .github/workflows/canh-bao.yml"]);
  });

  test("xuat-workflow thiếu --dich → thoát 2", () => {
    assert.equal(cai.chay("xuat-workflow", [], { boChay: () => ({ status: 0 }), ghi: () => {} }), 2);
  });
});

// ---- VH1b-AC-6: diễn tập đầu-cuối trong giả lập ----
// Gốc kho tạm chép bộ đẩy VH1 thật; HOME tạm; đồng hồ giả qua --gio-gia; `gh` giả nối dispatch vào cai-xu-ly.mjs.
// DATABASE_URL trỏ cổng chết và gốc tạm không có app/ → bộ đẩy không mở được pg, không chạm DB nào.
const GH_E2E = `#!/usr/bin/env node
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const D = process.env.E2E_DIR;
const ISS = path.join(D, "issues.json");
const doc = () => (existsSync(ISS) ? JSON.parse(readFileSync(ISS, "utf8")) : []);
const a = process.argv.slice(2);
appendFileSync(path.join(D, "gh.log"), a.slice(0, 2).join(" ") + "\\n");
let stdin = "";
try { stdin = readFileSync(0, "utf8"); } catch {}
const locState = (args) => { const st = args.includes("--state") ? args[args.indexOf("--state") + 1] : "open"; return (i) => st === "all" || i.state === st; };
const ds = (issues, args) => JSON.stringify(issues.filter(locState(args)).map(({ number, body }) => ({ number, body })));
if (a[0] === "repo" && a[1] === "view") { console.log("true"); process.exit(0); }
if (a[0] === "issue" && a[1] === "list") { process.stdout.write(ds(doc(), a)); process.exit(0); }
if (a[0] === "api" && /dispatches$/.test(a[1])) {
  const xl = await import(pathToFileURL(path.join(process.env.E2E_GOC, "scripts/canh-bao-day/cai-xu-ly.mjs")).href);
  const issues = doc();
  const co = (args, k) => args[args.indexOf(k) + 1];
  const gh = (args) => {
    if (args[0] === "label") return "";
    if (args[1] === "list") return ds(issues, args);
    if (args[1] === "create") { issues.push({ number: issues.length + 1, body: co(args, "--body"), state: "open", luc: process.env.E2E_GIO }); return "u\\n"; }
    const it = issues.find((i) => String(i.number) === args[2]);
    if (args[1] === "comment") return "";
    if (args[1] === "close") { it.state = "closed"; it.dongLuc = process.env.E2E_GIO; return ""; }
    throw new Error("lệnh lạ " + args.join(" "));
  };
  xl.xuLy(xl.docGoiTinWf(JSON.parse(stdin)), { gh });
  writeFileSync(ISS, JSON.stringify(issues));
  process.exit(0);
}
process.stderr.write("gh e2e: lệnh lạ " + a.join(" ")); process.exit(9);
`;

/** Dòng heartbeat lấy từ fixture của scripts/canh-bao-day.test.mjs (không tự dựng khuôn); thay giờ. */
const FIXTURE_VH1 = readFileSync(path.join(REPO, "scripts/canh-bao-day.test.mjs"), "utf8");
const MAU_DOWN = FIXTURE_VH1.match(/"(\d{4}-\d{2}-\d{2}T[\d:.]+Z)( heartbeat zalouser DOWN [^"\\]*)\\n"/);
const MAU_UP = FIXTURE_VH1.match(/`(\d{4}-\d{2}-\d{2}T[\d:.]+Z)( heartbeat zalouser up accs=1\/1) /);
const dongHb = (mau, gio) => `${gio.toISOString()}${mau[2]}\n`;

/** Dựng gốc kho tạm có bộ đẩy VH1 thật + bộ cài VH1b. */
function gocE2E() {
  const goc = tam("e2e-goc");
  for (const p of ["scripts/canh-bao-day.mjs", "scripts/lib/canh-bao", "scripts/lib/tier-a-source-names.mjs", "scripts/canh-bao-day",
    "pipeline/lib/tier-a-guard.mjs", "pipeline/lib/mask-source-names.mjs", "pipeline/lib/ai-calls.mjs", "db/migrations"]) {
    cpSync(path.join(REPO, p), path.join(goc, p), { recursive: true });
  }
  mkdirSync(path.join(goc, "state"), { recursive: true });
  mkdirSync(path.join(goc, "pipeline/logs"), { recursive: true });
  return goc;
}

/**
 * Diễn tập bốn bước. `suaPlist(văn)` cho chiều đỏ. Trả số đo; không khẳng định (để ca đỏ gọi được bienMo).
 */
function dienTap({ suaPlist = (v) => v } = {}) {
  const goc = gocE2E();
  const home = tam("e2e-home");
  const d = tam("e2e-d");
  writeFileSync(path.join(d, "gh"), GH_E2E);
  chmodSync(path.join(d, "gh"), 0o755);
  mkdirSync(path.dirname(cai.duongToken(home)), { recursive: true });
  writeFileSync(cai.duongToken(home), `${SENTINEL}\n`);
  chmodSync(cai.duongToken(home), 0o600);
  const hb = path.join(home, ".openclaw/logs/oneinvest-zalo-pipe.log");
  mkdirSync(path.dirname(hb), { recursive: true });

  // (1) cài — launchctl/plutil/git giả; plist thật ghi vào HOME tạm.
  const bc = boChayGia();
  const boChay = bc.boChay;
  const dongCai = [];
  assert.equal(cai.chay("cai", [], { root: goc, home, node: process.execPath, uid: 501, boChay, ghi: (l) => dongCai.push(l) }), 0, dongCai.join("\n"));
  const plist = cai.duongPlist(home);
  writeFileSync(plist, suaPlist(readFileSync(plist, "utf8")));
  const nhip = Number(readFileSync(plist, "utf8").match(/<key>StartInterval<\/key>\s*<integer>(\d+)<\/integer>/)[1]);
  const tepToken = readFileSync(plist, "utf8").match(/<key>CANH_BAO_TOKEN_TEP<\/key>\s*<string>([^<]+)<\/string>/)[1];
  const boc = readFileSync(plist, "utf8").match(/<string>([^<]*cai-boc\.mjs)<\/string>/)[1];

  const pathPlist = readFileSync(plist, "utf8").match(/<key>PATH<\/key>\s*<string>([^<]+)<\/string>/)[1];
  // Môi trường của lượt = EnvironmentVariables của plist (như launchd), thêm thư mục gh giả ở đầu PATH.
  const env = { PATH: `${d}:${pathPlist}`, HOME: home, CANH_BAO_TOKEN_TEP: tepToken, DATABASE_URL: "postgres://127.0.0.1:1/x", E2E_DIR: d, E2E_GOC: goc };
  const issues = () => (existsSync(path.join(d, "issues.json")) ? JSON.parse(readFileSync(path.join(d, "issues.json"), "utf8")) : []);
  const luot = (gio) => {
    const r = spawnSync(process.execPath, [boc, "--gio-gia", gio.toISOString(), "--goc", goc, "--home", home], {
      encoding: "utf8", env: { ...env, E2E_GIO: gio.toISOString() }, timeout: 60_000,
    });
    appendFileSync(cai.duongLog(goc), `${r.stdout}${r.stderr}`); // launchd ghi stdout/stderr vào log của plist
    return r;
  };

  // (2) lượt xanh: heartbeat up, không điều kiện nào.
  const t0 = new Date("2026-11-13T03:00:00Z"); // 10:00 giờ VN — ngưỡng ngày
  writeFileSync(hb, dongHb(MAU_UP, new Date(t0.getTime() - 60_000)));
  const xanh = luot(t0);
  const logXanh = readFileSync(cai.duongLog(goc), "utf8");
  const goiXanh = (existsSync(path.join(d, "gh.log")) ? readFileSync(path.join(d, "gh.log"), "utf8") : "").split("\n").filter((l) => l.startsWith("api ")).length;

  // (3) cấy chuỗi DOWN s03, lượt theo nhịp đọc từ plist tới khi issue mở (trần 3 giờ giả).
  const cay = new Date(t0.getTime() + 60_000);
  appendFileSync(hb, dongHb(MAU_DOWN, cay));
  let gio = t0;
  const maLuot = [xanh.status];
  while (!issues().some((i) => i.state === "open") && gio - cay < 3 * 3600_000) {
    gio = new Date(gio.getTime() + nhip * 1000);
    appendFileSync(hb, dongHb(MAU_DOWN, new Date(gio.getTime() - 1000)));
    maLuot.push(luot(gio).status);
  }
  const mo = issues().find((i) => i.state === "open");
  const phut = mo ? (new Date(mo.luc) - cay) / 60_000 : Infinity;

  // (4) hồi: heartbeat up, đếm lượt tới khi đóng (trần 6 lượt).
  let luotHoi = 0;
  while (mo && issues().some((i) => i.state === "open") && luotHoi < 6) {
    gio = new Date(gio.getTime() + nhip * 1000);
    appendFileSync(hb, dongHb(MAU_UP, new Date(gio.getTime() - 1000)));
    maLuot.push(luot(gio).status);
    luotHoi++;
  }

  const dongGo = [];
  const maGo = cai.chay("go", [], { root: goc, home, uid: 501, boChay, ghi: (l) => dongGo.push(l) });
  const napSauCai = dongCai.length > 0 && bc.so.some(([l, a]) => l === "launchctl" && a[0] === "bootstrap");
  return { nhip, phut, xanh, goiXanh, logXanh, napSauCai, napSauGo: [...bc.nap], goiBootout: bc.so.filter(([l, a]) => l === "launchctl" && a[0] === "bootout").length, issues: issues(), luotHoi, maLuot, maGo, sachGo: !existsSync(plist) && !existsSync(cai.duongTrangThai(goc)), log: readFileSync(cai.duongLog(goc), "utf8") };
}

/** Biên của ô cơ hội: issue mở ≤ 35′ sau khi cấy. */
function bienMo(kq) {
  if (!(kq.phut <= 35)) throw new Error(`issue mở sau ${kq.phut}′ (StartInterval=${kq.nhip}) — quá biên 35′`);
}

describe("VH1b-AC-6 diễn tập đầu-cuối", { skip: !coPlutil && "không có /usr/bin/plutil (chỉ macOS)" }, () => {
  test("VH1b-AC-6 diễn tập: lượt xanh 0 gói tin, 1 issue mở ≤ 35′ sau cấy, đóng sau hai lượt hồi, go sạch", () => {
    assert.ok(MAU_DOWN && MAU_UP, "không rút được dòng heartbeat mẫu từ fixture VH1");
    const kq = dienTap();
    console.log(`StartInterval=${kq.nhip} phut=${kq.phut}`);
    assert.equal(kq.nhip, 300);
    assert.equal(kq.xanh.status, 0, kq.xanh.stderr);
    assert.equal(kq.goiXanh, 0, "lượt xanh không gửi gói nào");
    assert.match(kq.logXanh, /canh-bao-boc: lượt xong mã 0/, "lượt xanh ghi một dòng log của chính nó");
    assert.ok(!kq.log.includes(SENTINEL), "token không lọt vào log");
    assert.deepEqual(kq.maLuot.filter((m) => m !== 0), [], `mọi lượt thoát 0: ${kq.maLuot}`);
    bienMo(kq);
    assert.equal(kq.issues.length, 1, "đúng 1 issue");
    assert.equal(kq.issues[0].state, "closed", "issue đóng sau hồi");
    assert.equal(kq.luotHoi, 2, "đóng sau đúng hai lượt hồi");
    assert.equal(kq.maGo, 0);
    assert.ok(kq.sachGo, "gỡ sạch plist và trạng thái");
    assert.ok(kq.napSauCai, "cai đã nạp job vào launchctl giả");
    assert.deepEqual(kq.napSauGo, [], "sau go sổ launchctl giả còn nhãn");
  });

  test("chiều đỏ VH1b-AC-6: StartInterval 3600 thì > 35′, ca đỏ gọi «35′»", () => {
    const kq = dienTap({ suaPlist: (v) => v.replace(/<integer>300<\/integer>/, "<integer>3600</integer>") });
    assert.equal(kq.nhip, 3600);
    assert.ok(Number.isFinite(kq.phut) && kq.phut > 35, `chiều đỏ phải có issue mở, và mở sau 35′: phut=${kq.phut}`);
    assert.throws(() => bienMo(kq), /35′/);
  });
});
