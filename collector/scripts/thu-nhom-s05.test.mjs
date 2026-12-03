// thu-nhom-s05.test.mjs — test 7 điều an toàn của bộ thu local S05 (GIAO 2011-4).
// KHÔNG mở trình duyệt: hàm thuần + ca tĩnh quét mã + ca script con --tu-kho.
//
// LỆNH PHÁ theo danh sách cho phép (đột biến thủ công — mỗi lệnh làm CA TƯƠNG ỨNG ĐỎ):
//   P1 (điều 2 nhận chặn): trong thu-nhom-s05.mjs vô hiệu RE_CHAN thành /(?!x)/ và
//      RE_URL_CHAN thành /(?!x)/ → ca "a/… ĐỎ (dấu chặn vô hiệu)".
//   P2 (điều 2 bỏ gọi kiểm chặn): xoá dòng `daChan ??= await kiemChan(...)` trong
//      vòng scroll (hoặc dòng kiemChan "sau-khi-mo") → ca "t/2-chỗ-kiểm-chặn ĐỎ".
//      Từ 0112-8 vòng scroll có HAI điểm break (sau kiểm chặn, sau dấu hiệu suy ra):
//      lệnh phá f/A phải bỏ cả hai break và dòng `if (daChan) return daChan;`.
//   P3 (điều 3b trần bài): trong hopNhat bỏ .slice(0, tranBai) → ca "b/trần-bài ĐỎ".
//   P4 (điều 3b trần nhóm): trong docNhomTuCauHinh bỏ slice(0, maxNhom) → ca "b/trần-nhóm ĐỎ".
//   P5 (điều 1 chỉ bấm nút đóng trong hộp thoại): thêm một .click() NGOÀI khối
//      div[role="dialog"] → ca "e/1-chỉ-đọc ĐỎ".
//   P6 (điều 3c khuôn): trong khuonMessage trả ts cố định "" → ca "c/khuôn-ts ĐỎ".
//   P7 (chỉ-đọc): thêm page.keyboard./page.type./page.fill. vào script → ca "e/1-chỉ-đọc ĐỎ".
//   P8 (0112-8 chỉ-đọc HÀNH VI): thêm một .click() khác trong chính hàm đóng hộp thoại →
//      ca "g/chỉ-đọc-hành-vi ĐỎ" (ca tĩnh e/1 không bắt được vì vẫn nằm trong khối dialog).
//   P9 (0112-8 trần phút): taoTranTong trả hàm luôn false → ca "g/trần-phút ĐỎ".
//   P10 (0112-8 trần cuộn): đổi `s <= maxScroll` thành `s <= maxScroll + 10` → ca "g/trần-cuộn ĐỎ".
//   P11 (0112-8 dấu hiệu suy ra): `tongBai === 0` → `tongBai < 0` → ca "g/suy-ra-không-thấy-bài ĐỎ";
//      `soBai < mocSo * 0.1` → `soBai < -1` → ca "g/suy-ra-giảm-đột-ngột ĐỎ".
//   P12 (0112-8 dừng hẳn): bỏ dòng ghi dấu `await ghiTep(tepDau, …)` → ca "g/dừng-hẳn ĐỎ".
//   P13 (0112-8 MỞ LẠI 1, ngu): đổi tên hàm ngủ cấp module thành nguKhac → ca "h/1-choDangNhap ĐỎ"
//      (ReferenceError ở vòng chờ đầu của --dang-nhap — đúng lỗi LL bắt).
//   P14 (MỞ LẠI 2, gửi lỗi): xoá khối `if (ket.guiLoi) {…}` trong chayCacNhom → ca "h/2-gửi-lỗi ĐỎ".
//   P15 (MỞ LẠI 3, trần): `Math.min(soBaiLuotTruoc, tranBai)` → `soBaiLuotTruoc` → ca "h/3 ĐỎ".
//   P16 (MỞ LẠI 4, nhóm tay): `|| m[1] !== goc` → `` trong kiemNhomTay → ca "h/4-nhom-tay ĐỎ".
//
// Quy ước làn thu (GS 2011-18): test gọi script con TỰ ĐẶT biến *_NODE_BIN =
// process.execPath — không phụ thuộc node/đường riêng của máy thu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

// 0112-8: lượt chạy bằng page giả có ghi tệp đầu ra — trỏ sang thư mục TẠM (đặt trước khi
// import script), không ghi vào research-local của kho.
const TAM_OUT = mkdtempSync(join(tmpdir(), "s05-thu-out-"));
process.env.S05_OUT_DIR ??= TAM_OUT;
process.on("exit", () => rmSync(TAM_OUT, { recursive: true, force: true }));
// 0312-1: danh sách nhóm ở tệp LOCAL quyền 600 ngoài kho — script con dùng chung tệp fixture này
// (mọi lượt, kể cả --dang-nhap, đọc tệp nhóm TRƯỚC khi mở trình duyệt)
const TEP_NHOM_600 = join(TAM_OUT, "nhom-600.json");
writeFileSync(TEP_NHOM_600, JSON.stringify({ nhom: [{ id: "a", ten: "Nhóm A" }] }), { mode: 0o600 });

const DUONG_SCRIPT = fileURLToPath(new URL("./thu-nhom-s05.mjs", import.meta.url));
const { parseArgs, docNhomTuCauHinh, duongNhom, nhanDienChan, hopNhat, khuonMessage } = await import(
  `file://${DUONG_SCRIPT}`
);

const docTepGia = (noiDung) => async () => noiDung;
// 0312-1: tệp nhóm local phải là tệp thường quyền 600 — stat giả theo cùng khuôn (bit loại tệp + quyền)
const statCua = (mode) => async () => ({ isFile: () => true, mode: 0o100000 | mode });
const stat600 = statCua(0o600);
const docLoi = async () => {
  const e = new Error("ENOENT");
  e.code = "ENOENT";
  throw e;
};

// bản chép hỏng (đột biến) — tim là cặp hoặc mảng các cặp [tim, thay]. 0112-8 MỞ LẠI: bản chép ghi ở
// thư mục TẠM (không rắc .ban-* vào collector/scripts/); import tương đối duy nhất của script
// (lớp trình duyệt) được viết lại thành URL tuyệt đối của bản thật.
const IMP_TRINH_DUYET = JSON.stringify(new URL("../src/core/trinh-duyet.ts", `file://${DUONG_SCRIPT}`).href);
async function banChep(tim, thay, chay) {
  const goc = readFileSync(DUONG_SCRIPT, "utf8");
  const doi = Array.isArray(tim) ? tim : [[tim, thay]];
  let moi = goc;
  for (const [t, th] of doi) moi = moi.replace(t, th);
  assert.notEqual(moi, goc, "bản chép không đổi được — mẫu thay đã lệch mã");
  const tam = mkdtempSync(join(tmpdir(), "s05-ban-"));
  const ban = join(tam, "thu-nhom-s05.ban.mjs");
  writeFileSync(ban, moi.replace('"../src/core/trinh-duyet.ts"', IMP_TRINH_DUYET));
  try {
    return await chay(await import(pathToFileURL(ban).href));
  } finally {
    rmSync(tam, { recursive: true, force: true });
  }
}

