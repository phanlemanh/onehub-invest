// lich-nguon-kho-run.test.mjs — test wrapper lịch S09/S10 sau ZC37 (claudedp-2512-7).
// Không DB, không mạng, không gọi nguồn: `node` là SHIM ghi lời gọi rồi đáp theo kịch bản;
// snapshot "bản mới" do shim tạo trong kho đè bằng env. KHÔNG kế thừa env của máy.
// Ca phủ (GIAO 2512-7 «Kiểm»): mọi bước lành · thu hỏng không nạp · nạp hỏng thoát khác 0 ·
// lượt bỏ sớm không in dòng ghim · thư viện in giờ vắng vẫn chạy đủ bước cùng mã thoát ·
// băm env lệch không gọi gì. Chạy được trên macOS lẫn Linux: tệp bọc không ghim mã thoát
// của `ls` (ls trống thoát 2 trên Linux, 1 trên macOS — ZC36 đã đỏ CI vì ghim cứng).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync, execSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { findSourceNames, sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";

const WRAPPER_S09 = fileURLToPath(new URL("./s09-danh-ba-run.sh", import.meta.url));
const WRAPPER_S10 = fileURLToPath(new URL("./s10-bang-hang-run.sh", import.meta.url));
const BASH = "/bin/bash";
const b16 = (tep) => execSync(`/usr/bin/shasum -a 256 '${tep}' | cut -c1-16`, { encoding: "utf8" }).trim();

// dựng môi trường test: node-shim + cli-gia + kho snapshot + tệp env + bộ nạp giả + mark
function dungMoiTruong(nguon, envDong) {
  const goc = mkdtempSync(join(tmpdir(), `lich-nguon-kho-${nguon}-`));
  const kho = join(goc, "kho", "vn");
  mkdirSync(kho, { recursive: true });
  mkdirSync(join(goc, "mark"), { recursive: true });
  writeFileSync(join(goc, "du-an.tsv"), "du_an\n"); // S09_QUY_CAN_DU_AN phải là tệp thật (kiểm -f)
  // shim node: argv[1] là CLI (thu) hoặc NAP_SCRIPT (nạp) — đáp theo biến SHIM_*
  writeFileSync(join(goc, "node-shim"), `#!/bin/bash
argv="$*"
echo "$argv" >> "${goc}/loi-goi.argv"
case "$argv" in
  *collect*--city*)
    echo "SHIM_THU_CODE=\${SHIM_THU_CODE:-0}" >> "${goc}/loi-goi.code"
    if [ -n "\${SHIM_TEN_BAN_MOI:-}" ]; then
      mkdir -p "${kho}/\${SHIM_TEN_BAN_MOI}"
      printf '%s' '{"snapshotId":"\${SHIM_TEN_BAN_MOI}","city":"vn","finishedAt":"2026-12-26T02:10:00Z","counts":{"items":42},"schemaVersion":16}' > "${kho}/\${SHIM_TEN_BAN_MOI}/manifest.json"
    fi
    exit "\${SHIM_THU_CODE:-0}"
    ;;
  *)
    echo "SHIM_NAP_CODE=\${SHIM_NAP_CODE:-0}" >> "${goc}/loi-goi.code"
    exit "\${SHIM_NAP_CODE:-0}"
    ;;
esac
exit 0`, { mode: 0o755 });
  writeFileSync(join(goc, "cli-gia"), "#!/bin/bash\nexit 0", { mode: 0o755 });
  writeFileSync(join(goc, "bo-nap-gia"), "#!/bin/bash\nexit 0", { mode: 0o755 });
  const tepEnv = join(goc, "nguon.env");
  writeFileSync(tepEnv, envDong);
  const doc = () => {
    try { return readFileSync(join(goc, "loi-goi.argv"), "utf8"); } catch { return ""; }
  };
  return { goc, kho, tepEnv, doc };
}

