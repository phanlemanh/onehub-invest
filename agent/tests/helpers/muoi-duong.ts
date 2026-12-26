// muoi-duong.ts — HT87 E1: chạy từng đường gọi model của kho bằng bộ gọi THẬT tới máy chủ giả, đếm yêu cầu của mỗi đường. Chạy thành tiến
// trình riêng để đo được cả bản mã bị sửa (dot-bien.ts). In một dòng JSON: [{ ten, yeuCau, lop, soGhi }].
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hoiCong } from "../../src/agents/cong-anh.js";
import { enrichTextAgent } from "../../src/agents/enrich-text.js";
import { hoiBai } from "../../src/agents/nhan-bac-s03.js";
import { hoiAnh } from "../../src/agents/vlm-anh-s03.js";
import { docMot, goiModelThat } from "../../src/enrich/cham-bong/doc.js";
import { hoiGop } from "../../src/enrich/doc-gop-s03/doc.js";
import { hoiDoc } from "../../src/enrich/doc-toan-bo.js";
import { gomMu } from "../../src/enrich/gom-mu-s03/gom.js";
import { moCua } from "../../src/runtime/cua.js";
import { runAgent } from "../../src/runtime/loop.js";
import { timLoiTran } from "../../src/runtime/tran-chung.js";
import { moAnthropic, moGateway } from "./gateway-gia.js";

(globalThis as { AI_SDK_LOG_WARNINGS?: boolean }).AI_SDK_LOG_WARNINGS = false;
const HAIKU = "anthropic/claude-haiku-5.5";
const GIA = { vao: 0.1, ra: 0.5 };
const DUONG = ["anthropic", "gateway"] as const;
const an = await moAnthropic();
const gw = await moGateway();
Object.assign(process.env, { ANTHROPIC_BASE_URL: an.url, ANTHROPIC_API_KEY: "khoa-gia", AI_GATEWAY_BASE_URL: gw.url, AI_GATEWAY_API_KEY: "khoa-gia" });
let soGhi = 0;
const recordCall = async () => { soGhi++; };
const the = { post_id: "p", text_hash: "h", group_name: null, group_note: null, text: "Bán căn", anh: [], anh_thieu: 0 };
const ban = (ma: string) => ({ ma, nguoi: "N01", sender_id: "s", chu: "bán căn", so_lan: 1, dau: new Date(0), cuoi: new Date(0), post_ids: [], offer_ids: [], bai_tin_max: 3 });
const mau = { tuan: "2026-W49", ban: [ban("N01-1"), ban("N01-2")], tang: {} as never, loai: { thieu_sender: 0, bai_thu: 0, khong_tin: 0 } };
const tam = mkdtempSync(join(tmpdir(), "ht87-muoi-"));
writeFileSync(join(tam, "the.jsonl"), JSON.stringify({ item_id: 1, split: "dev", stratum: null, ...the, so_link_khac: 0, loai_bai: [] }) + "\n");

/** Đường nào có hai lối thì chạy cả hai; mỗi phần tử là một lời. */
const CHAY: Record<string, (() => Promise<unknown>)[]> = {
  "doc-gop": DUONG.map((duong) => () => hoiGop({ gateway: HAIKU, duong, gia: GIA, the, recordCall })),
  "gom-tuan": DUONG.map((d) => () => gomMu({ mau, n: { khoa: "haiku", gateway: HAIKU, duong: [d], gia: GIA, o: [] }, tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall }).then((k) => {
    // gomMu không ném khi hết trần chung: trả mã 3 kèm thông điệp của lớp trần.
    if (k.ma === 3 && /hết trần chung/.test(k.dong.join())) throw Object.assign(new Error(k.dong.join()), { lop: "het-tran-chung" });
  })),
  "cham-bong": DUONG.map((d) => () => docMot({ model: { khoa: "haiku", gateway: HAIKU, duong: [d], gia_vao: 0.1, gia_ra: 0.5 }, dauVao: { text: "bán căn", group_name: null, o: ["bedrooms"] }, goi: goiModelThat, recordCall, trace: "t" })),
  "doc-toan-bo": [() => hoiDoc("bán căn", { recordCall })],
  "nhan-bac": [() => hoiBai("haiku", "bán căn", { recordCall }), () => hoiBai("decisions", "bán căn", { recordCall })],
  "cong-anh": [() => hoiCong({ model: "haiku", cau_hoi: "?", anh_webp_base64: "AAAA" }, { recordCall })],
  "doc-anh": [() => hoiAnh("haiku", { bytes: new Uint8Array(4), mime: "image/webp" }, { recordCall })],
  "vong-agent": [() => runAgent({ ...enrichTextAgent, tools: {} }, "bán căn", {}, { recordCall })],
  "cua-bt9": [() => moCua("label-nhap-ghep", { recordCall }).goi({ system: "s", input: "x" })],
  "thu-ba-model": [async () => {
    // Lệnh chạy ở tiến trình của nó; máy chủ giả vẫn ở đây nên phải chờ không chặn vòng sự kiện.
    const p = spawn(process.execPath, ["--import", "tsx", "scripts/doc-gop-3-model-s03.ts", "chay", "--model", "haiku"], { env: { ...process.env, DO3_OUT: tam }, stdio: ["ignore", "ignore", "pipe"] });
    let loi = "";
    p.stderr.on("data", (d) => (loi += d));
    const ma = await new Promise((r) => p.on("close", r));
    if (ma === 4 && /hết trần chung/.test(loi)) throw Object.assign(new Error(loi), { lop: "het-tran-chung" });
    if (ma !== 0) throw new Error(`mã ${ma}: ${loi}`);
  }],
};
const chi = process.argv[2]?.split(",");
const kq = [];
for (const [ten, ds] of Object.entries(CHAY)) {
  if (chi && !chi.includes(ten)) continue;
  for (const f of ds) {
    an.datLai(); gw.datLai(); soGhi = 0;
    const lop = await f().then(() => null, (e) => timLoiTran(e)?.lop ?? (e as { lop?: string }).lop ?? String(e));
    kq.push({ ten, yeuCau: an.yeuCau.length + gw.yeuCau.length, lop, soGhi });
  }
}
console.log(JSON.stringify(kq));
await an.dong();
await gw.dong();
rmSync(tam, { recursive: true, force: true });
process.exit(0);
