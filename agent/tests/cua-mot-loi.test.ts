// cua-mot-loi.test.ts — hồ sơ _acceptance/mot-cua-goi-model: cửa một lời (src/runtime/cua.ts) và tiến trình stdio của nó
// (src/runtime/cua-dong.ts). Client Anthropic giả tiêm qua taoAnthropic; tệp cấu hình thử qua MODEL_AGENT_CAU_HINH; sổ ai_calls
// tiêm qua recordCall (không chạm DB). Mỗi phép đo có cặp hai chiều trên cùng fixture.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import type Anthropic from "@anthropic-ai/sdk";
import { ganLop, kiemKieuRa, LoiHetTran, moCua } from "../src/runtime/cua.js";
import { chayDong, docCo } from "../src/runtime/cua-dong.js";
import { datLaiDuong } from "../src/runtime/loop.js";
import type { AiCallRecord } from "../src/runtime/ai-call-log.js";

const HAI = "anthropic/claude-haiku-5.5";
const thuMuc = mkdtempSync(join(tmpdir(), "cua-mot-loi-"));
const tepCauHinh = join(thuMuc, "model-agent.json");
writeFileSync(tepCauHinh, JSON.stringify({
  phien_ban: 1, mac_dinh: "haiku", tu_lui: false,
  model: { haiku: { gateway: HAI, duong: ["anthropic"], gia_vao: 1, gia_ra: 5 } },
  agent: { "viec-thu": { model: "haiku", tran_usd: 0.5 } },
}));
process.env.MODEL_AGENT_CAU_HINH = tepCauHinh;
process.env.ANTHROPIC_API_KEY ??= "khoa-gia-cua";

type Tra = { text?: string; stop?: string; vao?: number; ra?: number; loi?: { status: number; type: string } };
/** Client giả: ghi thân mọi yêu cầu, trả lần lượt theo `kb`. */
function clientGia(kb: Tra[]) {
  const than: Record<string, unknown>[] = [];
  let i = 0;
  const tao = () => ({
    messages: {
      create: async (b: Record<string, unknown>) => {
        than.push(b);
        const t = kb[Math.min(i++, kb.length - 1)];
        if (t.loi) throw Object.assign(new Error("loi gia THAN NHA CUNG CAP"), { status: t.loi.status, error: { type: "error", error: { type: t.loi.type, message: "x" } } });
        return {
          id: "m", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: t.text ?? "" }],
          stop_reason: t.stop ?? "end_turn", stop_sequence: null, usage: { input_tokens: t.vao ?? 100, output_tokens: t.ra ?? 50 },
        };
      },
    },
  }) as unknown as Anthropic;
  return { tao, than };
}
const soGia = () => {
  const dong: AiCallRecord[] = [];
  return { dong, recordCall: async (r: AiCallRecord) => { dong.push(r); } };
};

test("BT9-E1 một lời qua cửa: model, đường, trần token ra từ cấu hình; thân không temperature; một dòng sổ mang trace của người gọi", async () => {
  datLaiDuong();
  const c = clientGia([{ text: '{"a":1}' }]);
  const so = soGia();
  const cua = moCua("viec-thu", { taoAnthropic: c.tao, recordCall: so.recordCall, maxOutputTokens: 777 });
  const r = await cua.goi({ system: "dặn", input: "chữ vào", trace: "lat/1", kieuRa: "json-object" });
  assert.equal(r.text, '{"a":1}');
  assert.equal(r.finishReason, "end_turn");
  assert.equal(r.model, HAI);
  assert.equal(r.duong, "anthropic");
  assert.equal(r.loiRa, null);
  assert.equal(c.than.length, 1);
  assert.deepEqual(Object.keys(c.than[0]).sort(), ["max_tokens", "messages", "model", "system"]);
  assert.equal(c.than[0].max_tokens, 777);
  assert.equal(c.than[0].system, "dặn");
  assert.equal(so.dong.length, 1, "MOI LOI GOI MOT DONG SO");
  assert.deepEqual([so.dong[0].viec, so.dong[0].model, so.dong[0].trace, so.dong[0].ok, so.dong[0].loi], ["viec-thu", "anthropic:claude-haiku-5-5", "lat/1", true, null]);
  assert.deepEqual([so.dong[0].inputTokens, so.dong[0].outputTokens], [100, 50]);
  // Đối chứng cùng fixture: lời riêng đặt trần token ra khác thì thân mang trần ấy.
  await cua.goi({ system: "dặn", input: "chữ vào", maxOutputTokens: 123 });
  assert.equal(c.than[1].max_tokens, 123);
});