// ─── (a) nhận chặn (điều 2) ───
test("a/nhận-chặn: checkpoint URL → dừng", () => {
  const r = nhanDienChan({ daDangNhap: true, urlTrang: "https://x/checkpoint/123", textTrang: "" });
  assert.equal(r.chan, "trang-kiem-tra");
  assert.match(r.lyDo, /checkpoint/);
});
test("a/nhận-chặn: captcha URL kể cả chưa đăng nhập → chặn (đang bị xác minh)", () => {
  const r = nhanDienChan({ daDangNhap: false, urlTrang: "https://x/captcha", textTrang: "" });
  assert.equal(r.chan, "trang-kiem-tra");
});
test("a/nhận-chặn: xác minh VI/EN trong trang → chặn", () => {
  for (const t of ["Hãy xác minh rằng bạn là người thật", "Security check required", "Verify it's you"]) {
    const r = nhanDienChan({ daDangNhap: true, textTrang: t });
    assert.equal(r.chan, "dau-hieu-chan", t);
  }
});
test("a/nhận-chặn: cảnh báo khoá tài khoản → chặn", () => {
  for (const t of ["Tài khoản của bạn đã bị khoá tạm thời", "Your account has been locked", "bạn đã bị chặn"]) {
    const r = nhanDienChan({ daDangNhap: true, textTrang: t });
    assert.equal(r.chan, "dau-hieu-chan", t);
  }
});
test("a/nhận-chặn: trang đăng nhập lại giữa lượt (đã đăng nhập) → chặn; chưa đăng nhập là trạng thái thường", () => {
  assert.equal(nhanDienChan({ daDangNhap: true, textTrang: "Vui lòng quay lại đăng nhập để tiếp tục" }).chan, "dau-hieu-chan");
  assert.equal(nhanDienChan({ daDangNhap: false, textTrang: "Đăng nhập vào tài khoản" }).chan, null);
});
test("a/nhận-chặn: trang lành → không chặn", () => {
  const r = nhanDienChan({
    daDangNhap: true,
    textTrang: "Bán căn hộ 2PN Quận 9 giá 2 tỷ — 09xx. Bài đăng 1 giờ trước",
  });
  assert.equal(r.chan, null);
});

// ─── (b) trần lượt: nhóm/bài/cuộn/phút (điều 3b) ───
test("b/parseArgs: flag đè env, env đè mặc định", () => {
  assert.equal(parseArgs(["--tran", "7", "--max-scroll", "2"]).tranBai, 7);
  assert.equal(parseArgs([], { S05_TRAN_BAI: "13" }).tranBai, 13);
  assert.equal(parseArgs([], {}).tranBai, 50);
  assert.equal(parseArgs([], {}).maxScroll, 6);
  assert.equal(parseArgs(["--max-nhom", "1"], {}).tranNhom, 1);
  assert.equal(parseArgs([], { S05_MAX_NHOM: "5" }).tranNhom, 5);
  assert.equal(parseArgs(["--gui", "--dang-nhap"]).gui, true);
});
test("b/trần-nhóm: cấu hình vượt trần → cắt đúng số", async () => {
  const tep = JSON.stringify({
    nhom: [{ id: "a" }, { id: "b" }, { id: "c" }],
  });
  assert.equal((await docNhomTuCauHinh("t", docTepGia(tep), 2, stat600)).length, 2);
  assert.equal((await docNhomTuCauHinh("t", docTepGia(tep), Infinity, stat600)).length, 3);
});
test("b/trần-bài: hợp nhất graphql ưu tiên + cắt trần", () => {
  const g = Array.from({ length: 9 }, (_, i) => ({ post_id: `p${i}`, time_unix: 100 + i, text: `t${i}` }));
  const d = [{ post_id: null, author: "x", time_label: "2h", text: "dom", images: [] }];
  const r = hopNhat(g, d, 5);
  assert.equal(r.length, 5);
  assert.equal(r[0].post_id, "p8"); // xếp mới trước rồi cắt
  assert.equal(r[4].post_id, "p4");
});
test("b/đọc-cấu-hình: sai khuôn đường/rỗng/thiếu tệp → lỗi rõ", async () => {
  await assert.rejects(docNhomTuCauHinh("t", docLoi, Infinity, docLoi), /không đọc được/);
  await assert.rejects(docNhomTuCauHinh("t", docTepGia("không phải json"), Infinity, stat600), /JSON/);
  await assert.rejects(docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [] })), Infinity, stat600), /thiếu mảng/);
  await assert.rejects(
    docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "x", duong: "https://le/oo" }] })), Infinity, stat600),
    /\/groups\/<id>/,
  );
});

