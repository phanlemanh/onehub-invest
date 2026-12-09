// node-on-dinh.test.mjs — VH15 canh-bao-day-node-on-dinh: bộ cài lấy node như `command -v node`, từ chối đường mang số phiên
// bản, `kiem` xem node của plist đã cài. Cây node tạm như máy thu: node-v1.0.0, node-v2.0.0 là tệp sh bọc node thật,
// local/node → node-v1.0.0, local/bin/node → ../node/bin/node. HOME và gốc kho tạm; git, launchctl, plutil đi qua bộ chạy GIẢ.
// Không chạm ~/Library/LaunchAgents thật, không gọi launchctl thật, không DB, không mạng. Ca «VH15-AC-n» ↔ evals.yaml E1–E5.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CAI = path.join(HERE, "cai.mjs");
const cai = await import(pathToFileURL(CAI).href);
const tam = (ten) => mkdtempSync(path.join(realpathSync(tmpdir()), `vh15-${ten}-`));
const coPlutil = existsSync("/usr/bin/plutil");

/** Tệp sh bọc node thật, 0755 — đứng thay một bản node cài theo phiên bản. */
function nodeGia(duong) {
  mkdirSync(path.dirname(duong), { recursive: true });
  writeFileSync(duong, `#!/bin/sh\nexec "${process.execPath}" "$@"\n`);
  chmodSync(duong, 0o755);
  return duong;
}

/** Cây node như máy thu. `node` là đường ổn định (chưa giải), `bin` thư mục của nó. */
function cayNode() {
  const goc = tam("cay");
  nodeGia(path.join(goc, "node-v1.0.0/bin/node"));
  nodeGia(path.join(goc, "node-v2.0.0/bin/node"));
  mkdirSync(path.join(goc, "local/bin"), { recursive: true });
  symlinkSync("../node-v1.0.0", path.join(goc, "local/node"));
  symlinkSync("../node/bin/node", path.join(goc, "local/bin/node"));
  return {
    goc,
    bin: path.join(goc, "local/bin"),
    node: path.join(goc, "local/bin/node"),
    /** Nâng node như người vận hành làm: đổi symlink sang bản mới rồi xoá hẳn bản cũ. */
    nang() {
      unlinkSync(path.join(goc, "local/node"));
      symlinkSync("../node-v2.0.0", path.join(goc, "local/node"));
      rmSync(path.join(goc, "node-v1.0.0"), { recursive: true, force: true });
    },
  };
}

/** Gốc kho tạm (không trong .claude/worktrees) có cai-boc.mjs giả chỉ nối một dòng log; HOME tạm có token giả 0600. */
function moiTruong() {
  const root = tam("root");
  const home = tam("home");
  const boc = path.join(root, "scripts/canh-bao-day/cai-boc.mjs");
  mkdirSync(path.dirname(boc), { recursive: true });
  writeFileSync(
    boc,
    `import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const log = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../pipeline/logs/canh-bao-day.log");
mkdirSync(path.dirname(log), { recursive: true });
appendFileSync(log, "luot " + new Date().toISOString() + "\\n");
`,
  );
  mkdirSync(path.dirname(cai.duongToken(home)), { recursive: true });
  writeFileSync(cai.duongToken(home), "token-gia-vh15\n");
  chmodSync(cai.duongToken(home), 0o600);
  return { root, home, uid: 501 };
}

/** Bộ chạy giả: git ở main, launchctl print báo đã nạp, plutil -lint thật khi có. Ghi sổ mọi lời gọi. */
function boChayGia() {
  const so = [];
  const boChay = (cmd, args) => {
    so.push([cmd, args]);
    if (cmd === "git") return { status: 0, stdout: "main\n" };
    if (cmd === "plutil" && coPlutil) {
      const r = spawnSync("/usr/bin/plutil", args, { encoding: "utf8" });
      return { status: r.status, stdout: r.stdout ?? "" };
    }
    return { status: 0, stdout: "" };
  };
  return { boChay, so };
}

function chayCai(lenh, argv, mt, { pathEnv, boChay = boChayGia().boChay } = {}) {
  const dong = [];
  const ma = cai.chay(lenh, argv, { ...mt, pathEnv, boChay, ghi: (l) => dong.push(l) });
  return { ma, dong, chu: dong.join("\n") };
}