test("BT9-E2 đầu ra cắt giữa chừng: dòng sổ ok=false loi dau-ra:cat-max-tokens; đầu ra lành cùng fixture thì ok=true", async () => {
  datLaiDuong();
  const c = clientGia([{ text: '{"a":', stop: "max_tokens" }, { text: '{"a":1}' }]);
  const so = soGia();
  const cua = moCua("viec-thu", { taoAnthropic: c.tao, recordCall: so.recordCall });
  const hong = await cua.goi({ system: "s", input: "i", kieuRa: "json-object" });
  const lanh = await cua.goi({ system: "s", input: "i", kieuRa: "json-object" });
  assert.equal(hong.loiRa, "dau-ra:cat-max-tokens");
  assert.equal(lanh.loiRa, null);
  assert.deepEqual(so.dong.map((d) => [d.ok, d.loi]), [[false, "dau-ra:cat-max-tokens"], [true, null]]);
});

test("BT9-E3 trần tiền của lượt: lời kế có thể vượt trần thì cửa không gửi (LoiHetTran, lop het-tran); trần rộng cùng fixture thì gửi", async () => {
  // Giá 1/5 USD mỗi triệu token; trần ra 1000 → ước tối đa một lời ≈ 0,005 USD + byte vào.
  for (const [tran, guiDuoc] of [[0.008, 1], [1, 3]] as const) {
    datLaiDuong();
    const c = clientGia([{ text: "x", vao: 1000, ra: 600 }]);
    const so = soGia();
    const cua = moCua("viec-thu", { taoAnthropic: c.tao, recordCall: so.recordCall, tranUsd: tran, maxOutputTokens: 1000 });
    let loi: unknown = null;
    for (let k = 0; k < 3 && !loi; k++) {
      try { await cua.goi({ system: "s", input: "i" }); } catch (e) { loi = e; }
    }
    assert.equal(c.than.length, guiDuoc, `TRAN ${tran}: SO LOI DA GUI`);
    assert.equal(so.dong.length, guiDuoc, "LOI KHONG GUI THI KHONG CO DONG SO");
    if (guiDuoc < 3) {
      assert.ok(loi instanceof LoiHetTran, "HET TRAN PHAI LA LoiHetTran");
      assert.equal((loi as LoiHetTran).lop, "het-tran");
    } else assert.equal(loi, null);
  }
});

test("BT9-E3 song song: lời đang bay giữ chỗ trong trần — trần 0,008 USD, ba lời gửi cùng lúc thì một lời tới nhà cung cấp, hai lời het-tran", async () => {
  // Đối chứng dương ở ca trần rộng: cùng ba lời song song, trần 1 USD thì cả ba tới nhà cung cấp.
  for (const [tran, guiDuoc] of [[0.008, 1], [1, 3]] as const) {
    datLaiDuong();
    const c = clientGia([{ text: "x", vao: 1000, ra: 600 }]);
    const so = soGia();
    const cua = moCua("viec-thu", { taoAnthropic: c.tao, recordCall: so.recordCall, tranUsd: tran, maxOutputTokens: 1000 });
    const kq = await Promise.allSettled([0, 1, 2].map(() => cua.goi({ system: "s", input: "i" })));
    assert.equal(c.than.length, guiDuoc, `SONG SONG TRAN ${tran}: SO LOI DA GUI`);
    const hetTran = kq.filter((k) => k.status === "rejected" && (k.reason as { lop?: string }).lop === "het-tran").length;
    assert.equal(hetTran, 3 - guiDuoc, `SONG SONG TRAN ${tran}: SO LOI HET TRAN`);
  }
});