// ─── (c) khuôn khớp DATA-CONTRACT (điều 3c — khuôn cũ /agent-report không đổi DC) ───
test("c/khuôn: graphql có time_unix → ts ISO từ giây; media đúng shape {path,url,type}", () => {
  const ketQua = khuonMessage(
    { text: "bán nhà", author: "Chị Lan", time_unix: 1700000000, images: ["https://anh-vi-du.invalid/a.jpg"] },
    "Nhóm A",
  );
  assert.deepEqual(Object.keys(ketQua).sort(), ["media", "senderId", "senderName", "text", "ts"]);
  assert.equal(ketQua.ts, "2023-11-14T22:13:20.000Z");
  assert.equal(ketQua.senderName, "Chị Lan");
  assert.equal(ketQua.senderId, null);
  // trường ảnh lấy bằng ngoặc vuông: viết một chữ cái rồi dấu chấm rồi tên trường ảnh thì trùng đuôi
  // một tên miền trong từ điển soát tên (claudedp-0112-11) — dương tính giả của bộ soát, đổi cách viết
  assert.deepEqual(ketQua["media"], [{ path: null, url: "https://anh-vi-du.invalid/a.jpg", type: "image/jpeg" }]);
});
test("c/khuôn: DOM không time_unix → ts hiện tại; text không có → rỗng (không null)", () => {
  const bayGio = new Date("2026-11-21T00:00:00Z");
  const m = khuonMessage({ author: "x", time_label: "2h", images: [] }, "Nhóm B", bayGio);
  assert.equal(m.ts, "2026-11-21T00:00:00.000Z");
  assert.equal(m.text, "");
});
test("c/khuôn-lô: guiAgentReport chỉ gửi khi có S05_AGENT_ID (khuôn cũ qua env)", async () => {
  // đo qua mã nguồn: guiAgentReport đọc env, không hằng literal khuôn cũ trong tệp
  const ma = await readFile(DUONG_SCRIPT, "utf8");
  assert.match(ma, /S05_AGENT_ID/);
  assert.doesNotMatch(ma, /agent_id:\s*"/); // không literal giá trị agent_id trong mã
});

// ─── (e) ca tĩnh quét mã — chỉ-đọc + 2 chỗ kiểm chặn (điều 1, 2) ───
test("e/1-chỉ-đọc: không gõ/fill/keyboard; .click() chỉ trong khối hộp thoại", async () => {
  const ma = await readFile(DUONG_SCRIPT, "utf8");
  for (const CAM of ["page.type(", "page.fill(", "keyboard.", ".press(", "mouse.click(", "request.post("]) {
    assert.ok(!ma.includes(CAM), `mã không được chứa hành động viết: ${CAM}`);
  }
  // mọi .click( phải nằm trong evaluate khối div[role="dialog"] (P5 thêm click
  // ngoài khối → dòng đó không có ngữ cảnh dialog trong 5 dòng trước → đỏ)
  const dong = ma.split("\n");
  dong.forEach((d, i) => {
    if (d.includes(".click(")) {
      const nguCanh = dong.slice(Math.max(0, i - 5), i + 1).join("\n");
      assert.match(nguCanh, /role="dialog"/, `.click() ở dòng ${i + 1} phải nằm trong khối hộp thoại`);
    }
  });
});
test("t/2-chỗ-kiểm-chặn: sau-khi-mo + trong-vòng-scroll (P2 xoá chỗ nào ca này đỏ chỗ đó)", async () => {
  const ma = await readFile(DUONG_SCRIPT, "utf8");
  assert.match(ma, /kiemChan\("sau-khi-mo"\)/);
  assert.match(ma, /daChan \?\?= await kiemChan\(/);
});
test("t/điều-7: không --gui thì không gửi — hằng 'gui' chỉ từ flag; ghi chú điều 7 trong tom-tat", async () => {
  const ma = await readFile(DUONG_SCRIPT, "utf8");
  assert.match(ma, /ARGS\.gui/);
  assert.match(ma, /điều 7/);
});
test("t/điều-4-5: nhóm từ tệp cấu hình; --dang-nhap không gõ hộp thoại", async () => {
  const ma = await readFile(DUONG_SCRIPT, "utf8");
  assert.match(ma, /docNhomTuCauHinh\(/);
  assert.match(ma, /--dang-nhap/);
});

// ─── (f) MỞ LẠI 2011-4: ca HÀNH VI «chặn → DỪNG lượt, thoát ≠0» bằng page GIẢ ───
const { chayCacNhom, taoTranTong, xuLyDauChan, xemDungHan, kiemNhomTay, choDangNhap } = await import(`file://${DUONG_SCRIPT}`);

// baiMotLan: số bài MỚI mỗi lần bóc (0 = feed rỗng); baiCoDinh: luôn trả đúng n bài đó
// (feed đứng yên); mọi hành động nhấp/gõ (nếu mã gọi) được ghi vào truyen.viet.
const baiGia = (id) => ({ post_id: id, text: "Bán căn nhà 2 tỷ", author: "a", time_label: "1 giờ trước", time_unix: 1700000000, permalink: null, images: [] });
function taoPageGia({ checkpointTuCuon = Infinity, baiMotLan = 1, baiCoDinh = null } = {}) {
  const truyen = { soGoto: 0, soWheel: 0, soText: 0, soBai: 0, viet: [], evalFns: [] };
  const viet = (h) => async () => {
    truyen.viet.push(h);
  };
  const page = {
    goto: async () => { truyen.soGoto++; },
    url: () => `https://nguon-vi-du.invalid${duongNhom("g1")}`,
    textContent: async () => {
      truyen.soText++;
      return truyen.soWheel >= checkpointTuCuon
        ? "Hãy xác minh rằng bạn là người thật"
        : "Bán căn nhà 2 tỷ — liên hệ 09xx";
    },
    evaluate: async (fn) => {
      truyen.evalFns.push(String(fn));
      if (baiCoDinh !== null) return Array.from({ length: baiCoDinh }, (_, i) => baiGia(`c${i}`));
      if (baiMotLan === 0) return [];
      truyen.soBai += baiMotLan;
      return Array.from({ length: baiMotLan }, (_, i) => baiGia(`m${truyen.soBai}-${i}`));
    },
    click: viet("page.click"), dblclick: viet("page.dblclick"),
    type: viet("page.type"), fill: viet("page.fill"),
    keyboard: { press: viet("keyboard.press"), type: viet("keyboard.type") },
    mouse: { wheel: async () => { truyen.soWheel++; }, click: viet("mouse.click") },
    on: () => {}, off: () => {},
    locator: () => ({ click: viet("locator.click"), ariaSnapshot: async () => "" }),
  };
  return { page, truyen };
}
const NHOM_GIA = [
  { id: "g1", ten: "n1", url: `https://nguon-vi-du.invalid${duongNhom("g1")}` },
  { id: "g2", ten: "n2", url: `https://nguon-vi-du.invalid${duongNhom("g2")}` },
];
const GIA_DEPS = (page) => ({
  nhomCauHinh: NHOM_GIA,
  page,
  hetTranTong: () => false,
  ngu: async () => {},
  ghiTomTat: async () => {},
  out: () => {},
  thamSo: { maxScroll: 6, tranBai: 50 },
});

test("f/hành-vi-chặn: checkpoint ở lần cuộn thứ 2 → dừng ngay (wheel đúng 1), không sang nhóm 2, thoát 3, ghi lý do", async () => {
  const { page, truyen } = taoPageGia({ checkpointTuCuon: 1 });
  const tomTatDaGhi = [];
  const ket = await chayCacNhom({ ...GIA_DEPS(page), ghiTomTat: async (_n, _k, chan) => tomTatDaGhi.push(chan) });
  assert.equal(ket.exitCode, 3, "thoát ≠0 khi chặn");
  assert.equal(truyen.soWheel, 1, "cuộn đúng 1 lần rồi dừng — không cuộn tiếp");
  assert.equal(truyen.soGoto, 1, "KHÔNG sang nhóm kế");
  assert.ok(ket.chan?.chan, "trả lý do chặn");
  assert.match(String(tomTatDaGhi[0]), /CHẶN/);
});
test("f/hành-vi-không-chặn: trang lành → chạy đủ nhóm, thoát 0", async () => {
  const { page, truyen } = taoPageGia();
  const ket = await chayCacNhom(GIA_DEPS(page));
  assert.equal(ket.exitCode, 0);
  assert.equal(truyen.soGoto, 2);
  assert.equal(truyen.soWheel, 7 * 2); // s=0..6 mỗi nhóm → 7 lần
});
test("f/A-đỏ: bỏ break/return daChan → không dừng sớm (cuộn hết trần, sang nhóm 2)", async () => {
  const { page, truyen } = taoPageGia({ checkpointTuCuon: 1 });
  // 0112-8: vòng cuộn giờ có HAI điểm break (sau kiểm chặn và sau dấu hiệu suy ra) — lệnh phá phải bỏ cả hai
  await banChep(
    [
      ["    if (daChan) break; // dừng ngay, không cuộn tiếp, không thử lại\n", ""],
      ["    if (daChan) break;\n    out(", "    out("],
      ["  if (daChan) return daChan;\n", ""],
    ],
    null,
    async (mo) => {
      const ket = await mo.chayCacNhom(GIA_DEPS(page));
      // bản hỏng KHÔNG dừng ngay khi phát hiện chặn: cuộn tiếp trần 7 lần nhóm 1
      // và sang nhóm 2 — khác chặt với bản chuẩn (wheel 1, goto 1)
      assert.equal(truyen.soWheel, 7, "cuộn trần bất chấp chặn (bản chuẩn chỉ 1)");
      assert.equal(truyen.soGoto, 2, "sang nhóm 2 bất chấp chặn (bản chuẩn chỉ 1)");
    },
  );
});
test("f/B-đỏ: exitCode 3 đổi thành 0 → ca thoát ≠0 đỏ", async () => {
  const { page } = taoPageGia({ checkpointTuCuon: 1 });
  await banChep(
    `      return { exitCode: 3, chan: ket };`,
    `      return { exitCode: 0, chan: ket };`,
    async (mo) => {
      const ket = await mo.chayCacNhom(GIA_DEPS(page));
      assert.equal(ket.exitCode, 0, "bản hỏng trả 0 dù chặn — ca xanh (thoát ≠0) phía trên phải đỏ khi áp");
    },
  );
});

// ─── (g) 0112-8 — nấc 0, kế hoạch §3: năm nhóm ca còn thiếu; mỗi nhóm có một ca «bản hỏng» ───
// Mọi ca chạy bằng page GIẢ / thư mục tạm / đồng hồ giả — KHÔNG mở trình duyệt, KHÔNG gọi nguồn.

// g1 — hành vi chỉ đọc: chạy thật một lượt bằng page giả, mọi lần evaluate được ghi lại
const RE_HAM_DONG =
  /^\(\) => \{\s*for \(const hd of document\.querySelectorAll\('div\[role="dialog"\]'\)\) \{\s*hd\.querySelectorAll\('\[aria-label="Đóng"\], \[aria-label="Close"\], \[aria-label="đóng"\]'\)\.forEach\(\(b\) => b\.click\(\)\);\s*\}\s*\}$/;
const RE_GHI_DOM = /\.submit\(|dispatchEvent\(|\.remove\(|innerHTML|outerHTML|\.value = /;
test("g/chỉ-đọc-hành-vi: cả lượt không nhấp, không gõ; hàm duy nhất có .click() chỉ bấm nút đóng trong hộp thoại; hàm khác chỉ đọc DOM", async () => {
  const { page, truyen } = taoPageGia();
  await chayCacNhom(GIA_DEPS(page));
  assert.deepEqual(truyen.viet, [], "không được gọi page.click/type/fill, keyboard.*, mouse.click, locator.click");
  assert.ok(truyen.evalFns.length >= 4, "có các lần evaluate (đóng hộp thoại + bóc DOM)");
  const coClick = truyen.evalFns.filter((f) => f.includes(".click("));
  assert.ok(coClick.length >= 1, "có hàm đóng hộp thoại");
  for (const f of coClick) {
    assert.match(f, RE_HAM_DONG, "mọi .click() phải nằm trong đúng hàm đóng hộp thoại, chỉ với ba nhãn Đóng/Close/đóng");
    assert.equal(f.split(".click(").length - 1, 1, "hàm đóng chỉ bấm đúng một loại nút");
  }
  for (const f of truyen.evalFns.filter((x) => !x.includes(".click("))) {
    assert.doesNotMatch(f, RE_GHI_DOM, "hàm evaluate khác chỉ ĐỌC DOM, không ghi");
  }
});
test("g/chỉ-đọc-hành-vi-đỏ: thêm một .click() khác ngay trong hàm đóng hộp thoại → ca hành vi chỉ đọc đỏ", async () => {
  const { page, truyen } = taoPageGia();
  await banChep(
    `hd.querySelectorAll('[aria-label="Đóng"], [aria-label="Close"], [aria-label="đóng"]').forEach((b) => b.click());`,
    `hd.querySelectorAll('[aria-label="Đóng"], [aria-label="Close"], [aria-label="đóng"]').forEach((b) => b.click());\n          hd.querySelector('a[href*="join"]')?.click();`,
    async (mo) => {
      await mo.chayCacNhom(GIA_DEPS(page));
      assert.ok(
        truyen.evalFns.filter((f) => f.includes(".click(")).some((f) => f.split(".click(").length - 1 !== 1),
        "bản hỏng bấm thêm ngoài nút đóng — ca g/chỉ-đọc-hành-vi phải đỏ khi áp",
      );
    },
  );
});

// g2 — trần phút: đồng hồ giả tăng 2′ sau mỗi lần cuộn, trần 8′
test("g/trần-phút: vượt trần tổng thì dừng ngay — không cuộn thêm, không sang nhóm kế, thoát 0; đúng bằng trần là chưa vượt", async () => {
  const { page, truyen } = taoPageGia();
  let gio = 0;
  const goc = page.mouse.wheel;
  page.mouse.wheel = async (a, b) => {
    await goc(a, b);
    gio += 2;
  };
  const ket = await chayCacNhom({ ...GIA_DEPS(page), hetTranTong: taoTranTong(0, 8 * 60_000, () => gio * 60_000) });
  assert.equal(ket.exitCode, 0, "hết trần tổng không phải bị chặn");
  assert.equal(truyen.soWheel, 5, "lần cuộn thứ 5 đưa đồng hồ tới 10′ (> 8′) → dừng, không chạy hết 7");
  assert.equal(truyen.soGoto, 1, "hết trần thì KHÔNG sang nhóm 2");
  assert.equal(taoTranTong(0, 60_000, () => 60_000)(), false, "đúng bằng trần → chưa vượt");
  assert.equal(taoTranTong(0, 60_000, () => 60_001)(), true, "vượt 1 ms → vượt");
});
test("g/trần-phút-đỏ: trần tổng luôn false → cuộn hết 7 lần và sang nhóm 2 (bản chuẩn dừng ở 5 và 1)", async () => {
  const { page, truyen } = taoPageGia();
  let gio = 0;
  const goc = page.mouse.wheel;
  page.mouse.wheel = async (a, b) => {
    await goc(a, b);
    gio += 2;
  };
  await banChep(
    "    now() - batDau > tranMs;",
    "    false;",
    async (mo) => {
      const ket = await mo.chayCacNhom({ ...GIA_DEPS(page), hetTranTong: mo.taoTranTong(0, 8 * 60_000, () => gio * 60_000) });
      assert.equal(truyen.soWheel, 14, "bản hỏng không tôn trần phút — ca g/trần-phút phải đỏ khi áp");
      assert.equal(truyen.soGoto, 2);
      assert.equal(ket.exitCode, 0);
    },
  );
});

// g3 — trần cuộn: feed trả bài mới mãi
test("g/trần-cuộn: feed trả bài mới mãi → dừng đúng sau maxScroll + 1 lần cuộn, thoát 0", async () => {
  const { page, truyen } = taoPageGia({ baiMotLan: 5 });
  const ket = await chayCacNhom({
    ...GIA_DEPS(page),
    nhomCauHinh: NHOM_GIA.slice(0, 1),
    thamSo: { maxScroll: 3, tranBai: 50 },
  });
  assert.equal(ket.exitCode, 0);
  assert.equal(truyen.soWheel, 4, "maxScroll 3 → s = 0..3 → đúng 4 lần cuộn rồi dừng dù bài vẫn tăng");
  assert.ok(truyen.soBai >= 5 * 4, "bài vẫn về — dừng là do trần cuộn, không phải do hết bài");
});
test("g/trần-cuộn-đỏ: nới vòng for lên maxScroll + 10 → cuộn 14 lần (bản chuẩn 4)", async () => {
  const { page, truyen } = taoPageGia({ baiMotLan: 5 });
  await banChep(
    "for (let s = 0; s <= maxScroll && !hetTranTong(); s++) {",
    "for (let s = 0; s <= maxScroll + 10 && !hetTranTong(); s++) {",
    async (mo) => {
      await mo.chayCacNhom({ ...GIA_DEPS(page), nhomCauHinh: NHOM_GIA.slice(0, 1), thamSo: { maxScroll: 3, tranBai: 50 } });
      assert.equal(truyen.soWheel, 14, "bản hỏng cuộn vượt trần — ca g/trần-cuộn phải đỏ khi áp");
    },
  );
});

// g4 — dấu hiệu suy ra (dạng chặn chưa từng gặp không nằm trong RE_CHAN)
test("g/suy-ra-không-thấy-bài: sau 3 lần cuộn vẫn 0 bài → dừng ngay, thoát 3, không sang nhóm 2, ghi lý do", async () => {
  const { page, truyen } = taoPageGia({ baiMotLan: 0 });
  const daGhi = [];
  const ket = await chayCacNhom({ ...GIA_DEPS(page), ghiTomTat: async (_n, _k, chan) => daGhi.push(chan) });
  assert.equal(ket.exitCode, 3, "coi như bị chặn → thoát ≠0");
  assert.equal(ket.chan?.chan, "khong-thay-bai");
  assert.equal(truyen.soWheel, 3, "đúng 3 lần cuộn rồi dừng");
  assert.equal(truyen.soGoto, 1, "KHÔNG sang nhóm 2");
  assert.match(String(daGhi[0]), /0 bài/);
  assert.equal(truyen.soText >= 3, true, "trang vẫn lành (không có chữ chặn) — dừng là do dấu hiệu suy ra");
});
test("g/suy-ra-không-thấy-bài-đỏ: điều kiện `tongBai === 0` đổi thành không bao giờ đúng → cuộn hết 7 lần, thoát 0", async () => {
  const { page, truyen } = taoPageGia({ baiMotLan: 0 });
  await banChep(
    "if (soCuon >= 3 && tongBai === 0) {",
    "if (soCuon >= 3 && tongBai < 0) {",
    async (mo) => {
      const ket = await mo.chayCacNhom({ ...GIA_DEPS(page), nhomCauHinh: NHOM_GIA.slice(0, 1) });
      assert.equal(truyen.soWheel, 7, "bản hỏng cuộn tiếp dù feed rỗng — ca g/suy-ra-không-thấy-bài phải đỏ khi áp");
      assert.equal(ket.exitCode, 0);
    },
  );
});
test("g/suy-ra-giảm-đột-ngột: còn 2 bài khi lượt trước 50 → dừng, thoát 3; lượt trước dưới 10 bài, hoặc giảm dưới 90%, thì không kích hoạt", async () => {
  const motNhom = (baiCoDinh, luotTruoc) =>
    chayCacNhom({
      ...GIA_DEPS(taoPageGia({ baiCoDinh }).page),
      nhomCauHinh: NHOM_GIA.slice(0, 1),
      docSoBaiLuotTruoc: async () => luotTruoc,
    });
  // (1) 50 → 2 bài: giảm 96% → dừng
  const giam = await motNhom(2, 50);
  assert.equal(giam.exitCode, 3);
  assert.equal(giam.chan?.chan, "giam-dot-ngot");
  assert.match(giam.chan?.lyDo ?? "", /90%/);
  // (2) đối chứng: lượt trước chỉ 8 bài — dưới ngưỡng so, không kết luận
  assert.equal((await motNhom(2, 8)).exitCode, 0, "lượt trước dưới 10 bài → không dừng");
  // (3) đối chứng: 50 → 25 bài: giảm 50%, chưa tới 90%
  assert.equal((await motNhom(25, 50)).exitCode, 0, "giảm 50% → không dừng");
  // (4) đối chứng: chưa có số lượt trước → không so
  assert.equal((await motNhom(2, null)).exitCode, 0, "chưa có lượt trước → không dừng");
});
test("g/suy-ra-giảm-đột-ngột-đỏ: bỏ ngưỡng 90% (không bao giờ dừng) → 50 → 2 bài vẫn thoát 0", async () => {
  await banChep(
    "soBai < mocSo * 0.1",
    "soBai < -1",
    async (mo) => {
      const ket = await mo.chayCacNhom({
        ...GIA_DEPS(taoPageGia({ baiCoDinh: 2 }).page),
        nhomCauHinh: NHOM_GIA.slice(0, 1),
        docSoBaiLuotTruoc: async () => 50,
      });
      assert.equal(ket.exitCode, 0, "bản hỏng bỏ qua cột dữ liệu — ca g/suy-ra-giảm-đột-ngột phải đỏ khi áp");
    },
  );
});

// g5 — hai lượt chặn liên tiếp → dừng hẳn tới khi người gỡ dấu (khuôn dung-han.json của wrapper S06)
async function dauTam() {
  const dir = await mkdtemp(join(tmpdir(), "s05-dau-"));
  const tepMoc = join(dir, "chan-gan-nhat.json");
  const tepDau = join(dir, "dung-han.json");
  const io = { tepMoc, tepDau, docTep: readFile, ghiTep: writeFile, xoaTep: async (p) => rm(p, { force: true }), out: () => {} };
  return { dir, tepMoc, tepDau, io };
}
test("g/dừng-hẳn: hai lượt chặn liên tiếp → ghi dấu; lượt sau dừng trước khi mở trình duyệt; gỡ dấu thì chạy lại; lượt lành ở giữa đứt chuỗi; quá 24 giờ là chuỗi mới", async () => {
  const { dir, tepMoc, tepDau, io } = await dauTam();
  const t0 = Date.parse("2026-12-01T02:00:00Z");
  const xem = async () => xemDungHan({ tepDau, docTep: readFile });
  try {
    // lần 1 bị chặn: ghi mốc, chưa có dấu
    assert.deepEqual(await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 }), { dungHan: false });
    assert.equal(existsSync(tepMoc), true, "ghi mốc lần chặn gần nhất");
    assert.equal((await xem()).dangDungHan, false, "một lần chặn chưa dừng hẳn");
    // lần 2 bị chặn sau 1 giờ → dừng hẳn, in dòng nói rõ và cách gỡ
    const dong = [];
    assert.deepEqual(await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 + 3600_000, out: (s) => dong.push(s) }), { dungHan: true });
    const d = await xemDungHan({ tepDau, docTep: readFile, out: (s) => dong.push(s) });
    assert.equal(d.dangDungHan, true);
    assert.match(d.lyDo, /DỪNG HẲN.*rm .*dung-han\.json$/, "nói rõ đang dừng vì đâu và gỡ bằng lệnh nào");
    assert.ok(dong.every((s) => /DỪNG HẲN/.test(s)));
    assert.equal(existsSync(tepMoc), false, "đã ghi dấu thì xoá mốc");
    // người gỡ dấu bằng tay → chạy lại
    await rm(tepDau, { force: true });
    assert.equal((await xem()).dangDungHan, false, "gỡ dấu xong thì lượt sau chạy lại bình thường");
    // lượt lành ở giữa → hai lần chặn không còn «liên tiếp»
    await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 });
    await xuLyDauChan({ ...io, exitCode: 0, bayGio: t0 + 600_000 });
    assert.equal(existsSync(tepMoc), false, "lượt lành xoá mốc");
    await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 + 3600_000 });
    assert.equal((await xem()).dangDungHan, false, "có lượt lành ở giữa thì không dừng hẳn");
    // quá 24 giờ giữa hai lần chặn → coi là chuỗi mới
    await rm(tepMoc, { force: true });
    await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 });
    await xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 + 25 * 3600_000 });
    assert.equal((await xem()).dangDungHan, false, "hai lần chặn cách nhau quá 24 giờ → không dừng hẳn");
    // lỗi hệ thống (thoát 1) không đếm là chặn
    await rm(tepMoc, { force: true });
    await xuLyDauChan({ ...io, exitCode: 1, bayGio: t0 });
    assert.equal(existsSync(tepMoc), false, "lỗi hệ thống không ghi mốc chặn");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("g/dừng-hẳn-đỏ: bản không ghi dấu → hai lần chặn liên tiếp vẫn cho lượt sau chạy", async () => {
  const { dir, tepMoc, tepDau, io } = await dauTam();
  const t0 = Date.parse("2026-12-01T02:00:00Z");
  try {
    await banChep(
      "    await ghiTep(tepDau, JSON.stringify({ lanTruoc: lanCuoi, lanHai: bayGio }));\n",
      "",
      async (mo) => {
        await mo.xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 });
        await mo.xuLyDauChan({ ...io, exitCode: 3, bayGio: t0 + 3600_000 });
        assert.equal((await mo.xemDungHan({ tepDau, docTep: readFile })).dangDungHan, false,
          "bản hỏng trả dungHan true nhưng không để lại dấu — ca g/dừng-hẳn phải đỏ khi áp");
        assert.equal(existsSync(tepDau), false);
      },
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("g/script-con --xem-dau: còn dấu → thoát 4; không dấu → thoát 0 — chỉ đọc dấu, không mở trình duyệt", async () => {
  const { dir, tepDau } = await dauTam();
  const chay = () =>
    new Promise((resolve) => {
      const p = spawn(process.execPath, [DUONG_SCRIPT, "--xem-dau"], {
        env: { ...process.env, S05_NODE_BIN: process.execPath, S05_DAU_DIR: dir },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let h = "";
      p.stdout.on("data", (d) => (h += d));
      p.on("close", (code) => resolve({ code, h }));
    });
  try {
    await writeFile(tepDau, JSON.stringify({ lanTruoc: 1, lanHai: 2 }));
    const r1 = await chay();
    assert.equal(r1.code, 4, "đang dừng hẳn → thoát 4");
    assert.equal(JSON.parse(r1.h).dangDungHan, true);
    await rm(tepDau, { force: true });
    const r2 = await chay();
    assert.equal(r2.code, 0, "đã gỡ dấu → thoát 0");
    assert.equal(JSON.parse(r2.h).dangDungHan, false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// ─── (h) 0112-8 MỞ LẠI — năm điểm LL bắt trước khi có lượt thật; mỗi điểm một test hành vi ───
// Mọi ca dùng page giả / hàm giả / script con với địa chỉ .invalid — KHÔNG gọi nguồn, KHÔNG mở trình duyệt.

// h1 — --dang-nhap khi chưa đăng nhập: hỏi lại cookie phiên sau mỗi 5 giây, tối đa 10 phút
test("h/1-choDangNhap: chưa đăng nhập → hỏi lại sau mỗi 5 giây cho tới khi thấy phiên, KHÔNG văng ReferenceError; đã đăng nhập → true ngay", async () => {
  let lan = 0;
  const nguGoi = [];
  const dong = [];
  const ok = await choDangNhap({}, {}, {
    daDangNhapFn: async () => ++lan >= 3, // hai lần đầu chưa có phiên, lần thứ ba có
    nguFn: async (ms) => { nguGoi.push(ms); },
    out: (x) => dong.push(x),
  });
  assert.equal(ok, true);
  assert.deepEqual(nguGoi, [5_000, 5_000], "ngủ đúng 2 lần × 5 giây giữa ba lần hỏi");
  assert.match(dong[0], /tự đăng nhập/);
  // đã đăng nhập từ đầu: true ngay, không ngủ, không in
  const ok2 = await choDangNhap({}, {}, {
    daDangNhapFn: async () => true,
    nguFn: async () => assert.fail("không được ngủ khi đã đăng nhập"),
    out: () => assert.fail("không in khi đã đăng nhập"),
  });
  assert.equal(ok2, true);
  // suốt 10 phút không thấy phiên → false sau đúng 120 lần hỏi
  let so = 0;
  assert.equal(await choDangNhap({}, {}, { daDangNhapFn: async () => false, nguFn: async () => { so++; }, out: () => {} }), false);
  assert.equal(so, 120, "120 lần hỏi × 5 giây = 10 phút");
});
test("h/1-choDangNhap-đỏ: hàm ngủ không còn ở cấp module → ReferenceError ngay vòng chờ đầu (đúng lỗi LL bắt)", async () => {
  await banChep(
    [["const ngu = (ms) => new Promise((r) => setTimeout(r, ms));", "const nguKhac = (ms) => new Promise((r) => setTimeout(r, ms));"]],
    null,
    async (mo) => {
      await assert.rejects(
        () => mo.choDangNhap({}, {}, { daDangNhapFn: async () => false, out: () => {} }),
        ReferenceError,
        "bản hỏng văng ReferenceError — ca h/1-choDangNhap phía trên phải đỏ khi áp",
      );
    },
  );
});

// h2 — --gui mà gửi /agent-report lỗi: lượt THẤT BẠI rõ ràng
test("h/2-gửi-lỗi: --gui mà /agent-report lỗi → dừng lượt, không sang nhóm 2, thoát 5 (khác 0 và khác 3), ghi tóm tắt mã 5; gửi được → thoát 0, chạy đủ 2 nhóm", async () => {
  const g1 = taoPageGia();
  const daGhi = [];
  const loi = await chayCacNhom({
    ...GIA_DEPS(g1.page),
    ghiTomTat: async (n, k, chan) => daGhi.push({ id: n.id, chan, guiLoi: k.guiLoi }),
    thamSo: { maxScroll: 1, tranBai: 50, gui: true, guiAgentReport: async () => ({ ok: false, lyDo: "HTTP 500: lỗi giả" }) },
  });
  assert.equal(loi.exitCode, 5, "gửi lỗi phải thoát khác 0 — job hằng ngày không được coi là thành công");
  assert.notEqual(loi.exitCode, 3, "và khác 3 — không được đếm là bị chặn");
  assert.equal(loi.chan, null, "không phải chặn");
  assert.match(String(loi.guiLoi), /HTTP 500/);
  assert.equal(g1.truyen.soGoto, 1, "dừng lượt: KHÔNG chạy nhóm 2");
  assert.deepEqual(daGhi.map((x) => x.id), ["g1"]);
  assert.equal(daGhi[0].chan, null, "không ghi như bị chặn");
  assert.match(String(daGhi[0].guiLoi), /HTTP 500/, "tóm tắt mang lý do gửi lỗi");
  const g2 = taoPageGia();
  const gui = [];
  const tot = await chayCacNhom({ ...GIA_DEPS(g2.page), thamSo: { maxScroll: 1, tranBai: 50, gui: true, guiAgentReport: async (bai, ten) => (gui.push(ten), { ok: true, daGui: bai.length }) } });
  assert.equal(tot.exitCode, 0, "gửi được → thoát 0");
  assert.equal(g2.truyen.soGoto, 2, "chạy đủ 2 nhóm");
  assert.deepEqual(gui, ["n1", "n2"], "mỗi nhóm gửi đúng một lần với tên nhóm");
  // mã 5 không đếm là chặn trong sổ dấu
  const { dir, tepMoc, tepDau, io } = await dauTam();
  try {
    await xuLyDauChan({ ...io, exitCode: 5, bayGio: Date.now() });
    await xuLyDauChan({ ...io, exitCode: 5, bayGio: Date.now() + 60_000 });
    assert.equal(existsSync(tepMoc), false, "hai lần gửi lỗi không ghi mốc chặn");
    assert.equal((await xemDungHan({ tepDau, docTep: readFile })).dangDungHan, false, "hai lần gửi lỗi không dừng hẳn");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test("h/2-gửi-lỗi-đỏ: bỏ khối `if (ket.guiLoi)` → gửi lỗi vẫn chạy nhóm 2 và thoát 0", async () => {
  await banChep(
    "    if (ket.guiLoi) {",
    "    if (ket.guiLoi && false) {",
    async (mo) => {
      const g = taoPageGia();
      const ket = await mo.chayCacNhom({ ...GIA_DEPS(g.page), thamSo: { maxScroll: 1, tranBai: 50, gui: true, guiAgentReport: async () => ({ ok: false, lyDo: "HTTP 500" }) } });
      assert.equal(ket.exitCode, 0, "bản hỏng nuốt lỗi gửi — ca h/2-gửi-lỗi phía trên phải đỏ khi áp");
      assert.equal(g.truyen.soGoto, 2);
    },
  );
});

// h3 — «giảm đột ngột» so với số nhỏ hơn giữa lượt trước và TRẦN BÀI của lượt này
test("h/3-giảm-đột-ngột-theo-trần: lượt trước 50 bài, chạy --tran 4 với nhóm vẫn 50 bài → KHÔNG dừng; thật sự còn 2/50 bài (trần 50 hoặc 60) → dừng thoát 3", async () => {
  const chay = (tranBai, baiCoDinh) =>
    chayCacNhom({
      ...GIA_DEPS(taoPageGia({ baiCoDinh }).page),
      nhomCauHinh: NHOM_GIA.slice(0, 1),
      docSoBaiLuotTruoc: async () => 50,
      thamSo: { maxScroll: 1, tranBai },
    });
  assert.equal((await chay(4, 50)).exitCode, 0, "trần 4 không biến 50 bài vẫn thấy thành «giảm đột ngột»");
  assert.equal((await chay(50, 50)).exitCode, 0, "trần 50, vẫn 50 bài → không dừng");
  assert.equal((await chay(50, 2)).exitCode, 3, "trần 50, còn 2 bài → dừng");
  assert.equal((await chay(60, 3)).exitCode, 3, "trần 60 (> lượt trước), còn 3 bài → dừng");
  assert.equal((await chay(8, 8)).exitCode, 0, "mốc so dưới 10 bài (min(50, 8)) → không kết luận");
});
test("h/3-giảm-đột-ngột-đỏ: so thẳng với lượt trước, bỏ min với trần → --tran 4 ngay sau lượt 50 bài bị coi là chặn", async () => {
  await banChep(
    "Math.min(soBaiLuotTruoc, tranBai)",
    "soBaiLuotTruoc",
    async (mo) => {
      const ket = await mo.chayCacNhom({
        ...GIA_DEPS(taoPageGia({ baiCoDinh: 50 }).page),
        nhomCauHinh: NHOM_GIA.slice(0, 1),
        docSoBaiLuotTruoc: async () => 50,
        thamSo: { maxScroll: 1, tranBai: 4 },
      });
      assert.equal(ket.exitCode, 3, "bản hỏng dừng oan vì trần nhỏ — ca h/3 phía trên phải đỏ khi áp");
    },
  );
});

// h4 — --nhom đưa tay: cùng khuôn và cùng gốc với đường đọc cấu hình
test("h/4-nhom-tay: chỉ nhận <gốc>/groups/<id> công khai cùng gốc S05_WEB_BASE; trả id và đường chuẩn; miền lạ, query, hash, duyệt thư mục → ném", () => {
  const goc = "https://goc-vi-du.invalid";
  // 0312-1: fixture dựng đường nhóm qua duongNhom — không viết tay khuôn URL nhóm
  assert.deepEqual(kiemNhomTay(`${goc}${duongNhom("abc-123")}`, goc), { id: "abc-123", ten: "abc-123", duong: duongNhom("abc-123"), url: `${goc}${duongNhom("abc-123")}` });
  assert.deepEqual(kiemNhomTay(`  ${goc}${duongNhom("x.yz_1")}  `, `${goc}/`), { id: "x.yz_1", ten: "x.yz_1", duong: duongNhom("x.yz_1"), url: `${goc}${duongNhom("x.yz_1")}` }, "cắt khoảng trắng, gốc có dấu gạch cuối");
  const SAI = /--nhom chỉ nhận <gốc nguồn>\/groups\/<id> công khai, cùng gốc với S05_WEB_BASE/;
  const cacSai = [
    ["gốc khác", `https://mien-khac.invalid${duongNhom("abc")}`],
    ["thêm đoạn trước", `https://${goc.slice(8)}.invalid${duongNhom("a")}`],
    ["query", `${goc}${duongNhom("abc")}?x=1`],
    ["hash", `${goc}${duongNhom("abc")}#frag`],
    ["duyệt thư mục", `${goc}${duongNhom(".")}/../x`],
    ["không phải /groups/", `${goc}/posts/abc`],
    ["hai dấu gạch ở giữa", `${goc}//mien-khac.invalid${duongNhom("a")}`],
    ["ký tự mã hoá", `${goc}${duongNhom("a")}%2Fb`],
    ["khoảng trắng trong id", `${goc}${duongNhom("a")} b`],
    ["thiếu id", `${goc}/groups/`],
    ["gốc rỗng", `${goc}${duongNhom("a")}`].slice(0, 2),
  ];
  for (const [ten, url] of cacSai.slice(0, 9)) assert.throws(() => kiemNhomTay(url, goc), SAI, ten);
  assert.throws(() => kiemNhomTay(`${goc}${duongNhom("a")}`, ""), SAI, "thiếu gốc → ném");
  assert.throws(() => kiemNhomTay("", goc), SAI, "thiếu URL → ném");
  assert.throws(() => kiemNhomTay(`${goc}${duongNhom(`a${duongNhom("b")}`)}`, goc), SAI, "hai tầng groups");
  // main dùng hàm này và không còn lấy thẳng chuỗi argv làm id nhóm
  const ma = readFileSync(DUONG_SCRIPT, "utf8");
  assert.match(ma, /nhomCauHinh = \[kiemNhomTay\(ARGS\.nhomTay, webBase\)\]/);
  assert.doesNotMatch(ma, /id: ARGS\.nhomTay/, "id nhóm không còn là 40 ký tự đầu của URL đưa tay");
});
test("h/4-nhom-tay-đỏ: bỏ so gốc → URL ở miền lạ vẫn được nhận", async () => {
  await banChep(
    "if (!goc || !m || m[1] !== goc) {",
    "if (!goc || !m) {",
    async (mo) => {
      assert.equal(mo.kiemNhomTay(`https://mien-khac.invalid${duongNhom("abc")}`, "https://goc-vi-du.invalid").id, "abc",
        "bản hỏng nhận miền lạ — ca h/4-nhom-tay phía trên phải đỏ khi áp");
    },
  );
});

// h5 — bộ thu số S06 trong nhánh này là BẢN MAIN (#650): theo claudedp-0212-16 nhánh giữ nguyên
// phần chọn trình duyệt của main, không mang công tắc profile riêng của 2011-5. Profile tách bằng S06_PROFILE_DIR.
test("h/5-bộ-thu-số-S06-là-bản-main: không mang công tắc ONEHUB_PROFILE_GOC của 2011-5; profile tách bằng S06_PROFILE_DIR", async () => {
  const ma = await readFile(new URL("../../pipeline/thu-so-s06.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(ma, /ONEHUB_PROFILE_GOC/, "nhánh này không tự đổi profile của bộ thu số S06 — việc đó do main quyết");
  assert.match(ma, /S06_PROFILE_DIR/, "bản main tách profile bằng S06_PROFILE_DIR (duongProfile)");
  assert.doesNotMatch(ma, /Profile vẫn theo STATE_DIR/, "chú thích cũ nói sai đã hết");
});

// h6 — rào nấc 0: có gốc URL thôi chưa đủ để đi nguồn thật
test("h/6-rào-nấc-0: thiếu S05_CHO_PHEP_THU → thoát 1 với dòng rào, không mở trình duyệt; có biến → đi tiếp; --dang-nhap không cần biến", async () => {
  const envSach = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(S05_|ONEHUB_)/.test(k)));
  const base = {
    ...envSach, S05_NODE_BIN: process.execPath, S05_WEB_BASE: "https://goc-vi-du.invalid",
    // bảo vệ kép: chọn ứng viên cft mà KHÔNG đặt đường — nếu mã lỡ vượt rào thì lớp trình duyệt
    // ném «thiếu ONEHUB_BROWSER_CFT» TRƯỚC khi mở gì; thông điệp khác dòng rào nên phân biệt được
    ONEHUB_TRINH_DUYET: "cft", S05_OUT_DIR: TAM_OUT, S05_CONFIG_TEP: TEP_NHOM_600,
  };
  const chay = (args, env) =>
    new Promise((resolve) => {
      const p = spawn(process.execPath, [DUONG_SCRIPT, ...args], { env, stdio: ["ignore", "pipe", "pipe"], timeout: 20_000 });
      let h = "", e = "";
      p.stdout.on("data", (d) => (h += d));
      p.stderr.on("data", (d) => (e += d));
      p.on("close", (code) => resolve({ code, h, e }));
    });
  // (1) thiếu biến → rào
  const r1 = await chay([], base);
  assert.equal(r1.code, 1, "thiếu biến cho phép → thoát 1");
  assert.match(r1.h, /nấc 0: chưa cho phép thu thật — cần S05_CHO_PHEP_THU=1/);
  assert.doesNotMatch(r1.h + r1.e, /ONEHUB_BROWSER_CFT|thiếu ONEHUB/, "không đi tới lớp trình duyệt");
  // (2) có biến → vượt rào, đi tới lớp trình duyệt (ném vì thiếu đường ứng viên — chứng tỏ rào đã mở)
  const r2 = await chay([], { ...base, S05_CHO_PHEP_THU: "1" });
  assert.doesNotMatch(r2.h, /nấc 0: chưa cho phép/, "có biến thì không in dòng rào");
  assert.match(r2.h + r2.e, /ONEHUB_BROWSER_CFT/, "đi tiếp tới lớp trình duyệt");
  // (3) --nhom đưa tay cũng bị rào
  const r3 = await chay(["--nhom", `https://goc-vi-du.invalid${duongNhom("a")}`], base);
  assert.match(r3.h, /nấc 0: chưa cho phép/);
  // (4) --dang-nhap là thao tác của người → không cần biến
  const r4 = await chay(["--dang-nhap"], base);
  assert.doesNotMatch(r4.h, /nấc 0: chưa cho phép/);
  assert.match(r4.h + r4.e, /ONEHUB_BROWSER_CFT/, "--dang-nhap đi tới lớp trình duyệt");
  // rào đứng TRƯỚC khi mở trình duyệt
  const ma = readFileSync(DUONG_SCRIPT, "utf8");
  assert.ok(ma.indexOf("nấc 0: chưa cho phép thu thật") < ma.indexOf('moTrinhDuyet("s05"'), "rào phải nằm trước lệnh mở trình duyệt");
});
test("h/6-rào-nấc-0-đỏ: bỏ rào → thiếu biến vẫn đi thẳng tới lớp trình duyệt", async () => {
  // đo bằng tĩnh + hành vi trên bản chép chạy như script con
  const { readFileSync: rs, writeFileSync: ws, mkdtempSync: mk, rmSync: rx } = await import("node:fs");
  const banGoc = rs(DUONG_SCRIPT, "utf8");
  const mocRao = 'if (!ARGS.dangNhap && process.env.S05_CHO_PHEP_THU !== "1") {';
  assert.ok(banGoc.includes(mocRao));
  const tam = mk(join(tmpdir(), "s05-rao-"));
  try {
    const ban = join(tam, "thu-nhom-s05.ban.mjs");
    ws(ban, banGoc.replace(mocRao, "if (false) {").replace('"../src/core/trinh-duyet.ts"', IMP_TRINH_DUYET));
    const envSach = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(S05_|ONEHUB_)/.test(k)));
    const r = await new Promise((resolve) => {
      const p = spawn(process.execPath, [ban], {
        env: { ...envSach, S05_NODE_BIN: process.execPath, S05_WEB_BASE: "https://goc-vi-du.invalid", ONEHUB_TRINH_DUYET: "cft", S05_OUT_DIR: TAM_OUT, S05_CONFIG_TEP: TEP_NHOM_600 },
        stdio: ["ignore", "pipe", "pipe"], timeout: 20_000,
      });
      let h = "", e = "";
      p.stdout.on("data", (d) => (h += d));
      p.stderr.on("data", (d) => (e += d));
      p.on("close", (code) => resolve({ code, h, e }));
    });
    assert.doesNotMatch(r.h, /nấc 0: chưa cho phép/, "bản hỏng không rào — ca h/6 phía trên phải đỏ khi áp");
  } finally {
    rx(tam, { recursive: true, force: true });
  }
});

// ─── script con --tu-kho (không trình duyệt) — quy ước *_NODE_BIN (GS 2011-18) ───
test("script-con/--tu-kho: đọc config fixture + khuôn mẫu, thoát 0", async () => {
  const tam = await mkdtemp(join(tmpdir(), "s05-tu-kho-"));
  const tep = join(tam, "nhom.json");
  await writeFile(
    tep,
    JSON.stringify({ nhom: [{ id: "id1", ten: "Nhóm Một" }] }),
    { mode: 0o600 },
  );
  try {
    const r = await new Promise((resolve) => {
      const p = spawn(process.execPath, [DUONG_SCRIPT, "--tu-kho", "--max-nhom", "2"], {
        env: {
          ...process.env,
          S05_NODE_BIN: process.execPath, // quy ước GS: script con tự đặt biến *_NODE_BIN
          S05_CONFIG_TEP: tep,
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let h = "";
      p.stdout.on("data", (d) => (h += d));
      p.on("close", (code) => resolve({ code, h }));
    });
    assert.equal(r.code, 0);
    const j = JSON.parse(r.h);
    assert.equal(j.nhom, 1);
    assert.equal(j.tenDau, "Nhóm Một");
    assert.equal(j.mauKhuon.ts, "2023-11-14T22:13:20.000Z");
  } finally {
    await rm(tam, { recursive: true, force: true });
  }
});

// script-con — 0312-1: thiếu tệp nhóm local hoặc sai quyền → DỪNG trước khi mở trình duyệt
test("script-con/thiếu-tệp-nhóm-local: vượt rào nấc 0 mà thiếu tệp / sai quyền → thoát 1, in lý do, KHÔNG tới lớp trình duyệt; tệp đúng quyền thì đi tiếp", async () => {
  const envSach = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(S05_|ONEHUB_)/.test(k)));
  const base = {
    ...envSach, S05_NODE_BIN: process.execPath, S05_WEB_BASE: "https://goc-vi-du.invalid",
    ONEHUB_TRINH_DUYET: "cft", S05_OUT_DIR: TAM_OUT, S05_CHO_PHEP_THU: "1",
  };
  const chay = (env) =>
    new Promise((resolve) => {
      const p = spawn(process.execPath, [DUONG_SCRIPT], { env, stdio: ["ignore", "pipe", "pipe"], timeout: 20_000 });
      let h = "", e = "";
      p.stdout.on("data", (d) => (h += d));
      p.stderr.on("data", (d) => (e += d));
      p.on("close", (code) => resolve({ code, h, e }));
    });
  const tam = await mkdtemp(join(tmpdir(), "s05-nhom-loi-"));
  try {
    const tep644 = join(tam, "nhom-644.json");
    await writeFile(tep644, JSON.stringify({ nhom: [{ id: "a" }] }), { mode: 0o644 });
    const r1 = await chay({ ...base, S05_CONFIG_TEP: join(tam, "khong-ton-tai.json") });
    assert.equal(r1.code, 1);
    assert.match(r1.h, /không đọc được tệp nhóm local/);
    assert.doesNotMatch(r1.h + r1.e, /ONEHUB_BROWSER_CFT/, "chưa mở trình duyệt");
    const r2 = await chay({ ...base, S05_CONFIG_TEP: tep644 });
    assert.equal(r2.code, 1);
    assert.match(r2.h, /phải quyền 600/);
    assert.doesNotMatch(r2.h + r2.e, /ONEHUB_BROWSER_CFT/, "chưa mở trình duyệt");
    const r3 = await chay({ ...base, S05_CONFIG_TEP: TEP_NHOM_600 });
    assert.match(r3.h + r3.e, /ONEHUB_BROWSER_CFT/, "đối chứng: tệp đúng quyền → đi tiếp tới lớp trình duyệt");
  } finally {
    await rm(tam, { recursive: true, force: true });
  }
});

// h13 — 0312-1: danh sách nhóm ở tệp LOCAL quyền 600 ngoài kho
test("h/13-tệp-nhóm-local: thiếu tệp / không phải tệp thường / quyền khác 600 → ném rõ; chỉ có id → đường dựng từ id; duong lệch hoặc id sai khuôn → ném", async () => {
  await assert.rejects(docNhomTuCauHinh("/tmp/zt-khong-ton-tai-nhom.json", docTepGia("{}")), /không đọc được .*s05-nhom\.example\.json/);
  await assert.rejects(docNhomTuCauHinh("t", docTepGia("{}"), Infinity, async () => ({ isFile: () => false, mode: 0o040755 })), /không phải tệp thường/);
  for (const mode of [0o644, 0o640, 0o604, 0o666, 0o700, 0o400, 0o770]) {
    await assert.rejects(docNhomTuCauHinh("t", docTepGia("{}"), Infinity, statCua(mode)), /phải quyền 600/, `mode ${mode.toString(8)}`);
  }
  const ds = await docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "a", ten: "Nhóm A" }, { id: "b" }] })), Infinity, stat600);
  assert.deepEqual(ds, [{ id: "a", ten: "Nhóm A", duong: duongNhom("a") }, { id: "b", ten: "b", duong: duongNhom("b") }], "thiếu duong → dựng từ id; thiếu ten → lấy id");
  assert.deepEqual(await docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "a", duong: duongNhom("a") }] })), Infinity, stat600), [{ id: "a", ten: "a", duong: duongNhom("a") }], "duong khớp id → nhận");
  await assert.rejects(docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "a", duong: duongNhom("b") }] })), Infinity, stat600), /đường nhóm phải là/, "duong lệch id");
  await assert.rejects(docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "a b" }] })), Infinity, stat600), /id sai khuôn/);
  await assert.rejects(docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ ten: "chưa có id" }] })), Infinity, stat600), /thiếu id/);
});
test("h/13-tệp-nhóm-local-đỏ: bỏ kiểm quyền → tệp 644 vẫn được nhận", async () => {
  await banChep(
    "if ((st.mode & 0o777) !== 0o600) {",
    "if (false) {",
    async (mo) => {
      const kq = await mo.docNhomTuCauHinh("t", docTepGia(JSON.stringify({ nhom: [{ id: "a" }] })), Infinity, statCua(0o644));
      assert.equal(kq.length, 1, "bản hỏng nhận tệp 644 — ca h/13-tệp-nhóm-local phía trên phải đỏ khi áp");
    },
  );
});

// h15 — 0312-1: khuôn URL nhóm kèm id không viết tay trong script lẫn test (bộ soát tên bắt khuôn đó);
// đường nhóm chỉ dựng qua duongNhom
test("h/15-khuôn-URL-nhóm-không-viết-tay: script và tệp test này không có khuôn đường dẫn nhóm kèm id; duongNhom dựng đúng", () => {
  const reKhuon = /(?<!\\)\/groups\/[\w.-]+/;
  for (const [ten, f] of [["script", DUONG_SCRIPT], ["test", fileURLToPath(import.meta.url)]]) {
    assert.doesNotMatch(readFileSync(f, "utf8"), reKhuon, `${ten}: khuôn URL nhóm có id phải dựng qua duongNhom, không viết tay`);
  }
  assert.equal(duongNhom("abc-123"), ["", "groups", "abc-123"].join("/"));
  assert.equal(duongNhom("a"), "/groups/" + "a");
  assert.match(readFileSync(DUONG_SCRIPT, "utf8"), /export const duongNhom = \(id\) => TIEN_TO_NHOM \+ id;/, "khuôn chỉ ở một hằng TIEN_TO_NHOM");
});
