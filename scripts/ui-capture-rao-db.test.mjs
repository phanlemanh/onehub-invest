// node --test scripts/ui-capture-rao-db.test.mjs — ui-capture.sh thiếu DATABASE_URL thì dừng trước khi chạm DB.
// Kín: chép ui-capture.sh + rào sang thư mục tạm, thân chụp là tệp giả chỉ ghi dấu. Không DB, không app, không trình duyệt.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const DB_THU = "postgres://u:p@127.0.0.1:59999/oneinvest_suite_x";
const OPS = "http://localhost:3999/ops/review";

function chay({ url, dbUrl, sua = (s) => s, suaRao = (s) => s }) {
  const d = mkdtempSync(path.join(tmpdir(), "rao-db-"));
  try {

    for (const [ten, f] of [["ui-capture.sh", sua], ["ui-capture-rao-db.mjs", suaRao]]) {
      writeFileSync(path.join(d, ten), f(readFileSync(path.join(SCRIPTS, ten), "utf8")));
    }
    const dau = path.join(d, "da-goi.json");
    writeFileSync(
      path.join(d, "ui-capture-login.mjs"),
      `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(dau)}, JSON.stringify({ a: process.argv.slice(2), db: process.env.DATABASE_URL ?? null }));`,
    );
    const env = { ...process.env };
    delete env.DATABASE_URL;
    if (dbUrl !== undefined) env.DATABASE_URL = dbUrl;
    const out = path.join(d, "anh", "x.png");
    const r = spawnSync("bash", [path.join(d, "ui-capture.sh"), url, out], { env, encoding: "utf8" });
    return { ma: r.status, loi: r.stderr, goi: existsSync(dau) ? JSON.parse(readFileSync(dau, "utf8")) : null, taoThuMuc: existsSync(path.dirname(out)) };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

for (const [ten, url] of [["/ops/review", OPS], ["/ops", "http://localhost:3999/ops"], ["/ops?x", "http://localhost:3999/ops?tab=1"], ["/vn/../ops", "http://localhost:3999/vn/../ops/x"]]) {
  for (const [kieu, dbUrl] of [["vắng", undefined], ["rỗng", ""], ["khoảng trắng", "  "]]) {
    test(`RD-1 ${ten}, DATABASE_URL ${kieu}: thoát 8, lời rõ, không gọi bước chụp`, () => {
      const r = chay({ url, dbUrl });
      assert.equal(r.ma, 8);
      assert.match(r.loi, /thiếu DATABASE_URL — dừng/);
      assert.equal(r.goi, null);
      assert.equal(r.taoThuMuc, false);
    });
  }
}

test("RD-2 có DATABASE_URL: bước chụp chạy, nhận đúng URL và đúng DB", () => {
  const r = chay({ url: OPS, dbUrl: DB_THU });
  assert.equal(r.ma, 0);
  assert.equal(r.goi.a[0], OPS);
  assert.equal(r.goi.db, DB_THU);
});

test("RD-3 trang ngoài /ops không đòi DATABASE_URL", () => {
  for (const url of ["http://localhost:3999/vn/hanoi", "http://localhost:3999/opsx"]) {
    const r = chay({ url });
    assert.equal(r.ma, 0, url);
    assert.ok(r.goi, url);
  }
});

test("RD-4 URL không đọc được: thoát 2, không gọi bước chụp", () => {
  const r = chay({ url: "khong-phai-url" });
  assert.equal(r.ma, 2);
  assert.equal(r.goi, null);
});

// Cấy lỗi: bỏ rào thì chính lượt thiếu biến phải lọt tới bước chụp — chứng tỏ RD-1 thấy được lỗi.
test("RD-5 cấy lỗi: bỏ lời gọi rào, bỏ mã thoát 8, hay bỏ xét /ops đều làm bước chụp bị gọi", () => {
  const caySua = [
    ["bỏ lời gọi rào", { sua: (s) => s.replace(/^node .*ui-capture-rao-db\.mjs.*$/m, "") }],
    ["bỏ mã thoát 8", { suaRao: (s) => s.replace("process.exit(8)", "process.exit(0)") }],
    ["rào không nhận /ops", { suaRao: (s) => s.replace(/^const ops = .*$/m, "const ops = false;") }],
  ];
  for (const [ten, cay] of caySua) {
    const [khoa, f] = Object.entries(cay)[0];
    const goc = readFileSync(path.join(SCRIPTS, khoa === "sua" ? "ui-capture.sh" : "ui-capture-rao-db.mjs"), "utf8");
    assert.notEqual(f(goc), goc, `${ten}: cấy không trúng chữ nào`);
    const r = chay({ url: OPS, ...cay });
    assert.equal(r.ma, 0, ten);
    assert.ok(r.goi, ten);
  }
});