const boThoat = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Đọc plist do vePlist sinh: ProgramArguments, WorkingDirectory, PATH, CANH_BAO_TOKEN_TEP. */
function docPlist(xml) {
  const mang = /<key>ProgramArguments<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(xml)?.[1] ?? "";
  const chuoiSau = (khoa) => {
    const m = new RegExp(`<key>${khoa}</key>\\s*<string>([^<]*)</string>`).exec(xml);
    return m ? boThoat(m[1]) : undefined;
  };
  return {
    ProgramArguments: [...mang.matchAll(/<string>([^<]*)<\/string>/g)].map((m) => boThoat(m[1])),
    WorkingDirectory: chuoiSau("WorkingDirectory"),
    PATH: chuoiSau("PATH"),
    CANH_BAO_TOKEN_TEP: chuoiSau("CANH_BAO_TOKEN_TEP"),
  };
}

/** Phép soát dùng chung của AC-1: mọi đoạn của ProgramArguments[0] và PATH không mang số phiên bản. */
function loiPhienBan(xml) {
  const p = docPlist(xml);
  const loi = [];
  for (const [ten, gt] of [["ProgramArguments[0]", p.ProgramArguments[0]], ["PATH", p.PATH]]) {
    const doan = String(gt).split(/[/:]/).find((d) => cai.MAU_PHIEN_BAN.test(d));
    if (doan) loi.push(`${ten} «${gt}» mang số phiên bản (đoạn «${doan}»)`);
  }
  return loi;
}

// Câu chẩn đoán. Probe cay-node (AC-6) chỉ tính một vế là «đỏ gọi tên» khi khối lỗi có dòng mang dấu DO khớp khuôn RIÊNG của vế
// ấy. Dòng DO chỉ dựng từ đầu ra của mã đang thử — plist do cai.mjs ghi hay in, câu cai.mjs tự in, dòng kiem in — không từ chữ
// assert, regex, câu mong đợi (vòng 1), cũng không từ plist hay đường --node do chính test dựng (vòng 2).
const DO = "VH15-DO:";
const chanDoan = (...cau) => cau.filter(Boolean).join("\n");
const chanDoanPlist = (xml) => {
  const loi = xml ? loiPhienBan(xml) : [];
  return loi.length ? `${DO} ${loi.join("; ")}` : "";
};
const chanDoanNode = (node) => (node && !cai.chayDuoc(node) ? `${DO} node «${node}» không chạy được` : "");
/** Dòng cai.mjs tự in có gọi tên lỗi (câu từ chối, dòng node của kiem), nhấc lên với dấu DO. */
const chanDoanCai = (chu) =>
  String(chu)
    .split("\n")
    .filter((l) => /số phiên bản|không chạy được/.test(l))
    .map((l) => `${DO} cai.mjs in «${l}»`)
    .join("\n");
const plistTrenDia = (mt) => (existsSync(cai.duongPlist(mt.home)) ? readFileSync(cai.duongPlist(mt.home), "utf8") : "");
/** Chẩn đoán trên plist cai.mjs đã ghi ra đĩa: đường mang số phiên bản, node không chạy được. Chỉ dùng khi plist do cai ghi. */
const chanDoanDia = (mt) => {
  const xml = plistTrenDia(mt);
  return xml ? chanDoan(chanDoanPlist(xml), chanDoanNode(docPlist(xml).ProgramArguments[0])) : "";
};

/** ve/cai không từ chối: thoát khác 2 VÀ plist nó sinh trỏ đường mang số phiên bản. */
function chanDoanKhongTuChoi(lenh, ma, xml) {
  if (ma === 2 || !xml) return "";
  const n = docPlist(xml).ProgramArguments[0];
  return String(n).split("/").some((d) => cai.MAU_PHIEN_BAN.test(d)) ? `${DO} ${lenh} không từ chối: thoát ${ma}, ProgramArguments[0] «${n}» mang số phiên bản` : "";
}

