// labels-anh-lan-dang.test.tsx — hồ sơ _acceptance/lop-bai-dang-chung, E8 (AC-7): thẻ gắn nhãn hiện «M ảnh cùng album».
// Fixture `ghep` là đầu ra thật của ghepChoMau (pipeline/lib/ghep-mau.mjs) trên bài mang album_meta rút qua bộ nạp GT0 (albumMetaOf);
// riêng lát cũ là khuôn cột trước GT2 (bốn khoá, không cach), mã bài giả. Không DB, không mạng.
import { test } from "node:test"
import assert from "node:assert/strict"

import { JSDOM } from "jsdom"
import { createElement } from "react"

import { docGhep, ghepHien, type GhepHien } from "../src/lib/labels-anh"
import { ghepChoMau as ghepChoMauThat } from "../../pipeline/lib/ghep-mau.mjs"
import { albumMetaOf as albumMetaOfThat } from "../../pipeline/import-airbnb.mjs"

const ghepChoMau = ghepChoMauThat as unknown as (i: { item_id: string; ref_id: string }[], p: unknown[]) => Map<string, unknown>
const albumMetaOf = albumMetaOfThat as unknown as (item: unknown) => Record<string, unknown> | null

const t = (s: number) => new Date(Date.UTC(2099, 3, 4, 3, 0, s)).toISOString()
const URL_ANH = (n: string) => `https://cdn.example.test/${n}.jpg`
const bai = (post_id: string, s: number, nguoi: string, text: string) => ({ post_id, text, posted_at: t(s), sender_id: nguoi, conversation_id: "g1" })
const anh = (post_id: string, s: number, nguoi: string, album?: { gl: string; thu: string; tong: number }) => ({
  ...bai(post_id, s, nguoi, URL_ANH(post_id)),
  ...(album ? { album_meta: albumMetaOf({ meta: { albumMeta: { group_layout_id: album.gl, id_in_group: album.thu, total_item_in_group: album.tong } } }) } : {}),
})
// Mã bài cố ý dài và lạ để phép «vắng trong HTML» không trùng nhầm chữ khác của thẻ.
const POSTS = [
  bai("PID-CHU-ALBUM", 0, "n1", "Cho thuê 2PN"), anh("PID-ANH-ALBUM-1", 10, "n1", { gl: "gl-1", thu: "1", tong: 2 }),
  anh("PID-ANH-ALBUM-2", 11, "n1", { gl: "gl-1", thu: "2", tong: 2 }), anh("PID-ANH-ALBUM-GIO", 20, "n1"),
  bai("PID-CHU-GIO", 1000, "n2", "Bán 1PN"), anh("PID-ANH-GIO", 1005, "n2"),
  anh("PID-ANH-KHONG-CHU-1", 2000, "n3", { gl: "gl-2", thu: "1", tong: 3 }), anh("PID-ANH-KHONG-CHU-2", 2001, "n3", { gl: "gl-2", thu: "2", tong: 3 }),
  anh("PID-ANH-KHONG-CHU-3", 2002, "n3", { gl: "gl-2", thu: "3", tong: 3 }),
]
const G = ghepChoMau([["album", "PID-ANH-ALBUM-1"], ["suy-ra", "PID-ANH-GIO"], ["khong-chu", "PID-ANH-KHONG-CHU-1"]]
  .map(([item_id, ref_id]) => ({ item_id, ref_id })), POSTS)
// Vòng 3 (REJECT: M = N = 2 không phân biệt nhãn lấy số từ đâu): lần album có 3 ảnh (2 cùng album + 1 ghép theo giờ) → N = 3, M = 2;
// lần không chữ có M = 3 mà thẻ chỉ có 2 tệp ảnh (tệp thiếu trên đĩa) → nhãn album phải theo so_anh_album, không theo số ảnh của thẻ.
// Khuôn cột `ghep` trước GT2 (PL28): bốn khoá, không cach, so_anh_album, luat.
const LAT_CU = { chu_ref: "PID-CU-CHU", anh_refs: ["PID-CU-ANH-1", "PID-CU-ANH-2"], so_chu_gan: 1, trung_voi: null }
const DAU_VAO: Record<string, unknown> = { album: G.get("album"), "suy-ra": G.get("suy-ra"), "khong-chu": G.get("khong-chu"), "lat-cu": LAT_CU }
const hien = (k: string): GhepHien | null => ghepHien(docGhep(DAU_VAO[k]))
const duong = (n: number) => Array.from({ length: n }, (_, i) => `/api/zalo-media?nhan=1&anh=${i}`)

