/**
 * Test auth-fail (E1, AC-1 — dong-chuan-auth-fail VHZ4): dongAuthFail trả đúng
 * khuôn `AUTH FAIL [S0x] <ISO UTC>` và khớp KHUON_AUTH_FAIL; ghiAuthFail ghi
 * đúng một lần qua bộ ghi (giả hoặc stderr mặc định), mã sai ném trước khi ghi.
 * Ma trận viết trước — mỗi ô một assert (claudedp-0812-3 Task 1).
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";

const GOC = new URL("../core/auth-fail.js", import.meta.url);
const DIEU_KIEN = new URL("../../../scripts/lib/canh-bao/dieu-kien.mjs", import.meta.url);
const GIO_GIA = Date.parse("2026-12-05T12:00:00.000Z");
const GIO_GIA_CHUOI = "2026-12-05T12:00:00.000Z";

test("dongAuthFail: ba mã đúng × giờ giả → đúng khuôn, khớp KHUON_AUTH_FAIL", async () => {
  const { dongAuthFail } = await import(GOC.href);
  const { KHUON_AUTH_FAIL } = await import(DIEU_KIEN.href);
  for (const ma of ["S08", "S10", "S16"]) {
    const dong = dongAuthFail(ma, GIO_GIA);
    assert.equal(dong, `AUTH FAIL [${ma}] ${GIO_GIA_CHUOI}`, `mã ${ma}: chuỗi sai khuôn`);
    const khop = KHUON_AUTH_FAIL.exec(dong);
    assert.ok(khop, `mã ${ma}: dòng không khớp KHUON_AUTH_FAIL`);
    assert.equal(khop[1], ma, `mã ${ma}: nhóm 1 phải là mã nguồn`);
    assert.equal(khop[2], GIO_GIA_CHUOI, `mã ${ma}: nhóm 2 phải là ISO UTC`);
  }
});

test("ghiAuthFail: bộ ghi giả nhận đúng một lần chuỗi + \\n", async () => {
  const { ghiAuthFail } = await import(GOC.href);
  const nhan: string[] = [];
  const ghiGia = (s: string) => { nhan.push(s); };
  ghiAuthFail("S08", GIO_GIA, ghiGia);
  assert.equal(nhan.length, 1, "bộ ghi nhận đúng một lần");
  assert.equal(nhan[0], `AUTH FAIL [S08] ${GIO_GIA_CHUOI}\n`, "chuỗi phải có \\n kết thúc");
});

test("ghiAuthFail mặc định: ghi đúng một lần vào stderr, 0 lần vào stdout", async () => {
  const { ghiAuthFail } = await import(GOC.href);
  const luuStderr = process.stderr.write.bind(process.stderr);
  const luuStdout = process.stdout.write.bind(process.stdout);
  let demStderr = 0, demStdout = 0;
  let batLoi = "";
  (process.stderr as any).write = (s: string | Uint8Array) => { demStderr++; batLoi = String(s); return true; };
  (process.stdout as any).write = (s: string | Uint8Array) => { demStdout++; return true; };
  try {
    ghiAuthFail("S10", GIO_GIA);
  } finally {
    (process.stderr as any).write = luuStderr;
    (process.stdout as any).write = luuStdout;
  }
  assert.equal(demStderr, 1, "stderr nhận đúng một lần");
  assert.equal(demStdout, 0, "stdout phải nhận 0 lần (sai kênh thì ca này đỏ gọi tên stdout)");
  assert.ok(batLoi.includes("AUTH FAIL [S10]"), "dòng trên stderr mang khuôn");
});

for (const maSai of ["S8", "s08", "S080", ""]) {
  test(`dongAuthFail/ghiAuthFail: mã sai '${maSai === "" ? "(rỗng)" : maSai}' → ném gọi tên mã, bộ ghi 0 lần`, async () => {
    const { dongAuthFail, ghiAuthFail } = await import(GOC.href);
    assert.throws(() => dongAuthFail(maSai, GIO_GIA), (e: any) => String(e?.message).includes(maSai === "" ? "mã" : maSai),
      "dongAuthFail phải ném khi mã sai dạng");
    let daGhi = 0;
    assert.throws(() => ghiAuthFail(maSai, GIO_GIA, () => { daGhi++; }),
      (e: any) => String(e?.message).length > 0, "ghiAuthFail phải ném TRƯỚC khi gọi bộ ghi");
    assert.equal(daGhi, 0, "bộ ghi phải nhận 0 lần khi mã sai");
  });
}