/** kiem im về node: dòng kiem in không có «node:» hay «plist: vắng», trong khi node của plist hỏng hay mang số phiên bản. */
function chanDoanKiem(dong, xml) {
  if (!xml || dong.some((l) => l.startsWith("node: ") || l === "plist: vắng")) return "";
  const n = docPlist(xml).ProgramArguments[0];
  const tinh = [!cai.chayDuoc(n) && "không chạy được", String(n).split("/").some((d) => cai.MAU_PHIEN_BAN.test(d)) && "mang số phiên bản"].filter(Boolean);
  return tinh.length ? `${DO} kiem im về node: không dòng «node:» nào, ProgramArguments[0] «${n}» ${tinh.join(", ")}` : "";
}

/** Chạy job đúng như launchd: ProgramArguments dưới EnvironmentVariables.PATH, trong WorkingDirectory. */
function chayNhuLaunchd(xml) {
  const p = docPlist(xml);
  const r = spawnSync(p.ProgramArguments[0], p.ProgramArguments.slice(1), {
    cwd: p.WorkingDirectory,
    encoding: "utf8",
    env: { PATH: p.PATH, CANH_BAO_TOKEN_TEP: p.CANH_BAO_TOKEN_TEP },
  });
  return { ma: r.error ? `${r.error.code ?? "lỗi"}` : r.status, loi: r.error?.message ?? r.stderr };
}

const soDongLog = (root) => (existsSync(cai.duongLog(root)) ? readFileSync(cai.duongLog(root), "utf8").trimEnd().split("\n").filter(Boolean).length : 0);

describe("VH15-AC-1 node lấy như command -v node", () => {
  test("VH15-AC-1 ve: ProgramArguments[0] = <tạm>/local/bin/node, PATH mở đầu <tạm>/local/bin", () => {
    const cay = cayNode();
    const home = tam("vehome");
    const r = spawnSync(process.execPath, [CAI, "ve"], { encoding: "utf8", cwd: home, env: { PATH: `${cay.bin}:/usr/bin:/bin`, HOME: home } });
    assert.equal(r.status, 0, chanDoan(chanDoanCai(`${r.stdout}${r.stderr}`), `ve thoát ${r.status}: ${r.stdout}${r.stderr}`));
    const cd = chanDoanPlist(r.stdout);
    assert.ok(!cd, cd);
    const p = docPlist(r.stdout);
    assert.equal(p.ProgramArguments[0], cay.node, "ProgramArguments[0] phải là đường chưa giải trên PATH");
    assert.equal(p.PATH.split(":")[0], cay.bin, "PATH của plist phải mở đầu bằng thư mục chưa giải");
  });

  test("VH15-AC-1 cai: plist trên đĩa cùng hai giá trị", () => {
    const cay = cayNode();
    const mt = moiTruong();
    const { ma, chu } = chayCai("cai", [], mt, { pathEnv: `${cay.bin}:/usr/bin:/bin` });
    assert.equal(ma, 0, chanDoan(chanDoanCai(chu), `cai thoát ${ma}: ${chu}`));
    const xml = readFileSync(cai.duongPlist(mt.home), "utf8");
    const cd = chanDoanPlist(xml);
    assert.ok(!cd, cd);
    const p = docPlist(xml);
    assert.equal(p.ProgramArguments[0], cay.node, "ProgramArguments[0] phải là đường chưa giải");
    assert.equal(p.PATH.split(":")[0], cay.bin, "PATH phải mở đầu bằng thư mục chưa giải");
  });

  test("VH15-AC-1 không đoạn nào khớp mẫu số phiên bản", () => {
    const cay = cayNode();
    const mt = moiTruong();
    const ve = chayCai("ve", [], mt, { pathEnv: `${cay.bin}:/usr/bin:/bin` });
    assert.equal(ve.ma, 0, chanDoan(chanDoanCai(ve.chu), ve.chu));
    const cai2 = chayCai("cai", [], mt, { pathEnv: `${cay.bin}:/usr/bin:/bin` });
    assert.equal(cai2.ma, 0, chanDoan(chanDoanCai(cai2.chu), cai2.chu));
    for (const xml of [ve.chu, readFileSync(cai.duongPlist(mt.home), "utf8")]) {
      const p = docPlist(xml);
      for (const doan of [...p.ProgramArguments[0].split("/"), ...p.PATH.split(/[/:]/)]) {
        assert.ok(!cai.MAU_PHIEN_BAN.test(doan), `${DO} đoạn «${doan}» của plist mang số phiên bản`);
      }
    }
  });

  test("chiều đỏ VH15-AC-1: node = realpath thì ca đỏ gọi «số phiên bản»", () => {
    const cay = cayNode();
    const mt = moiTruong();
    const xml = cai.vePlist({ root: mt.root, node: realpathSync(cay.node), home: mt.home });
    const loi = loiPhienBan(xml);
    assert.equal(loi.length, 2, loi.join("; "));
    assert.ok(loi.every((l) => /số phiên bản/.test(l)), loi.join("; "));
  });
});

