// GT5 AC-7 — ca thuần cho luật đường nối (gt5-duong-noi.mjs). Lượt nạp giả lập bằng bộ gán khoá thật của pipeline
// (offer-key.mjs, hàm thuần) và đối soát viết lại theo 101; luật đo phải xanh trên mọi lượt hợp lệ và đỏ đúng chỗ khi phá.
import { test } from "node:test";
import assert from "node:assert/strict";
import { assignOfferIds } from "../../../pipeline/lib/offer-key.mjs";
import { khoaMoi, xetNoi, xetThuaKe } from "./gt5-duong-noi.mjs";

// Một lượt: banGhi (Map offer_id → {osk, retired, posts, sup}) + nhóm bài → banGhi sau lượt (đối soát 101).
function luot(banGhi, nhom) {
  const existing = [...banGhi].map(([offer_id, r]) => ({ offer_id, originating_system_key: r.osk, post_ids: r.posts, retired_at: r.retired ? "x" : null }));
  const khoa = assignOfferIds("S03", nhom.map((ps) => ({ posts: ps.map((p) => ({ post_id: p, posted_at: `2026-01-01T00:00:${p.padStart(2, "0")}Z` })) })), existing);
  const truoc = new Map([...banGhi].map(([k, r]) => [k, { ...r, posts: [...r.posts] }]));
  const sau = new Map(truoc);
  const songMoi = new Set();
  nhom.forEach((ps, i) => { sau.set(khoa[i].offer_id, { osk: khoa[i].originating_system_key, retired: false, posts: [...ps], sup: null }); songMoi.add(khoa[i].offer_id); });
  for (const [k, r] of truoc) {
    if (r.retired || songMoi.has(k)) continue;
    let y = null, ny = 0;
    for (const t of [...songMoi].sort()) { const n = sau.get(t).posts.filter((p) => r.posts.includes(p)).length; if (n > ny) { y = t; ny = n; } }
    sau.set(k, { ...r, retired: true, sup: y });
  }
  return sau;
}
const chup = (bg) => Object.fromEntries([...bg].filter(([, r]) => !r.retired).map(([k, r]) => [k, [...r.posts].sort()]));
const banGhiJson = (bg) => Object.fromEntries([...bg].map(([k, r]) => [k, [r.osk, r.retired ? 1 : 0, r.posts]]));
const nay = (bg) => [...bg].map(([offer_id, r]) => ({ offer_id, retired_at: r.retired ? "x" : null, superseded_by: r.sup }));
const song = (bg) => new Map([...bg].filter(([, r]) => !r.retired).map(([k, r]) => [k, r.posts]));
const do1 = (truoc, sau, chuoi = false) => ({ ...xetNoi(chup(truoc), nay(sau), song(sau), chuoi), thuaKe: chuoi ? [] : xetThuaKe(banGhiJson(truoc), song(sau)).viPham });

function ngauNhien(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
function chiaNhom(r, bai) { const n = []; for (const p of bai) { if (n.length && r() < 0.55) n[Math.floor(r() * n.length)].push(p); else n.push([p]); } return n.filter((g) => g.length); }

test("ba lượt ngẫu nhiên hợp lệ: 0 treo, 0 nối sai đích, 0 vi phạm thừa kế; theo chuỗi qua cả ba lượt cũng xanh", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const r = ngauNhien(seed);
    const bai = Array.from({ length: 6 + Math.floor(r() * 14) }, (_, i) => String(i + 1));
    let bg = new Map();
    const lich = [];
    for (let l = 0; l < 3; l++) {
      const conBai = bai.filter(() => r() > 0.15);
      const sau = luot(bg, chiaNhom(r, conBai));
      const kq = do1(bg, sau);
      assert.deepEqual([kq.treo, kq.saiDich, kq.thuaKe], [[], [], []], `seed ${seed} lượt ${l}`);
      lich.push(bg); bg = sau;
    }
    const kq = do1(lich[1], bg, true);
    assert.deepEqual(kq.treo, [], `seed ${seed} theo chuỗi`);
  }
});

// Ca cố định: A={1,2,3}, B={4,5} sống; lượt sau gom {1,2,4}, {3}, {5}.
const KA = khoaMoi("1"), KB = khoaMoi("4");
const nen = () => new Map([[KA, { osk: "1", retired: false, posts: ["1", "2", "3"], sup: null }], [KB, { osk: "4", retired: false, posts: ["4", "5"], sup: null }]]);

