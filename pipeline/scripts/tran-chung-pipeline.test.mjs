// tran-chung-pipeline.test.mjs — HT87: hai bên dùng của pipeline dừng đúng khi trần chung từ chối. Cổng ảnh: hàm thuần, không DB. bench-extraction:
// lệnh thật qua cửa agent thật trên DB của lượt, dừng ở lời đầu, không gọi tiếp cho mẫu sau.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import * as anh from "../lib/anh-cong-khai.mjs";
import { apNeuThieu183 } from "../lib/ap-183-neu-thieu.mjs";

const URL_DB = process.env.DATABASE_URL;
const pg = createRequire(new URL("../../app/package.json", import.meta.url))("pg");

test("cổng ảnh ném LoiDungLuot, không ghi loi_model cho ảnh chưa được hỏi", async () => {
  for (const [lop, ma] of [["het-tran-chung", 4], ["tran-khong-doc-duoc", 7]]) {
    const goiModel = async () => { throw new anh.LoiDungLuot(lop, "đã chi 20"); };
    await assert.rejects(anh.kiemCong(Buffer.from("anh"), { goiModel, model: "haiku", runId: "r" }), (e) => e.ma === ma && e.message === `${lop}: đã chi 20`);
  }
});

test("bench-extraction --llm: hết trần thoát 4, không xét được trần thoát 7; một lời, không ghi pass", { skip: !URL_DB && "thiếu DATABASE_URL", timeout: 120_000 }, async () => {
  assert.match(new URL(URL_DB).pathname, /^\/oneinvest_suite_/);
  await apNeuThieu183(URL_DB);
  const tam = mkdtempSync(join(tmpdir(), "ht87-bench-"));
  const c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  try {
    const thu = join(tam, "hanoi__zalo-mock__2001-03-02T000000087");
    mkdirSync(thu);
    const gt = { kind: "sale", priceVnd: 3e9, pricePerm2Vnd: null, areaM2: 60, bedrooms: 2, phuong: null };
    writeFileSync(join(thu, "items-0.json.gz"), gzipSync(JSON.stringify([1, 2, 3].map((i) => ({ payload: { text: `Bán căn ${i} 60m2 2PN giá 3 tỷ` }, meta: { gt } })))));
    await c.query("DELETE FROM ai_spend");
    await c.query("INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh) VALUES (now(), 'v', 'viec_khac', 'm', 'nap-lai', 0, 20, 'nap-lai')");
    const chay = (them) => spawnSync(process.execPath, [fileURLToPath(new URL("bench-extraction.mjs", import.meta.url)), "--llm"], {
      encoding: "utf8", env: { ...process.env, SNAPSHOT_ROOT: tam, ANTHROPIC_BASE_URL: "http://127.0.0.1:9", ANTHROPIC_API_KEY: "khoa-gia", AI_GATEWAY_BASE_URL: "http://127.0.0.1:9", AI_GATEWAY_API_KEY: "khoa-gia", AI_SPEND_DATABASE_URL: "", ...them },
    });
    for (const [them, ma, lop] of [[{}, 4, "het-tran-chung"], [{ AI_SPEND_DATABASE_URL: "postgres://127.0.0.1:9/x" }, 7, "tran-khong-doc-duoc"]]) {
      const r = chay(them);
      assert.equal(r.status, ma, r.stderr + r.stdout);
      assert.equal(r.stderr.split("\n").filter((d) => d.startsWith(`JOB FAIL [bench-extraction] ${lop}: `)).length, 1, r.stderr);
      assert.equal((await c.query("SELECT status FROM dq_check_results WHERE check_name = 'extraction-quality' AND entity = 'llm' ORDER BY id DESC LIMIT 1")).rows[0].status, "skip");
    }
    assert.equal(Number((await c.query("SELECT count(*) AS n FROM ai_spend WHERE trang_thai = 'tu-choi'")).rows[0].n), 1, "gọi tiếp cho mẫu sau khi đã hết trần");
  } finally {
    await c.query("DELETE FROM ai_spend");
    await c.end();
    rmSync(tam, { recursive: true, force: true });
  }
});