// Ba dạng đường mang số phiên bản: tarball, nvm, Cellar/hostedtoolcache.
const DANG = [
  ["tarball", "node-v24.21.0/bin/node"],
  ["nvm", "versions/node/v24.21.0/bin/node"],
  ["toolcache", "node/24.21.0/x64/bin/node"],
];

describe("VH15-AC-2 từ chối đường mang số phiên bản", () => {
  for (const [dang, duongTuongDoi] of DANG) {
    for (const lenh of ["ve", "cai"]) {
      test(`VH15-AC-2 ${dang} ${lenh}: thoát 2, câu gọi đường + «số phiên bản» + --node`, () => {
        const goc = tam(`dang-${dang}`);
        const node = nodeGia(path.join(goc, duongTuongDoi));
        const mt = moiTruong();
        const { ma, chu } = chayCai(lenh, [], mt, { pathEnv: `${path.dirname(node)}:/usr/bin:/bin` });
        const xml = lenh === "ve" ? (ma === 0 ? chu : "") : plistTrenDia(mt);
        assert.equal(ma, 2, chanDoan(chanDoanKhongTuChoi(lenh, ma, xml), `mong thoát 2, được ${ma}: ${chu}`));
        assert.match(chu, /số phiên bản/);
        assert.ok(chu.includes(node), `câu in thiếu đường «${node}»: ${chu}`);
        assert.match(chu, /--node/);
      });
    }
  }

  test("VH15-AC-2 cai từ chối: không tệp plist, 0 lời gọi launchctl", () => {
    for (const [dang, duongTuongDoi] of DANG) {
      const node = nodeGia(path.join(tam(`khong-plist-${dang}`), duongTuongDoi));
      const mt = moiTruong();
      const bc = boChayGia();
      const { ma, chu } = chayCai("cai", [], mt, { pathEnv: path.dirname(node), boChay: bc.boChay });
      assert.equal(ma, 2, chanDoan(chanDoanDia(mt), `${dang}: mong thoát 2, được ${ma}: ${chu}`));
      assert.ok(!existsSync(cai.duongPlist(mt.home)), `${dang}: đã ghi plist dù bị từ chối`);
      assert.equal(bc.so.filter(([c]) => c === "launchctl").length, 0, `${dang}: đã gọi launchctl dù bị từ chối`);
    }
  });

  test("VH15-AC-2 đường ổn định cùng cây: thoát 0", () => {
    for (const [dang, duongTuongDoi] of DANG) {
      const goc = tam(`on-dinh-${dang}`);
      nodeGia(path.join(goc, duongTuongDoi));
      mkdirSync(path.join(goc, "local/bin"), { recursive: true });
      symlinkSync(path.join(goc, duongTuongDoi), path.join(goc, "local/bin/node"));
      const mt = moiTruong();
      for (const lenh of ["ve", "cai"]) {
        const { ma, chu } = chayCai(lenh, [], mt, { pathEnv: path.join(goc, "local/bin") });
        assert.equal(ma, 0, `${dang} ${lenh}: ${chu}`);
      }
      assert.equal(docPlist(readFileSync(cai.duongPlist(mt.home), "utf8")).ProgramArguments[0], path.join(goc, "local/bin/node"));
    }
  });
});

