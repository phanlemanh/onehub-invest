// tran-chung-lenh.test.ts — HT87 việc 4, phần thuần: lượt gặp «hết trần chung» thì ngừng gọi, giữ kết quả đã trả tiền và đếm cả bài bị từ
// chối vào phần còn lại; gặp «không xét được trần» thì lỗi ra tới lệnh. Phần chạy lệnh thật trên DB ở tran-chung-lenh-db.test.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chayLo as chayLoNhan, type Nhan } from "../src/agents/nhan-bac-s03.js";
import { chayLo as chayLoAnh, type KetQuaAnh } from "../src/agents/vlm-anh-s03.js";
import { chayLuot } from "../src/enrich/doc-gop-s03/chay.js";
import { docCoBu, docCoHangNgay } from "../src/enrich/doc-gop-s03/hang-ngay.js";
import type { The } from "../src/enrich/doc-gop-s03/the.js";
import { ganLop } from "../src/runtime/cua.js";
import { thongDiep } from "../src/runtime/cua-dong.js";
import { LoiHetTranChung, LoiTranKhongDocDuoc } from "../src/runtime/tran-chung.js";

const HET = () => new LoiHetTranChung({ ky: "ngay", nhom: "doc_lan_mot", daChiUsd: 19.99, tranUsd: 20, moLaiLuc: "2026-12-24T17:00:00.000Z" });
const KHONG = () => new LoiTranKhongDocDuoc("khong-noi-duoc-db", "ECONNREFUSED");
const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));
const the = (n: number): The[] => Array.from({ length: n }, (_, i) => ({ post_id: `p${i}`, text_hash: `h${i}`, group_name: null, group_note: null, text: `bai-${i}.`, anh: [], anh_thieu: 0 }));

/** Lượt đọc gộp với client giả: `loi(i)` ném lỗi cho lời thứ i (đếm từ 0), không thì trả JSON rỗng hợp lệ sau `ms`. */
async function luot(n: number, songSong: number, loi: (i: number) => Error | null, ms = 5) {
  const goi: string[] = [], ghi: unknown[][] = [], so: unknown[] = [];
  const kq = chayLuot({
    client: { query: async (_s: string, p?: unknown[]) => { ghi.push(p ?? []); return { rows: [], rowCount: 1 }; } } as never,
    the: the(n), songSong, log: () => {}, recordCall: async (r) => { so.push(r); }, env: { ANTHROPIC_API_KEY: "gia" },
    taoAnthropic: () => ({ messages: { create: async (q: { messages: { content: { text?: string }[] }[] }) => {
      const i = goi.length;
      goi.push(/bai-(\d+)/.exec(JSON.stringify(q.messages))?.[1] ?? "?");
      const l = loi(i);
      if (l) throw l;
      await cho(ms);
      return { content: [{ type: "text", text: "{}" }], stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 1 } };
    } } }) as never,
    co: { post: [], tranUsd: 100, runId: "ht87" },
  });
  return { kq: await kq.then((v) => v, (e) => e as Error), goi, ghi, so };
}

test("đọc gộp hết trần chung giữa lượt: bài bị từ chối tính vào phần còn lại, bài đã trả tiền được ghi", async () => {
  const r = await luot(5, 1, (i) => (i === 2 ? HET() : null));
  assert.ok(!(r.kq instanceof Error), String(r.kq));
  assert.deepEqual([r.kq.dungTran, r.kq.goi, r.kq.conLai, r.kq.ghi, r.goi.length, r.so.length], [true, 2, 3, 2, 3, 2]);
  assert.match(r.kq.tranChung ?? "", /hết trần chung ngày.*mở lại 2026-12-24T17:00/);
});
test("đọc gộp hết trần chung khi bốn lời đang bay: lời đang bay ghi xong, không phát lời mới", async () => {
  const r = await luot(12, 4, (i) => (i === 3 ? HET() : null), 30);
  assert.ok(!(r.kq instanceof Error), String(r.kq));
  assert.deepEqual([r.kq.goi, r.kq.conLai, r.kq.ghi, r.goi.length], [3, 9, 3, 4]);
});
test("đọc gộp không xét được trần: lỗi ra tới lệnh, không dòng nào vào sổ gọi", async () => {
  const r = await luot(3, 1, () => KHONG());
  assert.ok(r.kq instanceof LoiTranKhongDocDuoc, String(r.kq));
  assert.deepEqual([r.goi.length, r.so.length, r.ghi.length], [1, 0, 0]);
});

test("bước đêm: vắng --tran-ngay-usd thì không còn trần riêng", () => {
  assert.equal(docCoHangNgay([], {}).tranNgayUsd, null);
  assert.equal(docCoHangNgay(["--tran-ngay-usd", "7"], {}).tranNgayUsd, 7);
  assert.equal(docCoBu(["--tu", "2026-12-01", "--den", "2026-12-02"], {}).tranNgayUsd, null);
});

test("lô nhãn bạc và lô đọc ảnh: hết trần chung thì dừng, giữ phần đã đọc; không xét được trần thì ném", async () => {
  const nhan = { cost_usd: 0.001, error_kind: null, listing_intent: "offer" } as unknown as Nhan;
  const bai = [0, 1, 2].map((i) => ({ post_id: `p${i}`, text: "x", text_hash: `h${i}` }));
  const lo = (loi: () => Error) => { let i = 0; return chayLoNhan({ backend: "haiku", bai, runId: "r", tranUsd: 1, ghi: async () => 1, hoi: async () => { if (i++ === 1) throw loi(); return nhan; } }); };
  const a = await lo(HET);
  assert.deepEqual([a.nhan.length, a.daGhi, a.dungTran, /hết trần chung/.test(a.tranChung ?? "")], [1, 1, true, true]);
  await assert.rejects(lo(KHONG), LoiTranKhongDocDuoc);
  const anh = (loi: () => Error) => {
    let i = 0;
    return chayLoAnh({
      model: "haiku", runId: "r", tranUsd: 1, ghi: async () => 1,
      bai: [0, 1, 2].map((k) => ({ post_id: `p${k}`, text_hash: `h${k}`, text: "", anh: [{ sha256: `s${k}`, tep: "", mime: "" }] })) as never,
      hoi: async () => { if (i++ === 1) throw loi(); return { json_ok: true, error_kind: null, latency_ms: 1, cost_usd: 0.001, chi_usd: 0.001, truong_la: [] } as unknown as KetQuaAnh; },
    });
  };
  const b = await anh(HET);
  assert.deepEqual([b.dong.length, b.soGoi, b.dungTran, /hết trần chung/.test(b.tranChung ?? "")], [1, 1, true, true]);
  await assert.rejects(anh(KHONG), LoiTranKhongDocDuoc);
});

test("cửa một lời: lỗi trần giữ nguyên lớp kể cả khi SDK bọc, và ra khỏi cửa kèm thông điệp", () => {
  for (const [e, lop] of [[HET(), "het-tran-chung"], [KHONG(), "tran-khong-doc-duoc"]] as const) {
    const g = ganLop(new Error("bọc", { cause: e }));
    assert.equal(g.lop, lop);
    assert.ok(thongDiep(g).includes(e.message.slice(0, 60)), thongDiep(g));
  }
});
