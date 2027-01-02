// zalo-import-replay.test.mjs — nạp lại từ con trỏ mốc 0 (ZC25, thay luật xếp bản bù xuống cuối của ZC20): tệp bọc nạp MỌI bản thu
// theo đúng thứ tự tên, kể cả bản bù ảnh S03 mang tên ngày đăng, và bị ngắt ở đâu thì lượt sau chạy tiếp ở đó. Ảnh không mất vì bộ nạp
// gộp theo từng link (pipeline/lib/gop-anh-bai.mjs; đo trên DB ở pipeline/tests/nap-lai-raw-s03.itest.mjs).
// Năm tên bản bù 21–25/11 có thật + một bản gốc 21/11 tên muộn hơn. Giàn giống zalo-import-tran.test.mjs: ROOT tạm, bước pipeline giả, không DB.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, cpSync, symlinkSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(REPO, "scripts", "zalo-import-daily.sh");
const NODE = process.execPath;
const XONG = "process.exit(0);\n";
// bộ nạp giả: ghi sổ tên bản thu; bản nằm trong NAP_HONG thì hỏng
const NAP_GIA = `import fs from "node:fs"; import p from "node:path"; const __dirname=p.dirname(new URL(import.meta.url).pathname);
const ten=p.basename(process.argv[2]); if(ten===process.env.NAP_HONG)process.exit(1);
fs.appendFileSync(p.join(__dirname,"logs","so-nap.txt"),ten+"\\n");process.exit(0);\n`;
const dungMoi = () => {
  const root = mkdtempSync(join(tmpdir(), "zalo-replay-"));
  mkdirSync(join(root, "scripts", "lib"), { recursive: true });
  mkdirSync(join(root, "pipeline", "logs"), { recursive: true });
  writeFileSync(join(root, "scripts", "zalo-import-daily.sh"), readFileSync(SCRIPT, "utf8"));
  chmodSync(join(root, "scripts", "zalo-import-daily.sh"), 0o755);
  cpSync(join(REPO, "scripts", "lib", "job-step.sh"), join(root, "scripts", "lib", "job-step.sh"));
  writeFileSync(join(root, "pipeline", "transform-zalo.mjs"), XONG);
  for (const f of ["transform-media", "refresh-bait-gap", "xep-hang-gia"]) writeFileSync(join(root, "pipeline", `${f}.mjs`), XONG);
  writeFileSync(join(root, "pipeline", "import-airbnb.mjs"), NAP_GIA);
  writeFileSync(join(root, "pipeline", "doc-gop-hang-ngay.sh"), "exit 0\n");
  symlinkSync(NODE, join(root, "node-dong-ho"));
  // 5 snapshot bù (coverage.loai=tai-bu-anh-2511) + 1 gốc 21/11 tên muộn hơn
  const buu = [
    "hanoi__zalo-agent__2026-11-21T143738670",
    "hanoi__zalo-agent__2026-11-22T140520119",
    "hanoi__zalo-agent__2026-11-23T134413716",
    "hanoi__zalo-agent__2026-11-24T131547604",
    "hanoi__zalo-agent__2026-11-25T125516859",
  ];
  for (const d of [...buu, "hanoi__zalo-agent__2026-11-21T193000000"]) {
    const dir = join(root, "collector", "snapshots", "hanoi", d);
    mkdirSync(dir, { recursive: true });
    const laBuu = buu.includes(d);
    writeFileSync(join(dir, "manifest.json"), JSON.stringify({ snapshotId: d, coverage: laBuu ? { loai: "tai-bu-anh-2511" } : { discovered: 1 } }) + "\n");
  }
  return { root, buu };
};

const chay = (root, extraEnv = {}) =>
  new Promise((giai) => {
    const env = { ...process.env, ...extraEnv, ZALO_IMPORT_NODE_BIN: join(root, "node-dong-ho"), DATABASE_URL: "postgres://127.0.0.1:1/khong-co" };
    const con = spawn("bash", [join(root, "scripts", "zalo-import-daily.sh")], { detached: true, env });
    let out = "";
    con.stdout.on("data", (d) => { out += d; });
    con.stderr.on("data", (d) => { out += d; });
    const chot = setTimeout(() => { try { process.kill(-con.pid, "SIGKILL"); } catch {} }, 90_000);
    con.on("exit", async (code, signal) => {
      await new Promise((r) => setTimeout(r, 300));
      clearTimeout(chot);
      try { process.kill(-con.pid, "SIGKILL"); } catch {}
      giai({ status: code ?? -1, out });
    });
  });

const docSo = (root) => {
  const f = join(root, "pipeline", "logs", "so-nap.txt");
  return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean) : [];
};
const docState = (root, ten = "apify-daily.state") => {
  const f = join(root, "pipeline", "logs", ten);
  return existsSync(f) ? readFileSync(f, "utf8").trim() : "00000000T000000";
};

const GOC_MUON = "hanoi__zalo-agent__2026-11-21T193000000"; // bản gốc 21/11 tên muộn hơn bản bù cùng ngày
const theoTen = (buu) => [buu[0], GOC_MUON, ...buu.slice(1)];

test("nạp lại từ mốc 0: mọi bản thu theo đúng thứ tự tên, bản bù không xếp riêng; con trỏ = mốc lớn nhất", async () => {
  const { root, buu } = dungMoi();
  try {
    const r = await chay(root);
    assert.match(r.out, /bước truoc-lan-claude mã 0 /, r.out); // phần nạp xong; các bước sau không thuộc ca này
    assert.deepEqual(docSo(root), theoTen(buu), "thứ tự nạp sai");
    assert.equal(docState(root), "2026-11-25T125516859");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("nạp lại từ mốc 0 bị ngắt: lượt sau chạy tiếp đúng chỗ, không bản nào bị bỏ hay nạp hai lần", async () => {
  const { root, buu } = dungMoi();
  const du = theoTen(buu);
  try {
    for (const [k, hong] of du.entries()) {
      const r = await chay(root, { NAP_HONG: hong });
      assert.equal(r.status, 1, `ngắt tại ${hong} phải thoát 1`);
      assert.doesNotMatch(r.out, /truoc-lan-claude/, "phần nạp hỏng thì không chạy tiếp bước sau");
      assert.deepEqual(docSo(root), du.slice(0, k), `ngắt tại ${hong}: sổ nạp sai`);
      assert.equal(docState(root), k === 0 ? "00000000T000000" : du[k - 1].split("__").pop());
    }
    const r = await chay(root);
    assert.match(r.out, /bước truoc-lan-claude mã 0 /, r.out); // phần nạp xong; các bước sau không thuộc ca này
    assert.deepEqual(docSo(root), du);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("lượt thường (con trỏ có mốc): chỉ nạp bản thu sau mốc", async () => {
  const { root } = dungMoi();
  try {
    writeFileSync(join(root, "pipeline", "logs", "apify-daily.state"), "2026-11-25T000000000");
    await chay(root);
    assert.deepEqual(docSo(root), ["hanoi__zalo-agent__2026-11-25T125516859"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