describe("VH15-AC-3 cờ --node", () => {
  /** PATH không có node ổn định: chỉ một node mang số phiên bản. */
  const pathKhongOnDinh = () => path.dirname(nodeGia(path.join(tam("path-pb"), "node-v24.21.0/bin/node")));

  test("VH15-AC-3 --node ổn định", () => {
    const cay = cayNode();
    const mt = moiTruong();
    const { ma, chu } = chayCai("cai", ["--node", cay.node], mt, { pathEnv: pathKhongOnDinh() });
    assert.equal(ma, 0, chu);
    const p = docPlist(readFileSync(cai.duongPlist(mt.home), "utf8"));
    assert.equal(p.ProgramArguments[0], cay.node, "plist phải mang đúng đường cờ chỉ");
    assert.equal(p.PATH.split(":")[0], cay.bin);
  });

  test("VH15-AC-3 --node số phiên bản", () => {
    const cay = cayNode();
    const mt = moiTruong();
    const node = realpathSync(cay.node);
    const { ma, chu } = chayCai("cai", ["--node", node], mt, { pathEnv: pathKhongOnDinh() });
    assert.equal(ma, 2, chanDoan(chanDoanDia(mt), `mong thoát 2, được ${ma}: ${chu}`));
    assert.match(chu, /số phiên bản/);
    assert.ok(chu.includes(node) && /--node/.test(chu), chu);
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "đã ghi plist");
  });

  test("VH15-AC-3 --node vắng", () => {
    const mt = moiTruong();
    const node = path.join(tam("vang"), "khong-co/bin/node");
    const { ma, chu } = chayCai("cai", ["--node", node], mt, { pathEnv: pathKhongOnDinh() });
    assert.equal(ma, 2, chanDoan(chanDoanDia(mt), `mong thoát 2, được ${ma}: ${chu}`));
    assert.match(chu, /không chạy được/);
    assert.ok(chu.includes(node), chu);
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "đã ghi plist");
  });

  test("VH15-AC-3 --node không chạy được", () => {
    const mt = moiTruong();
    const node = path.join(tam("khong-x"), "bin/node");
    mkdirSync(path.dirname(node), { recursive: true });
    writeFileSync(node, "#!/bin/sh\nexit 0\n");
    chmodSync(node, 0o644);
    const { ma, chu } = chayCai("cai", ["--node", node], mt, { pathEnv: pathKhongOnDinh() });
    assert.equal(ma, 2, chanDoan(chanDoanDia(mt), `mong thoát 2, được ${ma}: ${chu}`));
    assert.match(chu, /không chạy được/);
    assert.ok(chu.includes(node), chu);
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "đã ghi plist");
  });

  test("VH15-AC-3 PATH không có node, không --node: thoát 2, «không tìm thấy node»", () => {
    const mt = moiTruong();
    for (const lenh of ["ve", "cai"]) {
      const { ma, chu } = chayCai(lenh, [], mt, { pathEnv: `${tam("rong")}:/khong-co-thu-muc` });
      assert.equal(ma, 2, `${lenh}: ${chu}`);
      assert.match(chu, /không tìm thấy node/);
    }
    assert.ok(!existsSync(cai.duongPlist(mt.home)), "đã ghi plist");
  });
});

describe("VH15-AC-4 diễn tập đổi node", () => {
  const cay = cayNode();
  const mt = moiTruong();
  let xml;

  test("VH15-AC-4 lượt một: ProgramArguments dưới PATH của plist thoát 0, log 1 dòng", () => {
    const { ma, chu } = chayCai("cai", [], mt, { pathEnv: `${cay.bin}:/usr/bin:/bin` });
    assert.equal(ma, 0, chu);
    xml = readFileSync(cai.duongPlist(mt.home), "utf8");
    const r = chayNhuLaunchd(xml);
    assert.equal(r.ma, 0, r.loi);
    assert.equal(soDongLog(mt.root), 1);
  });

  test("VH15-AC-4 đổi symlink sang node-v2.0.0, xoá node-v1.0.0: lượt hai thoát 0, log 2 dòng", () => {
    cay.nang();
    const r = chayNhuLaunchd(xml);
    assert.equal(r.ma, 0, chanDoan(chanDoanNode(docPlist(xml).ProgramArguments[0]), `lượt hai sau khi nâng node thoát ${r.ma}: ${r.loi}`));
    assert.equal(soDongLog(mt.root), 2);
    const kiem = chayCai("kiem", [], mt);
    assert.equal(kiem.ma, 0, kiem.chu);
    assert.ok(kiem.dong.includes(`node: ${cay.node} — ổn định`), kiem.chu);
  });

  test("VH15-AC-4 plist mang đường đã giải: lượt hai thoát ≠ 0, log vẫn 1 dòng", () => {
    const cay2 = cayNode();
    const mt2 = moiTruong();
    // Đối chứng đỏ: plist sinh bằng chính vePlist, chỉ khác đường node đã giải symlink (như process.execPath của VH1b).
    const xml2 = cai.vePlist({ root: mt2.root, node: realpathSync(cay2.node), home: mt2.home });
    assert.equal(chayNhuLaunchd(xml2).ma, 0, "lượt một của đối chứng phải chạy");
    assert.equal(soDongLog(mt2.root), 1);
    cay2.nang();
    const r = chayNhuLaunchd(xml2);
    assert.notEqual(r.ma, 0, "đối chứng: plist mang đường số phiên bản đã xoá mà vẫn chạy");
    assert.equal(soDongLog(mt2.root), 1);
  });
});