test("BT9-E4 lớp lỗi ra khỏi cửa: 402 → het-tien, 401 → khoa, việc không khai → cau-hinh; lỗi vẫn có một dòng sổ ok=false", async () => {
  for (const [loi, lop] of [[{ status: 402, type: "billing_error" }, "het-tien"], [{ status: 401, type: "authentication_error" }, "khoa"], [{ status: 500, type: "api_error" }, "may-chu"]] as const) {
    datLaiDuong();
    const c = clientGia([{ loi }]);
    const so = soGia();
    const cua = moCua("viec-thu", { taoAnthropic: c.tao, recordCall: so.recordCall });
    await assert.rejects(cua.goi({ system: "s", input: "i", trace: "t" }), (e: { lop?: string }) => e.lop === lop);
    assert.equal(so.dong.length, 1);
    assert.equal(so.dong[0].ok, false);
    assert.equal(so.dong[0].trace, "t");
  }
  assert.throws(() => moCua("viec-khong-khai"), (e: { lop?: string }) => e.lop === "cau-hinh");
  assert.equal(ganLop(new Error("x")).lop, "khac");
});

test("BT9-E5 kiemKieuRa: bảng đủ dạng (đạt · cắt · rỗng · không object · từ chối) — chu không soát nội dung", () => {
  const bang: [Parameters<typeof kiemKieuRa>, string | null][] = [
    [["json-object", '```json\n{"a":1}\n```', "end_turn"], null],
    [["json-object", '{"a":', "max_tokens"], "dau-ra:cat-max-tokens"],
    [["json-object", '{"a":', "length"], "dau-ra:cat-max-tokens"],
    [["json-object", "", "end_turn"], "dau-ra:rong"],
    [["json-object", "[1,2]", "end_turn"], "dau-ra:khong-json-object"],
    [["json-object", '{"a":1}', "refusal"], "dau-ra:tu-choi"],
    [["chu", "bất kỳ", "content-filter"], "dau-ra:tu-choi"],
    [["chu", "bất kỳ", "end_turn"], null],
  ];
  for (const [vao, mong] of bang) assert.equal(kiemKieuRa(...vao), mong, JSON.stringify(vao));
});

test("BT9-E6 tiến trình stdio: dòng sẵn sàng, mỗi dòng vào một dòng ra cùng id, lỗi có lớp, dòng kết mang số đã chi; việc sai → san:false thoát 2", async () => {
  datLaiDuong();
  const c = clientGia([{ text: '{"a":1}', vao: 1000, ra: 1000 }, { loi: { status: 402, type: "billing_error" } }]);
  const so = soGia();
  const vao = new PassThrough();
  const ra: Record<string, unknown>[] = [];
  const p = chayDong(["viec-thu", "--max-tokens", "500"], { taoAnthropic: c.tao, recordCall: so.recordCall }, vao, (s) => ra.push(JSON.parse(s)));
  vao.write(JSON.stringify({ id: 7, system: "s", input: "i", trace: "x/7", kieu_ra: "json-object" }) + "\n");
  vao.write(JSON.stringify({ id: 8, system: "s", input: "i" }) + "\n");
  vao.write("khong phai json\n");
  vao.end();
  assert.equal(await p, 0);
  assert.deepEqual(ra[0], { san: true, viec: "viec-thu", model: HAI, tran_usd: 0.5 });
  assert.equal(ra[1].id, 7);
  assert.equal(ra[1].ok, true);
  assert.equal(ra[1].text, '{"a":1}');
  assert.deepEqual(ra[1].usage, { in: 1000, out: 1000 });
  assert.equal(c.than[0].max_tokens, 500);
  assert.deepEqual([ra[2].id, ra[2].ok, ra[2].lop], [8, false, "het-tien"]);
  assert.match(String(ra[2].loi), /402/);
  assert.ok(!String(ra[2].loi).includes("THAN NHA CUNG CAP"), `LOI CHEP THAN NHA CUNG CAP: ${ra[2].loi}`);
  assert.deepEqual([ra[3].ok, ra[3].lop], [false, "khac"]);
  assert.equal(ra[4].het, true);
  assert.equal(ra[4].da_chi, (1000 * 1 + 1000 * 5) / 1e6);
  assert.equal(so.dong.length, 2, "HAI LOI GUI HAI DONG SO");
  // Đối chứng: việc không khai → một dòng san:false, thoát 2, không đọc stdin.
  const ra2: Record<string, unknown>[] = [];
  assert.equal(await chayDong(["viec-khong-khai"], {}, new PassThrough(), (s) => ra2.push(JSON.parse(s))), 2);
  assert.equal(ra2.length, 1);
  assert.deepEqual([ra2[0].san, ra2[0].lop], [false, "cau-hinh"]);
  assert.throws(() => docCo(["v", "--tran-usd", "-1"]), /--tran-usd/);
  assert.throws(() => docCo(["v", "--la"]), /cờ lạ/);
});
