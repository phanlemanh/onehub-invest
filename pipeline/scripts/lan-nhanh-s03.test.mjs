// lan-nhanh-s03.test.mjs — PL22 Việc 3 (AC-8): phần thuần của lệnh lượt nhanh. Không chạm DB; ca hỏng DB trỏ cổng không ai nghe.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import pg from "pg";

import { chayLenh, docLenh, Dung, khongPgOptions, thieuDeDay } from "../lan-nhanh-s03.mjs";

const DIR = mkdtempSync(join(tmpdir(), "pl22-ln-"));
after(() => rmSync(DIR, { recursive: true, force: true }));
const tep = (chu) => { const p = join(DIR, `c${Math.random()}`); writeFileSync(p, chu, { mode: 0o600 }); return p; };
const DOC = (chu) => Object.fromEntries([...chu.matchAll(/^([A-Z_]+)=(.*)$/gm)].map((m) => [m[1], m[2]]));
const DB_CHET = "postgres://127.0.0.1:1/khong";

test("PL22-V3 đọc lệnh: đủ cờ thì nhận, thiếu hay lạ thì từ chối", () => {
  assert.deepEqual(docLenh(["luot"]), { lenh: "luot" });
  assert.deepEqual(docLenh(["bat", "--toi", "nap", "--ly-do", "thử"]), { lenh: "bat", toi: "nap", lyDo: "thử" });
  assert.deepEqual(docLenh(["tat", "--ly-do", "thử"]), { lenh: "tat", lyDo: "thử" });
  const TOI = /^bat cần --toi nap hay --toi day$/, LY_DO = (l) => new RegExp(`^${l} cần --ly-do `), CO = (l, c) => new RegExp(`^cờ sai ở ${l}: ${c}$`);
  for (const [a, khop] of [[[], /^lệnh là một trong: /], [["la"], /^lệnh là một trong: /], [["luot", "--ghi"], CO("luot", "--ghi")], [["bat"], TOI],
    [["bat", "--toi", "tat", "--ly-do", "x"], TOI], [["bat", "--toi", "nap"], LY_DO("bat")], [["bat", "--toi", "nap", "--ly-do", " "], LY_DO("bat")],
    [["bat", "--toi", "nap", "--toi", "day", "--ly-do", "x"], CO("bat", "--toi")], [["tat"], LY_DO("tat")], [["tat", "--toi", "nap", "--ly-do", "x"], CO("tat", "--toi")],
    [["bat", "--toi"], CO("bat", "--toi")]]) {
    assert.throws(() => docLenh(a), (e) => e instanceof Dung && khop.test(e.message), JSON.stringify(a));
  }
});

test("PL22-V3 bật đẩy riêng đòi đồng bộ tăng dần đang bật", () => {
  assert.equal(thieuDeDay(tep("A=1\nCLOUD_SYNC_KIEU=tang-dan\n"), DOC), null);
  assert.match(thieuDeDay(tep("CLOUD_SYNC_KIEU=tron\n"), DOC), /đang tắt/);
  assert.match(thieuDeDay(tep("A=1\n"), DOC), /đang tắt/);
  assert.match(thieuDeDay(join(DIR, "khong-co"), DOC), /không đọc được tệp/);
  assert.match(thieuDeDay(tep("CLOUD_SYNC_KIEU=tang-dan\n"), null), /HT85/);
});

test("PL22-V3 che-do không đọc được DB thì in tat, thoát 0; gõ sai thoát 2; lượt hỏng thoát 1", async () => {
  const chay = async (argv) => { const ra = [], loi = []; const ma = await chayLenh(argv, { dbUrl: DB_CHET, log: (x) => ra.push(x), err: (x) => loi.push(String(x)) }); return { ma, ra, loi }; };
  const c = await chay(["che-do"]);
  assert.deepEqual([c.ma, c.ra], [0, ["tat"]]);
  assert.equal((await chay(["la"])).ma, 2);
  assert.equal((await chay(["luot"])).ma, 1);
});

test("PL22-V3 trần chờ khoá của tệp bọc không theo sang kết nối cloud; trả lại biến cả khi bước đẩy ném", async () => {
  const cu = process.env.PGOPTIONS;
  const tuyChon = () => new pg.Client({ connectionString: DB_CHET }).connectionParameters.options;
  try {
    process.env.PGOPTIONS = "-c lock_timeout=45s";
    assert.equal(tuyChon(), "-c lock_timeout=45s", "node-pg thôi đọc PGOPTIONS thì bỏ được hàm này");
    assert.equal(await khongPgOptions(async () => tuyChon()), undefined);
    await assert.rejects(khongPgOptions(async () => { throw new Error("đứt"); }), /đứt/);
    assert.equal(tuyChon(), "-c lock_timeout=45s");
  } finally {
    if (cu === undefined) delete process.env.PGOPTIONS; else process.env.PGOPTIONS = cu;
  }
});