describe("VH15-AC-5 kiem nói thật về node", () => {
  /** Năm trạng thái, viết trước: dựng plist bằng vePlist thật, mong câu in và mã. */
  const CA = [
    ["ổn định", (cay) => ({ node: cay.node }), (n) => `node: ${n} — ổn định`, 0],
    ["vắng", (cay) => (cay.nang(), rmSync(path.join(cay.goc, "node-v2.0.0"), { recursive: true }), { node: cay.node }), (n) => `node: ${n} — HỎNG: không chạy được`, 1],
    ["số phiên bản còn tệp", (cay) => ({ node: realpathSync(cay.node) }), (n) => `node: ${n} — mang số phiên bản`, 1],
    ["số phiên bản tệp vắng", (cay) => {
      const node = realpathSync(cay.node);
      cay.nang();
      return { node };
    }, (n) => `node: ${n} — HỎNG: không chạy được`, 1],
    ["plist vắng", () => ({ node: null }), () => "plist: vắng", 1],
  ];

  for (const [ten, dung, cauMong, maMong] of CA) {
    test(`VH15-AC-5 kiem ${ten}`, () => {
      const cay = cayNode();
      const mt = moiTruong();
      // Plist sinh trước khi đổi cây (như máy thu: cài rồi mới nâng node).
      const nodeGhi = ten === "vắng" ? cay.node : ten.startsWith("số phiên bản") ? realpathSync(cay.node) : cay.node;
      if (ten !== "plist vắng") {
        mkdirSync(path.dirname(cai.duongPlist(mt.home)), { recursive: true });
        writeFileSync(cai.duongPlist(mt.home), cai.vePlist({ root: mt.root, node: nodeGhi, home: mt.home }));
      }
      const { node } = dung(cay);
      const { ma, dong, chu } = chayCai("kiem", [], mt);
      assert.ok(dong.includes(cauMong(node)), chanDoan(chanDoanKiem(dong, plistTrenDia(mt)), `thiếu dòng mong đợi của kiem: ${chu}`));
      assert.equal(ma, maMong, `kiem thoát ${ma}, mong ${maMong}: ${chu}`);
      if (maMong === 1) assert.ok(dong.some((l) => /chạy lại cai/.test(l)), `thiếu «chạy lại cai»: ${chu}`);
      else assert.ok(!dong.some((l) => /chạy lại cai/.test(l)), chu);
      assert.match(chu, /đã nạp/, "launchctl print giả báo đã nạp");
    });
  }

  test("VH15-AC-5 bộ đọc = plutil -extract ProgramArguments.0", { skip: coPlutil ? false : "không có plutil" }, () => {
    const mt = moiTruong();
    const goc = tam("doc");
    for (const node of [path.join(goc, "local/bin/node"), path.join(goc, "a&b <c>/bin/node"), path.join(goc, "node-v24.21.0/bin/node")]) {
      const tep = path.join(goc, `p-${Math.random().toString(36).slice(2)}.plist`);
      writeFileSync(tep, cai.vePlist({ root: mt.root, node, home: mt.home }));
      const r = spawnSync("/usr/bin/plutil", ["-extract", "ProgramArguments.0", "raw", "-o", "-", tep], { encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr);
      assert.equal(cai.docNodePlist(readFileSync(tep, "utf8")), r.stdout.trim());
      assert.equal(r.stdout.trim(), node);
    }
  });
});
