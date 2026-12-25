// sach-luong.mjs — luồng của sach.mjs: đọc bản thu thật, tìm lá nào trùng giá trị của bộ mẫu. Trả chỉ số, không trả giá trị —
// trừ khi luồng chính xin mồi cho chiều đỏ: mồi ở lại trong bộ nhớ, không in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parentPort, workerData } from "node:worker_threads";
import { gunzipSync } from "node:zlib";

const { ds, giaTri, moiCap = [] } = workerData;
const moi9 = new Set(moiCap);
const tap = new Map(Object.entries(giaTri).map(([k, v]) => [k, new Map(v.map((x, i) => [x, i]))]));
const CHU3 = /^\p{L}{3}$/u, SO5 = /^[1-9]\d{4}$/;
for (const b of ds) {
  const m = JSON.parse(readFileSync(join(b.duong, "manifest.json"), "utf8"));
  const t = tap.get(b.cap) ?? new Map();
  const trung = new Set(), ngoai = new Set();
  const moi = {};
  let muc = 0, la = 0;
  const di = (v) => {
    if (v === null || typeof v === "boolean" || v === "") return;
    if (typeof v === "object") { if (Array.isArray(v)) v.forEach(di); else for (const [k, x] of Object.entries(v)) { xet(k); di(x); } return; }
    la++;
    xet(String(v), true);
  };
  const xet = (s, laGiaTri) => {
    const i = t.get(s);
    if (i !== undefined) trung.add(i);
    if (moi9.has(s)) ngoai.add(s);
    if (laGiaTri && b.xinMoi) { if (!moi.chu && CHU3.test(s)) moi.chu = s; if (!moi.so && SO5.test(s)) moi.so = s; }
  };
  for (const f of m.files ?? []) {
    if (!/^items-\d+\.json\.gz$/.test(f.name)) continue;
    const d = JSON.parse(gunzipSync(readFileSync(join(b.duong, f.name))).toString("utf8"));
    for (const it of Array.isArray(d) ? d : d.items ?? []) { muc++; if (it) di({ sourceId: it.sourceId, payload: it.payload, meta: it.meta, seller: it.seller }); }
  }
  parentPort.postMessage({ i: b.i, muc, la, trung: [...trung], ngoai: ngoai.size, moi });
}