test("ca cố định hợp lệ: tin nhiều bài chung thừa kế khoá, tin nghỉ nối tin nhận nhiều bài nhất", () => {
  const sau = luot(nen(), [["1", "2", "4"], ["3", "6"], ["5"]]);
  const kq = do1(nen(), sau);
  assert.deepEqual([kq.treo, kq.saiDich, kq.thuaKe], [[], [], []]);
  const ma = (p) => [...song(sau).keys()].find((k) => sau.get(k).posts.includes(p));
  assert.equal(ma("1"), KA, "{1,2,4} chung 2 bài với A, 1 với B: thừa kế A");
  assert.equal(ma("5"), KB, "{5} chung 1 bài với B, A đã bị nhận: thừa kế B");
});

test("đỏ: superseded_by trỏ tin sống không phải tin nhận nhiều bài nhất — ghim offer_id", () => {
  const sau = luot(nen(), [["1", "2", "3"], ["4"], ["5", "9"]]);
  // B nghỉ? không: {4} hoặc {5,9} thừa kế B. Phá: cho A nghỉ và trỏ tin không chung bài.
  const t = [...song(sau).keys()].find((k) => sau.get(k).posts.includes("9"));
  sau.set(KA, { ...sau.get(KA), retired: true, sup: t });
  const kq = do1(nen(), sau);
  assert.equal(kq.saiDich.length, 1); assert.match(kq.saiDich[0], new RegExp(`^${KA} `));
});

test("đỏ: superseded_by trỏ tin đã nghỉ — ghim offer_id; theo chuỗi thì dừng ở tin không sống cũng đỏ", () => {
  const truoc = nen();
  const sau = luot(truoc, [["1", "2", "3", "4", "5"], ["6"]]);
  assert.equal(sau.get(KB).retired, true, "ca cần B nghỉ");
  const t6 = [...song(sau).keys()].find((k) => sau.get(k).posts.includes("6"));
  sau.set(t6, { ...sau.get(t6), retired: true, sup: KA });
  sau.set(KB, { ...sau.get(KB), sup: t6 });
  const kq = do1(truoc, sau);
  assert.ok(kq.saiDich.some((x) => x.startsWith(`${KB} `)), kq.saiDich.join("|"));
  sau.set(t6, { ...sau.get(t6), sup: KB }); // vòng lặp B → t6 → B
  assert.ok(do1(truoc, sau, true).treo.some((x) => x.startsWith(`${KB} `)));
});

test("đỏ: tin nghỉ không nối mà bài còn trong tin sống — treo", () => {
  const sau = luot(nen(), [["1", "2", "3", "4", "5"]]);
  assert.equal(sau.get(KB).retired, true, "ca cần B nghỉ");
  assert.deepEqual(do1(nen(), sau).treo, []);
  sau.set(KB, { ...sau.get(KB), sup: null });
  assert.ok(do1(nen(), sau).treo.some((x) => x.startsWith(`${KB} `)));
});

test("xanh: tin nghỉ rời kho (không bài nào còn) không nối — rời kho, không treo", () => {
  const sau = luot(nen(), [["1", "2", "3"]]);
  const kq = do1(nen(), sau);
  assert.deepEqual([kq.treo, kq.saiDich, kq.roiKho], [[], [], [KB]]);
});

test("đỏ: hai tin sống đổi khoá cho nhau — vi phạm thừa kế ghim tin", () => {
  const sau = luot(nen(), [["1", "2", "3"], ["4", "5"]]);
  const a = sau.get(KA), b = sau.get(KB);
  sau.set(KA, { ...b }); sau.set(KB, { ...a });
  const kq = do1(nen(), sau);
  assert.ok(kq.thuaKe.length >= 1, "phải có vi phạm");
  assert.ok(kq.thuaKe.every((x) => x.startsWith(`${KA} `) || x.startsWith(`${KB} `)));
});

test("đỏ: tin lẽ ra thừa kế khoá cũ mà nhận khoá mới — vi phạm thừa kế", () => {
  const sau = luot(nen(), [["1", "2", "3"], ["4", "5"]]);
  const b = sau.get(KB); sau.delete(KB);
  const moi = khoaMoi("5");
  sau.set(moi, { ...b, osk: "5" });
  sau.set(KB, { osk: "4", retired: true, posts: ["4", "5"], sup: moi });
  const kq = do1(nen(), sau);
  assert.ok(kq.thuaKe.some((x) => x.startsWith(`${moi} `)), kq.thuaKe.join("|"));
  assert.ok(kq.saiDich.length === 0 && kq.treo.length === 0);
});

test("hoà số bài: đích là offer_id nhỏ nhất", () => {
  const truoc = new Map([[KA, { osk: "1", retired: false, posts: ["1", "2"], sup: null }]]);
  const sau = luot(truoc, [["1", "7"], ["2", "8"]]);
  const t = [...song(sau).keys()].sort();
  if (!sau.get(KA).retired) return; // A được thừa kế — ca không áp
  assert.equal(sau.get(KA).sup, t[0]);
  sau.set(KA, { ...sau.get(KA), sup: t[1] });
  assert.equal(do1(truoc, sau).saiDich.length, 1);
});
