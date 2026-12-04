// node --test scripts/ui-capture-rao-db.test.mjs — chụp /ops thiếu DATABASE_URL thì dừng trước khi chạm DB.
// Kín: chép ui-capture.sh và ui-capture-login.mjs THẬT sang thư mục tạm; playwright-cli, bước tạo tài khoản và bước đọc tên
// là tệp giả chỉ ghi dấu. Không DB, không app, không trình duyệt.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const DB_THU = "postgres://u:p@127.0.0.1:59999/oneinvest_suite_x";
const OPS = "http://localhost:3999/ops/review";
const LOI_VAO = ["ui-capture.sh", "ui-capture-login.mjs"];
const doc = (ten) => readFileSync(path.join(SCRIPTS, ten), "utf8");

/** Chạy một lối vào trong bản chép; `sua` cấy lỗi vào ui-capture-login.mjs. */
function chay({ url, dbUrl, vao = "ui-capture.sh", sua = (s) => s }) {
  const d = mkdtempSync(path.join(tmpdir(), "rao-db-"));
  try {
    const s = path.join(d, "scripts");
    const bin = path.join(d, "bin");
    for (const t of [bin, path.join(s, "ui-standards")]) mkdirSync(t, { recursive: true });
    writeFileSync(path.join(s, "ui-capture.sh"), doc("ui-capture.sh"));
    writeFileSync(path.join(s, "ui-capture-login.mjs"), sua(doc("ui-capture-login.mjs")));
    const ghi = (ten) => path.join(d, ten);
    const dauTep = (ten) =>
      `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(ghi(ten))}, JSON.stringify({ db: process.env.DATABASE_URL ?? null }));`;
    writeFileSync(path.join(s, "dev-ops-account.mjs"), dauTep("tai-khoan"));
    writeFileSync(
      path.join(s, "ui-standards/tier-a-names.mjs"),
      `${dauTep("ten-that")} writeFileSync(process.argv[process.argv.indexOf("--out") + 1], "[]");`,
    );
    writeFileSync(path.join(bin, "playwright-cli"), `#!/bin/bash\necho "$*" >> '${ghi("trinh-duyet")}'\n`);
    chmodSync(path.join(bin, "playwright-cli"), 0o755);
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` };
    delete env.DATABASE_URL;
    if (dbUrl !== undefined) env.DATABASE_URL = dbUrl;
    const f = path.join(s, vao);
    const lenh = vao.endsWith(".sh") ? ["bash", f] : [process.execPath, f];
    const r = spawnSync(lenh[0], [lenh[1], url, path.join(d, "x.png")], { env, encoding: "utf8" });
    const tep = (ten) => (existsSync(ghi(ten)) ? readFileSync(ghi(ten), "utf8") : null);
    const taiKhoan = tep("tai-khoan");
    return { ma: r.status, loi: r.stderr, taiKhoan: taiKhoan && JSON.parse(taiKhoan), tenThat: tep("ten-that"), trinhDuyet: tep("trinh-duyet") };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

for (const vao of LOI_VAO) {
  for (const url of [OPS, "http://localhost:3999/ops", "http://localhost:3999/ops?tab=1", "http://localhost:3999/vn/../ops/x"]) {
    for (const [kieu, dbUrl] of [["vắng", undefined], ["rỗng", ""], ["khoảng trắng", "  "]]) {
      test(`RD-1 ${vao} ${new URL(url).pathname} (${url}), DATABASE_URL ${kieu}: thoát 8, lời rõ, không gọi bước nào`, () => {
        const r = chay({ url, dbUrl, vao });
        assert.equal(r.ma, 8);
        assert.match(r.loi, /thiếu DATABASE_URL — dừng/);
        assert.deepEqual([r.taiKhoan, r.tenThat, r.trinhDuyet], [null, null, null]);
      });
    }
  }

  test(`RD-2 ${vao} có DATABASE_URL: bước tạo tài khoản chạy trên đúng DB đó`, () => {
    const r = chay({ url: OPS, dbUrl: DB_THU, vao });
    assert.notEqual(r.ma, 8);
    assert.equal(r.taiKhoan?.db, DB_THU);
    // Đối chứng dương cho «không bước nào được gọi» của RD-1: cùng bộ ghi dấu, cả ba dấu phải có.
    assert.ok(r.tenThat, "bước đọc tên");
    assert.match(r.trinhDuyet ?? "", /open/);
  });

  test(`RD-3 ${vao} trang ngoài /ops không đòi DATABASE_URL và không tạo tài khoản`, () => {
    for (const url of ["http://localhost:3999/vn/hanoi", "http://localhost:3999/opsx"]) {
      for (const dbUrl of [undefined, "", "  ", DB_THU]) {
        const ca = `${url} · ${JSON.stringify(dbUrl)}`;
        const r = chay({ url, dbUrl, vao });
        assert.notEqual(r.ma, 8, ca);
        assert.match(r.trinhDuyet ?? "", new RegExp(`goto ${url}`), ca);
        assert.equal(r.taiKhoan, null, ca);
      }
    }
  });

  test(`RD-4 ${vao} URL không đọc được: thoát khác 0, không gọi bước nào`, () => {
    const r = chay({ url: "khong-phai-url", vao });
    assert.notEqual(r.ma, 0);
    assert.deepEqual([r.taiKhoan, r.tenThat, r.trinhDuyet], [null, null, null]);
  });
}

// Cấy lỗi: hỏng rào thì chính lượt thiếu biến phải lọt tới bước tạo tài khoản — chứng tỏ RD-1 thấy được lỗi.
for (const [ten, sua] of [
  ["bỏ xét rào", (s) => s.replace("if (loiDb) {", "if (false) {")],
  ["rào không nhận /ops", (s) => s.replace("if (!laTrangOps(url) || ", "if (true || ")],
  ["rào luôn cho đi khi biến vắng", (s) => s.replace('(env.DATABASE_URL ?? "").trim()', "true")],
]) {
  test(`RD-5 cấy lỗi «${ten}»: bước tạo tài khoản bị gọi khi thiếu DATABASE_URL`, () => {
    assert.notEqual(sua(doc("ui-capture-login.mjs")), doc("ui-capture-login.mjs"), "cấy không trúng chữ nào");
    for (const vao of LOI_VAO) {
      const r = chay({ url: OPS, vao, sua });
      assert.notEqual(r.ma, 8);
      assert.deepEqual(r.taiKhoan, { db: null });
      assert.ok(r.tenThat, "bước đọc tên");
      assert.match(r.trinhDuyet ?? "", /open/);
    }
  });
}