function chay(wrapper, env) {
  const r = spawnSync(BASH, [wrapper], { env: { ...process.env, ...env }, encoding: "utf8" });
  return { thoat: r.status ?? -1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

const ENV_S09 = "S09_CHANNEL_BASE=x\nS09_EP_INVENTORIES=y\nS09_EP_BODY_MAU=z\nS09_QUY_CAN_DU_AN=${MT_DU_AN}\n";
const TEN_MOI_S09 = "vn__s09-danh-ba__2026-12-26T021000000";

// ---- S09 ----

test("S09: mọi bước lành — thu ra bản mới → nạp đúng bộ nạp + cờ máy-thu, hai dòng ghim, thoát 0", () => {
  const mt = dungMoiTruong("s09", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_THU_CODE: "0",
    SHIM_NAP_CODE: "0",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 0, `phải thoát 0:\n${r.stderr}`);
  const goi = mt.doc();
  assert.ok(goi.includes("collect --city vn --source s09-danh-ba"), `phải gọi bộ thu: ${goi}`);
  assert.ok(goi.includes("bo-nap-gia"), `phải gọi bộ nạp sau thu: ${goi}`);
  assert.ok(goi.includes(join(mt.kho, TEN_MOI_S09)), `bộ nạp phải nhận đúng đường bản mới:\n${goi}`);
  assert.ok(goi.indexOf("-danh-ba") < goi.indexOf("bo-nap-gia"), "thứ tự: thu trước, nạp sau");
  assert.match(r.stderr, /JOB STEP \[s09-danh-ba\] bước thu mã 0/);
  assert.match(r.stderr, /JOB STEP \[s09-danh-ba\] bước nap mã 0/);
  rmSync(mt.goc, { recursive: true, force: true });
});

// Bộ thu ném lỗi giữa chừng vẫn chốt một bản có dữ liệu rồi mới thoát khác 0.
test("S09: thu hỏng mà có bản mới → KHÔNG nạp, wrapper truyền mã thu", () => {
  const mt = dungMoiTruong("s09-hong", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_THU_CODE: "1",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 1, "phải truyền mã thu hỏng");
  assert.ok(!mt.doc().includes("bo-nap-gia"), "thu hỏng không được gọi nạp");
  rmSync(mt.goc, { recursive: true, force: true });
});

test("S09: nạp hỏng → wrapper thoát khác 0 kèm dòng ghim bước nap hỏng", () => {
  const mt = dungMoiTruong("s09-nap-hong", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_NAP_CODE: "3",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 3, "nạp hỏng phải thoát mã nạp (khác 0)");
  assert.match(r.stderr, /JOB FAIL \[s09-danh-ba\] bước nap mã 3/);
  rmSync(mt.goc, { recursive: true, force: true });
});

test("S09: lượt bỏ sớm (dừng-theo-ngày) → thoát 0, KHÔNG in dòng ghim nào", () => {
  const mt = dungMoiTruong("s09-bo-som", ENV_S09);
  const ngay = execSync("date +%F", { encoding: "utf8" }).trim(); // cùng cách tệp bọc tính ngày, đúng ở mọi múi giờ
  writeFileSync(join(mt.goc, "mark", `s09-dung-ngay-${ngay}`), ngay);
  const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 0, "bỏ sớm thoát 0");
  assert.ok(!r.stderr.includes("JOB STEP"), `bỏ sớm không in ghim:\n${r.stderr}`);
  rmSync(mt.goc, { recursive: true, force: true });
});

// ---- S10 ----

const TEN_MOI_S10 = "vn__s10-bang-hang__2026-12-26T021000000";

function dungS10() {
  const goc = mkdtempSync(join(tmpdir(), "lich-nguon-kho-s10-"));
  const kho = join(goc, "kho", "vn");
  mkdirSync(kho, { recursive: true });
  mkdirSync(join(goc, "mark"), { recursive: true });
  writeFileSync(join(goc, "node-shim"), `#!/bin/bash
argv="$*"
echo "$argv" >> "${goc}/loi-goi.argv"
case "$argv" in
  *collect*--city*)
    echo "SHIM_THU_CODE=\${SHIM_THU_CODE:-0}" >> "${goc}/loi-goi.code"
    if [ -n "\${SHIM_TEN_BAN_MOI:-}" ]; then
      mkdir -p "${kho}/\${SHIM_TEN_BAN_MOI}"
      printf '%s' '{"snapshotId":"\${SHIM_TEN_BAN_MOI}","city":"vn","finishedAt":"2026-12-26T02:10:00Z","counts":{"items":243},"schemaVersion":8}' > "${kho}/\${SHIM_TEN_BAN_MOI}/manifest.json"
    fi
    exit "\${SHIM_THU_CODE:-0}"
    ;;
  *)
    echo "SHIM_NAP_CODE=\${SHIM_NAP_CODE:-0}" >> "${goc}/loi-goi.code"
    exit "\${SHIM_NAP_CODE:-0}"
    ;;
esac
exit 0`, { mode: 0o755 });
  const tepEnv = join(goc, "nguon.env");
  writeFileSync(tepEnv, "S10_BASE=gia");
  const doc = () => {
    try { return readFileSync(join(goc, "loi-goi.argv"), "utf8"); } catch { return ""; }
  };
  return { goc, kho, tepEnv, doc, bam: b16(tepEnv) };
}

test("S10: mọi bước lành — nạp đúng bộ nạp chung (không cờ máy-thu), hai dòng ghim, thoát 0", () => {
  const mt = dungS10();
  const env = {
    S10_NODE: join(mt.goc, "node-shim"),
    S10_CLI: join(mt.goc, "cli-gia"),
    S10_KHO_SNAP: mt.kho,
    S10_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S10_ENV_TEP: mt.tepEnv,
    S10_MARK_DIR: join(mt.goc, "mark"),
    S10_LOG: join(mt.goc, "wrapper.log"),
    S10_HASH_DB: mt.bam, // đè băm bằng băm thật của fixture (khuôn biến đè; mặc định vẫn băm đã duyệt)
    SHIM_TEN_BAN_MOI: TEN_MOI_S10,
  };
  const r = chay(WRAPPER_S10, env);
  assert.equal(r.thoat, 0, `phải thoát 0:\n${r.stderr}`);
  const goi = mt.doc();
  assert.ok(goi.includes("collect --city vn --source s10-bang-hang"), `phải gọi bộ thu: ${goi}`);
  assert.ok(goi.includes("bo-nap-gia"), `phải gọi bộ nạp sau thu: ${goi}`);
  assert.ok(goi.includes(join(mt.kho, TEN_MOI_S10)), `bộ nạp nhận đúng đường bản mới: ${goi}`);
  assert.match(r.stderr, /JOB STEP \[s10-bang-hang\] bước thu mã 0/);
  assert.match(r.stderr, /JOB STEP \[s10-bang-hang\] bước nap mã 0/);
  rmSync(mt.goc, { recursive: true, force: true });
});

test("S10: băm env lệch → thoát 1, không gọi gì", () => {
  const mt = dungS10();
  const env = {
    S10_NODE: join(mt.goc, "node-shim"),
    S10_CLI: join(mt.goc, "cli-gia"),
    S10_KHO_SNAP: mt.kho,
    S10_ENV_TEP: mt.tepEnv,
    S10_MARK_DIR: join(mt.goc, "mark"),
    S10_LOG: join(mt.goc, "wrapper.log"),
    S10_HASH_DB: "0000000000000000",
  };
  const r = chay(WRAPPER_S10, env);
  assert.equal(r.thoat, 1, "băm lệch thoát 1");
  assert.equal(mt.doc(), "", "băm lệch không gọi gì");
  rmSync(mt.goc, { recursive: true, force: true });
});

// ---- Vắng thư viện in giờ ----
// S06 đo ở probes/truoc-sau.mjs của hồ sơ lich-thu-ngoai-kho-vao-kho-va-so, cùng mọi cảnh của ba lịch.
test("vắng thư viện in giờ: S09, S10 vẫn đủ bước, cùng mã thoát ở lượt lành, thu hỏng, nạp hỏng; không in dòng ghim", () => {
  for (const [ten, wrapper, moi] of [["S09", WRAPPER_S09, TEN_MOI_S09], ["S10", WRAPPER_S10, TEN_MOI_S10]]) {
    for (const [canh, shim, thoat, coNap] of [["lành", {}, 0, true], ["thu hỏng mà có bản mới", { SHIM_THU_CODE: "1" }, 1, false], ["nạp hỏng", { SHIM_NAP_CODE: "3" }, 3, true]]) {
      const mt = ten === "S09" ? dungMoiTruong("s09-vang-lib", ENV_S09) : dungS10();
      if (ten === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
      const boc = join(mt.goc, "wrapper-ko-lib.sh"); // thư mục cha không có scripts/lib/job-step.sh
      writeFileSync(boc, readFileSync(wrapper, "utf8"));
      const r = chay(boc, {
        [`${ten}_NODE`]: join(mt.goc, "node-shim"), [`${ten}_CLI`]: "cli-gia", [`${ten}_KHO_SNAP`]: mt.kho, [`${ten}_NAP_SCRIPT`]: "bo-nap-gia",
        [`${ten}_ENV_TEP`]: mt.tepEnv, [`${ten}_MARK_DIR`]: join(mt.goc, "mark"), [`${ten}_LOG`]: join(mt.goc, "wrapper.log"),
        ...(ten === "S10" && { S10_HASH_DB: mt.bam }), SHIM_TEN_BAN_MOI: moi, ...shim,
      });
      assert.equal(r.thoat, thoat, `${ten} ${canh}: ${r.stderr}`);
      assert.equal(mt.doc().includes("bo-nap-gia"), coNap, `${ten} ${canh}: bước nạp`);
      assert.ok(!r.stderr.includes("JOB "), `${ten} ${canh}: không in dòng ghim`);
      rmSync(mt.goc, { recursive: true, force: true });
    }
  }
});

// 2512-7 mở lại: hai tệp bọc lịch trong kho phải quyền 100755 (tệp hai dòng ở
// ~/.config/onehub gọi bằng exec — 100644 sẽ hỏng)
test("quyền chạy: hai tệp bọc lịch trong kho là 100755", () => {
  for (const t of ["scripts/s09-danh-ba-run.sh", "scripts/s10-bang-hang-run.sh"]) {
    const tep = fileURLToPath(new URL(`./${t.split("/").pop()}`, import.meta.url));
    const che = (statSync(tep).mode & 0o777).toString(8);
    assert.equal(che, "755", `${t} phải 100755 (hiện ${che})`);
  }
});

// ---- Biến DB của bước nạp ----
// Lịch S09, S10 không đặt DATABASE_URL (plist chỉ có PATH, CONDUCT_WINDOW; tệp env chỉ có biến nguồn). Bộ nạp S09 thiếu biến thì thoát 2, nên
// tệp bọc phải tự có mặc định như s08-weekly.sh; người gọi đặt sẵn thì giữ.
test("bước nạp nhận DATABASE_URL: lịch không đặt thì dùng DB máy thu, đặt sẵn thì giữ nguyên", () => {
  const MAC_DINH = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  for (const [ten, wrapper] of [["S09", WRAPPER_S09], ["S10", WRAPPER_S10]]) {
    const mt = ten === "S09" ? dungMoiTruong("s09-db", ENV_S09) : dungS10();
    if (ten === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const ghi = join(mt.goc, "db-nap");
    writeFileSync(join(mt.goc, "node-db"), `#!/bin/bash\ncase "$*" in *collect*) ;; *) echo "\${DATABASE_URL:-}" >> "${ghi}" ;; esac\nexec "${join(mt.goc, "node-shim")}" "$@"\n`, { mode: 0o755 });
    const env = {
      [`${ten}_NODE`]: join(mt.goc, "node-db"), [`${ten}_CLI`]: "cli-gia", [`${ten}_KHO_SNAP`]: mt.kho, [`${ten}_NAP_SCRIPT`]: "bo-nap-gia",
      [`${ten}_ENV_TEP`]: mt.tepEnv, [`${ten}_MARK_DIR`]: join(mt.goc, "mark"), [`${ten}_LOG`]: join(mt.goc, "wrapper.log"),
      PATH: process.env.PATH, HOME: mt.goc, ...(ten === "S10" && { S10_HASH_DB: mt.bam }),
    };
    for (const [i, them] of [{}, { DATABASE_URL: "postgres://x/oneinvest_suite_gia" }].entries()) {
      const r = spawnSync(BASH, [wrapper], { env: { ...env, SHIM_TEN_BAN_MOI: `${ten === "S09" ? TEN_MOI_S09 : TEN_MOI_S10}${i}`, ...them }, encoding: "utf8" });
      assert.equal(r.status, 0, `${ten}: ${r.stderr}`);
    }
    assert.deepEqual(readFileSync(ghi, "utf8").trimEnd().split("\n"), [MAC_DINH, "postgres://x/oneinvest_suite_gia"], `${ten}: DATABASE_URL của bước nạp`);
    rmSync(mt.goc, { recursive: true, force: true });
  }
});

test("ba tệp bọc không mang tên nguồn thật ở mã lẫn chú thích", () => {
  const ds = sourceRegistrySeeds();
  // Tên tệp có sẵn của bộ nạp chung (pipeline/import-<nguồn>.mjs) là chỗ duy nhất được phép.
  const soat = (chu) => [...new Set(findSourceNames(chu.replace(/pipeline\/import-[a-z0-9-]+\.mjs/g, ""), ds).map((x) => x.code))];
  for (const w of ["s09-danh-ba-run.sh", "s10-bang-hang-run.sh", "thu-so-s06-run.sh"]) {
    const chu = readFileSync(fileURLToPath(new URL(`./${w}`, import.meta.url)), "utf8");
    assert.deepEqual(soat(chu), [], `${w}: gọi nguồn bằng mã S0x`);
    assert.ok(soat(`${chu}\n# ghi chú ${ds[1].realName}`).length > 0, `${w}: chiều đỏ, cấy một tên thật phải bị bắt`);
  }
});