async function mo() {
  const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost/ops/labels", pretendToBeVisual: true })
  const w = dom.window as unknown as Record<string, unknown>
  Object.assign(globalThis, {
    window: w, document: w.document, HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node, HTMLImageElement: w.HTMLImageElement,
    getComputedStyle: w.getComputedStyle, MutationObserver: w.MutationObserver, Event: w.Event, MouseEvent: w.MouseEvent, KeyboardEvent: w.KeyboardEvent,
    requestAnimationFrame: (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 0), cancelAnimationFrame: clearTimeout,
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} }, IS_REACT_ACT_ENVIRONMENT: true,
  })
  Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true })
  const { act } = await import("react")
  const { createRoot } = await import("react-dom/client")
  const { AnhBai } = await import("../src/components/ops/labels/anh-bai")
  const el = dom.window.document.getElementById("root")!
  const root = createRoot(el)
  const q = (s: string) => dom.window.document.querySelector(s) as unknown as HTMLElement | null
  const render = (p: Parameters<typeof AnhBai>[0]) => act(async () => { root.render(createElement(AnhBai, p)) })
  return { q, render, html: () => el.innerHTML, dong: () => act(async () => root.unmount()) }
}

test("fixture: ba lát mới là đầu ra thật của lớp lần đăng, lát cũ không có cach", () => {
  assert.deepEqual(DAU_VAO.album, { ...(DAU_VAO.album as object), cach: "album", so_anh_album: 2, luat: "lan-dang@1" })
  assert.equal((DAU_VAO.album as unknown as { anh_refs: string[] }).anh_refs.length, 3, "fixture: lần album phải có N = 3 ≠ M = 2")
  assert.equal((DAU_VAO["suy-ra"] as { cach: string }).cach, "suy-ra")
  assert.deepEqual(DAU_VAO["khong-chu"], { ...(DAU_VAO["khong-chu"] as object), chu_ref: null, cach: "album", so_anh_album: 3 })
  assert.deepEqual(docGhep(LAT_CU), { ...LAT_CU, cach: null, so_anh_album: 0, luat: null })
})

test("trạng thái album: «Ghép suy ra · N ảnh» và «M ảnh cùng album»", async () => {
  const d = await mo()
  await d.render({ anh: duong(3), soLinkKhac: 0, coChu: true, ghep: hien("album") })
  assert.match(d.q("[data-labels-ghep]")!.textContent!, /Ghép suy ra · 3 ảnh/)
  assert.equal(d.q("[data-labels-ghep-album]")?.textContent, "2 ảnh cùng album", "trạng thái album: nhãn album phải là M = so_anh_album, không phải N")
  await d.dong()
})

test("trạng thái suy ra theo giờ: «Ghép suy ra», không nhãn album", async () => {
  const d = await mo()
  await d.render({ anh: duong(1), soLinkKhac: 0, coChu: true, ghep: hien("suy-ra") })
  assert.match(d.q("[data-labels-ghep]")!.textContent!, /Ghép suy ra · 1 ảnh/)
  assert.equal(d.q("[data-labels-ghep-album]"), null, "trạng thái suy ra: hiện nhãn album")
  await d.dong()
})

test("trạng thái không chữ có album: «Không có tin chữ trong 2 phút» và nhãn album", async () => {
  const d = await mo()
  await d.render({ anh: duong(2), soLinkKhac: 0, coChu: false, ghep: hien("khong-chu") })
  assert.equal(d.q("[data-labels-ghep]"), null)
  assert.match(d.q("[data-labels-ghep-khong-chu]")!.textContent!, /Không có tin chữ trong 2 phút/)
  assert.equal(d.q("[data-labels-ghep-album]")?.textContent, "3 ảnh cùng album", "trạng thái không chữ có album: nhãn album phải là M = so_anh_album, không phải số ảnh của thẻ")
  await d.dong()
})

test("trạng thái lát cũ: thẻ như trước GT2, không nhãn album", async () => {
  const d = await mo()
  assert.deepEqual(hien("lat-cu"), { suyRa: true, soChuGan: 1, khongChu: false }, "trạng thái lát cũ: khuôn hiện đổi")
  await d.render({ anh: duong(2), soLinkKhac: 0, coChu: true, ghep: hien("lat-cu") })
  assert.match(d.q("[data-labels-ghep]")!.textContent!, /Ghép suy ra · 2 ảnh/)
  assert.equal(d.q("[data-labels-ghep-album]"), null, "trạng thái lát cũ: hiện nhãn album")
  await d.dong()
})

test("mã bài không xuống HTML, kể cả data-* và title", async () => {
  const d = await mo()
  for (const k of Object.keys(DAU_VAO)) {
    const vao = JSON.stringify(DAU_VAO[k])
    const ma = [...vao.matchAll(/PID-[A-Z0-9-]+/g)].map((m) => m[0])
    assert.ok(ma.length >= 2, `đối chứng ${k}: đầu vào phải mang mã bài`)
    await d.render({ anh: duong(2), soLinkKhac: 0, coChu: k !== "khong-chu", ghep: hien(k) })
    const html = d.html()
    assert.ok(html.length > 0)
    for (const id of ma) assert.ok(!html.includes(id), `mã bài ${id} lộ trong HTML của thẻ ${k}`)
  }
  await d.dong()
})
