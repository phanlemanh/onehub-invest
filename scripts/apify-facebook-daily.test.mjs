// 2112-15 (claudedp-2112-15) — ca cho script lịch của nguồn S05: bộ thu báo
// TẠM DỪNG theo vòng đời (mã 42) → script thoát 0 NGAY sau bước thu, trước
// phần khoá nạp chung với kênh tin S03 (lượt tạm dừng chờ khoá 5′ rồi thoát 1
// là hỏng oan); bộ thu bật → mọi bước chạy như cũ; lỗi đọc trạng thái → thoát
// khác 0 như cũ, KHÔNG được coi là tạm dừng. Bộ thu giả + root tmp trọn vẹn —
// không đụng DB, không gọi nguồn, không đụng kho/snapshot thật.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const thisDir = dirname(fileURLToPath(import.meta.url));
const REPO = join(thisDir, "..");
const TS_GIA = "2026-12-21T010101000"; // khớp TS_RE trong script
// S05_TEST_SH: chứng đỏ-trước dùng bản script cũ + ba dòng override test
// (không có nhánh 42) — mặc định lấy bản trong repo.
const SCRIPT_SRC = process.env.S05_TEST_SH ?? join(REPO, "scripts", "apify-facebook-daily.sh");

const dungTruong = () => {
  const root = mkdtempSync(join(tmpdir(), "s05-daily-"));
  mkdirSync(join(root, "scripts", "lib"), { recursive: true });
  mkdirSync(join(root, "pipeline", "logs"), { recursive: true });
  mkdirSync(join(root, "collector", "snapshots", "vn"), { recursive: true });
  // BT12 nấc 1: người đọc thật vào cây tạm — cổng QT gọi đúng tệp trong cây
  mkdirSync(join(root, "collector", "contract"), { recursive: true });
  copyFileSync(join(REPO, "collector", "contract", "quyen-thu.mjs"), join(root, "collector", "contract", "quyen-thu.mjs"));
  copyFileSync(SCRIPT_SRC, join(root, "scripts", "apify-facebook-daily.sh"));
  copyFileSync(join(REPO, "scripts", "lib", "job-step.sh"), join(root, "scripts", "lib", "job-step.sh"));
  // bộ nạp + ba bước chế biến giả — chạy qua node, exit 0, không đụng gì
  for (const ten of ["import-airbnb.mjs", "transform-fb.mjs", "refresh-bait-gap.mjs", "xep-hang-gia.mjs"]) {
    writeFileSync(join(root, "pipeline", ten), "process.exit(0);\n");
  }
  const state = join(root, "pipeline", "logs", "apify-daily.state");
  const snap = join(root, "collector", "snapshots", "vn", `vn__zalo-agent__${TS_GIA}`);
  mkdirSync(snap, { recursive: true });
  writeFileSync(join(snap, "manifest.json"), "{}"); // đủ manifest = snapshot xong
  return { root, state };
};

const boThuGia = (root, ma, inG = "") => {
  const tep = join(root, "pipeline", "thu-gia.mjs");
  writeFileSync(tep, `${inG}\nprocess.exit(${ma});\n`);
  return tep;
};

const chay = (root, thuMjs) => {
  // BT12 nấc 1: phát quyền mẫu trước khi chạy — cổng QT đầu lượt đọc tệp này,
  // không đụng tệp quyền thật ở thư mục nhà.
  const tepQuyen = join(root, "quyen-thu.json");
  writeFileSync(tepQuyen, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon: { S05: { chay: true, ly_do: "", don_vi: [] } } }));
  return spawnSync("bash", [join(root, "scripts", "apify-facebook-daily.sh")], {
    encoding: "utf8",
    timeout: 60_000,
    env: {
      ...process.env,
      QUYEN_THU_TEP: tepQuyen,
      S05_DAILY_ROOT: root,
      S05_DAILY_STATE: join(root, "pipeline", "logs", "apify-daily.state"),
      S05_COLLECTOR_MJS: thuMjs,
    },
    encoding: "utf8",
  });
};

test("2112-15 ca 1 — bộ thu báo tạm dừng (42) → thoát 0 ngay, không tạo khoá, không đụng state", () => {
  const { root, state } = dungTruong();
  try {
    const thu = boThuGia(root, 42, 'console.log("S05 nguon-tam-dung — bỏ qua thu");');
    const r = chay(root, thu);
    assert.equal(r.status, 0, `phải thoát 0 ngay sau bước thu (được ${r.status}); stderr: ${(r.stderr ?? "").slice(0, 300)}`);
    assert.ok(!existsSync(state), "state KHÔNG được đụng/tạo");
    assert.ok(!existsSync(`${state}.lock`), "khoá nạp chung KHÔNG được tạo");
    assert.match(r.stdout ?? "", /tạm dừng theo vòng đời/, "log có dòng thoát-sớm tạm dừng");
    assert.doesNotMatch(r.stdout ?? "", /vẫn nạp snapshot sẵn có/, "42 không phải lỗi thu — không in cảnh báo hỏng");
    // Mở lại 2112-15: hàm bọc trả 0 cho job_step khi tạm dừng — KHÔNG được có
    // JOB FAIL trong đầu ra (sổ lượt chạy BT6 và người dò log sẽ đếm nhầm hỏng)
    assert.doesNotMatch(((r.stdout ?? "") + (r.stderr ?? "")), /JOB FAIL/, "lượt tạm dừng bình thường KHÔNG in JOB FAIL");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("2112-15 ca 2 — bộ thu bật (0) → mọi bước chạy như cũ: khoá+nạp+transform, thoát 0, state ghi mốc", () => {
  const { root, state } = dungTruong();
  try {
    const thu = boThuGia(root, 0);
    const r = chay(root, thu);
    assert.equal(r.status, 0, `phải thoát 0 (được ${r.status}); stderr: ${(r.stderr ?? "").slice(0, 300)}`);
    assert.ok(existsSync(state), "state được ghi như cũ");
    assert.equal(readFileSync(state, "utf8").trim(), TS_GIA, "state nhích tới snapshot giả");
    assert.ok(!existsSync(`${state}.lock`), "khoá dọn sau lượt");
    assert.match(r.stderr ?? "", /JOB STEP \[apify-facebook-daily\] bước transform-fb mã 0/, "bước chế biến vẫn chạy");
    assert.doesNotMatch(r.stdout ?? "", /tạm dừng theo vòng đời/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("2112-15 ca 3 — lỗi đọc trạng thái (thu exit 1) → thoát khác 0 như cũ, không bị coi là tạm dừng", () => {
  const { root, state } = dungTruong();
  try {
    const thu = boThuGia(root, 1, 'console.error("S05 vong-doi lỗi — dừng (fail-closed): db chai");');
    const r = chay(root, thu);
    assert.equal(r.status, 1, `giữ mã thu ≠0 trả cuối lượt (được ${r.status})`);
    assert.doesNotMatch(r.stdout ?? "", /tạm dừng theo vòng đời/, "lỗi đọc trạng thái KHÔNG được coi là tạm dừng");
    assert.match(r.stderr ?? "", /JOB FAIL \[apify-facebook-daily\] bước apify-facebook-collector mã 1/);
    assert.match(r.stdout ?? "", /vẫn nạp snapshot sẵn có/, "thu hỏng thật vẫn nạp snapshot sẵn có như cũ");
    assert.ok(existsSync(state), "nạp vẫn chạy như cũ (state ghi)");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
