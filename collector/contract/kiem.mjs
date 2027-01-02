#!/usr/bin/env node
// kiem.mjs — bộ kiểm MỘT snapshot theo bản máy kiểm (hop-dong.mjs), CHỈ ĐỌC
// (BT3, claudedp-1712-4; khuôn bảng tên theo phán 2112-22). Chạy:
//   node collector/contract/kiem.mjs <đường-thư-mục-snapshot>
// In kết quả từng nhóm (manifest · files sha256 · item theo khuôn · meta theo
// kind) với số ĐẠT trên TỔNG và mọi lệch gọi tên cụ thể (snapshotId, thứ tự
// item, tên trường). Exit 0 khi mọi nhóm đạt, 1 khi có lệch.
// BẢNG TÊN NGUỒN (2112-22): hợp đồng trên git chỉ có mã S0x; tên nguồn thật
// tra lúc chạy qua sổ nguồn của máy thu (`source_registry.source_ids`, một câu
// truy vấn, chỉ đọc — docBangTen()). Khoá dạng sNN-<việc> không chứa tên thật,
// khớp thẳng tên thư mục. Bộ kiểm THUẦN `kiemSnapshot(duong, bangTen)` nhận
// bảng tên qua tham số — CLI và test tự đọc sổ rồi truyền vào. Không nối được
// DB: nguồn tra-sổ bỏ qua có tên (in cảnh báo kèm số đếm), 0 đỏ. Mã sổ thiếu
// trong sổ: in «S0x: chưa có trong sổ nguồn» + số đếm, bỏ qua có tên, BÁO LL
// (không tự ghi vào sổ).
// Không ghi gì vào snapshot; không đụng DB ngoài một truy vấn chỉ đọc sổ nguồn.
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, basename, dirname, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";
import { HOP_DONG, khopKieu, khopKind, khuonCua, khongThuCua, conMien, ngoaiKhuon, mocCua, duongTepAnToan, KHOA_SNN } from "./hop-dong.mjs";

const duong = process.argv[2];

const KHO_MAC_DINH = "/Users/manhphan/dev/onehub-invest/collector/snapshots";

/** Đọc sổ nguồn của máy thu — một câu truy vấn chỉ đọc, trả Map tên→mã sổ.
 *  Không nối được → null (caller bỏ qua có tên theo phán 2112-22). */
export async function docBangTen(kho = process.env.ZK_SNAPSHOT_ROOT ?? KHO_MAC_DINH) {
  try {
    // kho nằm <repo>/collector/snapshots → repo hai cấp cha của kho — pg mượn từ app/
    const repo = dirname(dirname(kho));
    const requirePg = createRequire(join(repo, "app", "package.json"));
    const pg = requirePg("pg");
    const db = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
    const c = new pg.Client({ connectionString: db });
    await c.connect();
    let r;
    try { r = await c.query("SELECT code, source_ids FROM source_registry"); } finally { await c.end(); }
    const bang = new Map();
    for (const dong of r.rows) for (const ten of dong.source_ids ?? []) if (!bang.has(ten)) bang.set(ten, dong.code);
    return bang;
  } catch {
    return null;
  }
}

/** Thay tên nguồn thật trong chữ sắp in bằng mã S0x (tên không có mã: «nguồn ẩn»), không phân biệt hoa thường.
 *  Tên thư mục nguồn khớp nguyên; từ đầu của tên (loại bản ghi của S02 mở bằng từ ấy) khớp khi dài từ ba chữ, tên ba chữ phải đứng riêng.
 *  Khoá dạng sNN-<việc> không chứa tên thật nên giữ nguyên. `cacTen`: Map tên → mã. */
export function cheTen(chu, cacTen) {
  // BT4 lần 1 (E11): miễn che CHỈ khi tên là khoá của HOP_DONG.nguon hay
  // HOP_DONG.khongThu; tên lạ dạng sNN-<việc> (khuôn máy-kiểm không trong bảng)
  // KHÔNG còn miễn — thay trọn tên bằng mã sổ hay «nguồn ẩn»
  const cacKhoaBang = new Set([...Object.keys(HOP_DONG.nguon), ...Object.keys(HOP_DONG.khongThu)]);
  // Thay trong MỘT lượt, chuỗi dài nhận trước: khoá của bảng tự đứng làm một mục giữ nguyên, nên tên lạ là phần đầu của
  // một khoá (s16-thuoc và s16-thuoc-tinh) không cắt vào khoá ấy, còn đứng riêng thì vẫn bị che.
  const thay = new Map([...cacKhoaBang].map((k) => [k.toLowerCase(), null]));
  const them = (t, ma, rieng) => { if (!thay.has(t.toLowerCase())) thay.set(t.toLowerCase(), { ma, rieng }); };
  const la = [...cacTen].filter(([ten]) => ten && !cacKhoaBang.has(ten));
  for (const [ten, ma] of la) them(ten, ma, false);
  for (const [ten, ma] of la) {
    const dau = ten.split("-")[0];
    // tên dạng sNN-<việc>: từ đầu là mã nguồn, không phải tên thật
    if (dau !== ten && dau.length >= 3 && !KHOA_SNN(ten)) them(dau, ma, dau.length === 3);
  }
  const mau = [...thay].sort((a, b) => b[0].length - a[0].length).map(([t, x]) => {
    const m = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return x?.rieng ? `(?<![a-z0-9])${m}(?![a-z0-9])` : m;
  });
  return chu.replace(new RegExp(mau.join("|"), "gi"), (m) => { const x = thay.get(m.toLowerCase()); return x ? x.ma ?? "nguồn ẩn" : m; });
}

/** BỘ KIỂM THUẦN — nhận bảng tên (Map tên thư mục → mã sổ) qua tham số.
 *  Trả { thoat, stdout, soCanhBao }: thoát 0 khi đạt HOẶC chỉ có cảnh báo bỏ qua.
 *  `stdout` đã thay tên nguồn thật bằng mã. */
export function kiemSnapshot(duongNguon, bangTen) {
  // resolve: đường «.» hay đường tương đối vẫn ra đúng tên thư mục
  const tenThuMuc = basename(resolve(duongNguon));
  const kq = kiemMotBan(duongNguon, tenThuMuc, bangTen);
  const cacTen = new Map(bangTen ?? []);
  const tenNguon = tenThuMuc.split("__")[1];
  if (tenNguon && !cacTen.has(tenNguon)) cacTen.set(tenNguon, null);
  return { ...kq, stdout: cheTen(kq.stdout, cacTen) };
}

function kiemMotBan(duongNguon, tenThuMuc, bangTen) {
  const lech = [];
  let soCanhBao = 0;
  const canhBao = (n) => { soCanhBao += n; };
  let out = "";
  const in_ = (s) => { out += s + "\n"; };
  const dung = (nhom, ghiChu) => { out += `ĐẠT  [${nhom}] ${ghiChu}\n`; };

  let manifest = null;
  try { manifest = JSON.parse(readFileSync(join(duongNguon, "manifest.json"), "utf8")); } catch { /* báo ngay dưới */ }
  if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) {
    in_("LỆCH manifest: không đọc được JSON thành đối tượng");
    in_("KẾT QUẢ: HỎNG — 1 lệch");
    return { thoat: 1, stdout: out, soCanhBao, trangThai: "hong" };
  }
  // Dòng tệp khai đọc được; phần sai kiểu được gọi tên ở nhóm 1.
  const tepKhai = (Array.isArray(manifest.files) ? manifest.files : []).filter((f) => f !== null && typeof f === "object");
  // (1712-4 mở lại 1): tên nguồn từ TÊN THƯ MỤC rồi SO với manifest.source —
  // gán từ manifest thì phép so là so với chính nó, không bắt được lệch.
  const phanTach = tenThuMuc.split("__");
  if (phanTach.length < 3 || phanTach.some((x) => x === "")) {
    in_("LỆCH manifest: tên thư mục không tách được thành <thành phố>__<nguồn>__<giờ>");
    in_("KẾT QUẢ: HỎNG — 1 lệch");
    return { thoat: 1, stdout: out, soCanhBao, trangThai: "hong" };
  }
  const [tenThuMucCity, tenThuMucNguon] = phanTach;

  // Phân khai: khoá sNN khớp thẳng tên thư mục; còn lại tra bảng tên (sổ).
  let ma = null;
  for (const k of Object.keys(HOP_DONG.nguon)) if (KHOA_SNN(k) && k === tenThuMucNguon) { ma = k; break; }
  let khai = ma ? HOP_DONG.nguon[ma] : null;
  if (!ma && bangTen && bangTen.has(tenThuMucNguon)) {
    ma = bangTen.get(tenThuMucNguon);
    khai = HOP_DONG.nguon[ma] ?? null;
  }
  const khongPhanDuoc = !khai;

  // 2012-4 lần 5 (2): nguồn không kiểm sâu phải kết luận BỎ QUA kèm lý do —
  // ngoài sổ · không nối được sổ · nằm trong danh sách không thu · ngoài khuôn khai rõ
  let lyDoBoQua = null;
  const moc = mocCua(manifest, tenThuMuc);
  if (!khongPhanDuoc) {
    // 2012-4 lần 7 (1): khai TỒN TẠI nhưng bản thuộc khoảng ngoài khuôn khai rõ → BỎ QUA
    const oK = ngoaiKhuon(khai, manifest.schemaVersion, moc);
    if (oK) lyDoBoQua = `ngoài khuôn khai rõ (version ${manifest.schemaVersion}): ${oK}`;
  } else {
    const khongThu = khongThuCua(tenThuMucNguon, bangTen);
    const maSo = bangTen?.get(tenThuMucNguon) ?? null;
    if (khongThu && !conMien(khongThu, moc)) {
      if (!moc) in_(`LỆCH nguồn ${khongThu.ma}: đã khai không thu mà bản không có mốc giờ (finishedAt, startedAt, tên thư mục)`);
      else in_(`LỆCH nguồn ${khongThu.ma}: đã khai không thu${khongThu.ngayCuoi ? ` từ sau ${khongThu.ngayCuoi}` : ""} mà có bản mới — khai khuôn vào bảng`);
      in_("KẾT QUẢ: HỎNG — 1 lệch");
      return { thoat: 1, stdout: out, soCanhBao, trangThai: "hong" };
    }
    if (khongThu) lyDoBoQua = "nằm trong danh sách không thu";
    else if (bangTen === null && !KHOA_SNN(tenThuMucNguon)) lyDoBoQua = "không nối được sổ nguồn";
    else if (maSo) lyDoBoQua = `nguồn ${maSo} ngoài bảng máy kiểm`;
    else lyDoBoQua = "nguồn ngoài sổ nguồn";
  }

  // ---- Nhóm 1: manifest theo khuôn ----
  if (lyDoBoQua !== null) {
    // Không kiểm sâu — bỏ qua có tên, kết luận BỎ QUA (2112-22 + 2012-4 lần 5/7).
    in_(`BỎ QUA kiểm có tên: ${lyDoBoQua}`);
    canhBao(1);
  } else {
    const soTepItems = tepKhai.filter((f) => /^items-\d+\.json\.gz$/.test(f.name)).length;
    const soItemKhai = manifest.counts?.items ?? 0;
    if (soItemKhai > 0 && soTepItems === 0)
      in_lech(lech, `manifest.files: thiếu tệp items (counts.items = ${soItemKhai} nhưng không có tệp items nào)`);
    for (const [truong, kieu] of Object.entries(HOP_DONG.manifest.batBuoc)) {
      const giaTri = manifest[truong];
      if (giaTri === undefined) in_lech(lech, `manifest: thiếu trường bắt buộc '${truong}'`);
      else if (!khopKieu(giaTri, kieu)) in_lech(lech, `manifest: trường '${truong}' sai kiểu (kỳ vọng ${kieu})`);
    }
    for (const [truong, kieu] of Object.entries(HOP_DONG.manifest.tuYChon))
      if (manifest[truong] !== undefined && !khopKieu(manifest[truong], kieu)) in_lech(lech, `manifest: trường '${truong}' sai kiểu (kỳ vọng ${kieu})`);
    if (typeof manifest.counts?.items !== "number")
      in_lech(lech, "manifest: counts.items thiếu hoặc không phải số");
    if (manifest.source !== tenThuMucNguon)
      in_lech(lech, `manifest: source không khớp tên nguồn từ tên thư mục`);
    // 2012-4 lần 7 (2): snapshotId phải khớp tên thư mục
    if (manifest.snapshotId !== tenThuMuc)
      in_lech(lech, `manifest: snapshotId không khớp tên thư mục`);
    // city khai trong bảng là chuẩn so; tiền tố tên thư mục là phép so phụ
    const cityKhai = khai.cityTheoVersion?.[String(manifest.schemaVersion)] ?? khai.city;
    const khopCity = Array.isArray(cityKhai) ? cityKhai.includes(manifest.city) : manifest.city === cityKhai;
    if (!khopCity)
      in_lech(lech, `manifest: city không khớp city khai trong bảng máy kiểm ('${Array.isArray(cityKhai) ? cityKhai.join(", ") : cityKhai}')`);
    if (manifest.city !== tenThuMucCity)
      in_lech(lech, `manifest: city không khớp tiền tố city của tên thư mục`);
    if (!khai.schemaVersions.includes(manifest.schemaVersion))
      in_lech(lech, `manifest: schemaVersion ${manifest.schemaVersion} không nằm trong danh sách hợp lệ [${khai.schemaVersions.join(", ")}] của nguồn`);
    if (Array.isArray(manifest.files) && tepKhai.length !== manifest.files.length)
      in_lech(lech, "manifest.files: có dòng không phải đối tượng");
    for (const f of tepKhai) {
      for (const [truong, kieu] of Object.entries(HOP_DONG.manifest.filesMoiDong)) {
        if (f[truong] === undefined) in_lech(lech, `manifest.files '${f.name}': thiếu trường bắt buộc '${truong}'`);
        else if (!khopKieu(f[truong], kieu)) in_lech(lech, `manifest.files '${f.name}': trường '${truong}' sai kiểu (kỳ vọng ${kieu})`);
      }
      if (typeof f.name === "string" && !duongTepAnToan(f.name)) in_lech(lech, `manifest.files '${f.name}': trường 'name' không phải đường tệp trong bản thu`);
    }
  }

  // ---- Nhóm 2: sha256 từng tệp items (Quy tắc tiêu thụ mục 2 — chỉ đọc) ----
  let tongItem = 0, itemLoi = 0;
  const items = [];
  if (lyDoBoQua === null) {
    for (const f of tepKhai) {
      if (typeof f.name !== "string" || !duongTepAnToan(f.name)) continue; // đã gọi tên ở nhóm 1
      const tep = join(duongNguon, f.name);
      if (!existsSync(tep)) { in_lech(lech, `files: tệp khai trong manifest nhưng không có trên đĩa`); continue; }
      if (!statSync(tep).isFile()) { in_lech(lech, `manifest.files '${f.name}': trường 'name' trỏ vào thứ không phải tệp`); continue; }
      let buf = null;
      try { buf = readFileSync(tep); } catch (e) { in_lech(lech, `files '${f.name}': không đọc được tệp (${e.code ?? "lỗi đọc"})`); continue; }
      const bam = createHash("sha256").update(buf).digest("hex");
      if (bam !== f.sha256) { in_lech(lech, `files: checksum sai '${f.name}'`); continue; }
      // 2012-4 lần 7 (2): bytes phải khớp kích thước tệp thật
      if (f.bytes !== undefined && f.bytes !== buf.length)
        in_lech(lech, `manifest.files '${f.name}': bytes không khớp kích thước tệp thật`);
      if (/^items-\d+\.json\.gz$/.test(f.name)) {
        let doc = null;
        try { doc = JSON.parse(gunzipSync(buf).toString("utf8")); }
        catch { in_lech(lech, `files '${f.name}': tệp items không đọc được JSON`); continue; }
        // 2012-4 lần 7 (3): tệp không phải mảng bản ghi → HỎNG, không ném
        if (!Array.isArray(doc) && !Array.isArray(doc?.items)) {
          in_lech(lech, `files '${f.name}': nội dung không phải mảng bản ghi`);
          continue;
        }
        const mang = Array.isArray(doc) ? doc : doc.items;
        for (const it of mang) items.push(it); // không trải mảng: tệp trên khoảng 120.000 bản ghi làm tràn ngăn xếp
      }
    }
    tongItem = items.length;
    // 2012-4 lần 7 (2): counts.items phải khớp số item đọc được thật
    const khaiItems = manifest.counts?.items;
    if (typeof khaiItems === "number" && khaiItems !== tongItem)
      in_lech(lech, `manifest.counts: items khai ${khaiItems} khác số item đọc được (${tongItem})`);
  }

  // ---- Nhóm 3: từng item theo khuôn chung ----
  let demItemDung = 0;
  const loai = manifest.coverage?.loai;
  const khuon = (it) => khuonCua(ma, { kind: it.kind, version: manifest.schemaVersion, loai, meta: it.meta });
  if (lyDoBoQua === null) {
    if (tongItem === 0) dung("item", "snapshot 0 item (hợp lệ về hình dạng — vd lượt hết việc)");
    items.forEach((it, soThuTu) => {
      // 2012-4 lần 7 (3): item null → HỎNG kèm lệch, không ném
      if (it === null || typeof it !== "object") {
        in_lech(lech, `item #${soThuTu}: bản ghi là null hoặc không phải đối tượng`);
        itemLoi++;
        return;
      }
      let ok = true;
      const { khongKind } = khuon(it);
      // BT4 lần 1 (E9): payload null hợp lệ khi kind khai payloadNullQuaLoi —
      // điều kiện meta.loi (chữ khác rỗng) xét ở nhóm 4; nhóm 3 không chặn sai kiểu
      // BT4 lần 2 (B.3): luật payload-null-quá-lỗi tra từ BẢNG KHUÔN, không cứng ở đây
      const nqlKhai = khai.payloadNullQuaLoi?.[String(manifest.schemaVersion)]?.[it.kind];
      for (const [truong, kieu] of Object.entries(HOP_DONG.item.batBuoc)) {
        if (it[truong] === undefined && truong === "meta" && khai.metaTuyChonVersion?.includes(manifest.schemaVersion)) continue;
        if (truong === "kind" && khongKind) continue;
        if (truong === "payload" && it.payload === null && nqlKhai) continue;
        if (it[truong] === undefined) { in_lech(lech, `item #${soThuTu}: thiếu trường bắt buộc '${truong}'`); ok = false; continue; }
        if (!khopKieu(it[truong], kieu)) { in_lech(lech, `item #${soThuTu}: trường '${truong}' sai kiểu (kỳ vọng ${kieu})`); ok = false; }
        // 2012-4 lần 7 (2): định danh rỗng cũng là lệch (không chỉ undefined)
        if (truong === "sourceId" && it.sourceId === "") { in_lech(lech, `item #${soThuTu}: trường 'sourceId' rỗng`); ok = false; }
      }
      if (it.source !== tenThuMucNguon) { in_lech(lech, `item #${soThuTu}: source không khớp nguồn snapshot`); ok = false; }
      if (!khongKind && !khopKind(khai, it.kind)) { in_lech(lech, `item #${soThuTu}: kind không thuộc danh sách kinds của nguồn`); ok = false; }
      const sellerKhai = khai.sellerBatBuocTheoVersion?.[String(manifest.schemaVersion)];
      if (sellerKhai && !khopKieu(it.seller, "object")) { in_lech(lech, `item #${soThuTu}: thiếu trường bắt buộc 'seller'`); ok = false; }
      else if (sellerKhai) {
        const { kieu, phone, phoneStatus } = HOP_DONG.seller;
        for (const t of sellerKhai) {
          const giaTri = it.seller[t];
          if (giaTri === undefined) { in_lech(lech, `item #${soThuTu}: thiếu trường bắt buộc 'seller.${t}'`); ok = false; }
          else if (kieu[t] && ((t === "accountRef" && giaTri === "") || !khopKieu(giaTri, kieu[t]))) { in_lech(lech, `item #${soThuTu}: seller.${t} rỗng, null hay sai kiểu (kỳ vọng ${kieu[t]})`); ok = false; }
        }
        if (it.seller.phoneStatus === "available" && it.seller.phone === null) { in_lech(lech, `item #${soThuTu}: seller.phone null mà phoneStatus là available`); ok = false; }
        if (it.seller.phone != null && !(typeof it.seller.phone === "string" && phone.test(it.seller.phone))) { in_lech(lech, `item #${soThuTu}: seller.phone không đúng khuôn +84`); ok = false; }
        if (it.seller.phoneStatus !== undefined && !phoneStatus.includes(it.seller.phoneStatus)) { in_lech(lech, `item #${soThuTu}: seller.phoneStatus không thuộc danh sách giá trị`); ok = false; }
      }
      if (ok) demItemDung++;
      else itemLoi++;
    });
    if (tongItem > 0)
      in_(`item khuôn chung: đạt ${demItemDung}/${tongItem} (lỗi ${itemLoi})`);
  }

  // ---- Nhóm 4: meta + payload bắt buộc theo kind ----
  let demMetaDung = 0, demMetaTong = 0;
  if (lyDoBoQua === null) {
    for (const [i, it] of items.entries()) {
      if (it === null || typeof it !== "object") continue; // đã lệch ở khuôn chung — không ném
      // metaEnum (S08 state): giá trị liệt kê theo kind
      const enumKhai = khai.metaEnum?.[it.kind];
      if (enumKhai) {
        for (const [truong, danhSach] of Object.entries(enumKhai)) {
          const giaTri = it.meta?.[truong];
          if (giaTri !== undefined && !danhSach.includes(giaTri))
            in_lech(lech, `item #${i}: meta.${truong} không thuộc giá trị hợp lệ của kind`);
        }
      }
      // trường riêng: có mặt, đúng kiểu; null chỉ khi bảng kiểu cho phép
      const k = khuon(it);
      const xetTruong = (nhom, ds, kieu) => {
        let du = true;
        for (const t of ds) {
          const giaTri = it[nhom]?.[t];
          if (giaTri === undefined) in_lech(lech, `item #${i}: ${nhom} thiếu trường bắt buộc '${t}' cho kind '${it.kind ?? loai}'`);
          else if (kieu[t] ? !khopKieu(giaTri, kieu[t]) : giaTri === null)
            in_lech(lech, `item #${i}: ${nhom} trường '${t}' ${giaTri === null ? "là null" : "sai kiểu"} (kỳ vọng ${kieu[t] ?? "khác null"})`);
          else continue;
          du = false;
        }
        return du;
      };
      // BT4 lần 1 (E9, Trả-lần-1 B.2): payload null của kind khai payloadNullQuaLoi —
      // hợp lệ KHI mọi trường điều kiện (loi) là chữ khác rỗng VÀ meta vẫn đủ các
      // trường bắt buộc còn lại; payload là object với data/meta null thì KHÔNG
      // được miễn (sai kiểu như thường — Trả-lần-1 B.1)
      const nql = khai.payloadNullQuaLoi?.[String(manifest.schemaVersion)]?.[it.kind];
      if (it.payload === null && nql) {
        let duDieuKien = true;
        for (const t of nql) {
          const giaTri = it.meta?.[t];
          if (typeof giaTri !== "string" || giaTri === "") {
            in_lech(lech, `item #${i}: payload null nhưng meta.${t} không phải chữ khác rỗng`);
            duDieuKien = false;
          }
        }
        // chỉ payload được miễn; meta vẫn xét đủ trường, đúng kiểu như bản ghi thường
        const duMeta = xetTruong("meta", k.meta, k.kieuMeta);
        if (duDieuKien && duMeta) { demMetaDung++; continue; }
        itemLoi++;
        continue;
      }
      xetTruong("payload", k.payload, k.kieuPayload);
      // 2012-4 lần 5 (1): khai metaBatBuoc rỗng [] KHÔNG có nghĩa «đạt luôn» —
      // khi kind khai metaMotTrongHai thì phải khớp ít nhất một bộ, bất kể [] hay không
      const bang = k.meta;
      const haiHai = khai.metaMotTrongHai?.[it.kind];
      const coKhai = (Array.isArray(bang) && bang.length > 0) || Array.isArray(haiHai);
      if (!coKhai) continue; // không khai gì — meta tuỳ chọn, khuôn chung đã kiểm
      if (it.meta === null) { demMetaTong++; continue; } // đã lệch ở khuôn chung
      demMetaTong++;
      let du = true;
      if (Array.isArray(haiHai)) {
        const khopBo = haiHai.find((bo) => bo.every((t) => it.meta?.[t] !== undefined));
        if (!khopBo) {
          du = false;
          // gọi tên trường thiếu của từng bộ, bộ gần khớp nhất đứng đầu
          const thieu = haiHai.map((bo) => bo.filter((t) => it.meta?.[t] === undefined)).sort((a, b) => a.length - b.length);
          in_lech(lech, `item #${i}: meta không khớp bộ nào của khai một-trong-hai cho kind '${it.kind}' (thiếu ${thieu.map((ds) => `'${ds.join("', '")}'`).join(" hoặc ")})`);
        }
        if (khopBo && !xetTruong("meta", khopBo, k.kieuMeta)) du = false; // trường của bộ khớp: đúng kiểu, null chỉ khi bảng cho phép
      }
      if (!xetTruong("meta", bang, k.kieuMeta)) du = false;
      if (du) demMetaDung++;
    }
    if (demMetaTong > 0)
      in_(`meta theo kind: đạt ${demMetaDung}/${demMetaTong}`);
  }

  // ---- Kết luận ----
  const soLech = lech.length;
  for (const l of lech) in_(`LỆCH ${l}`);
  // 2012-4 lần 8 (B): mọi lý do bỏ qua (không chỉ ngoài-sổ) → BỎ QUA, thoát 0
  if (lyDoBoQua !== null) {
    in_(`KẾT QUẢ: BỎ QUA (${lyDoBoQua})${soCanhBao ? ` · cảnh báo ${soCanhBao}` : ""}`);
    return { thoat: 0, stdout: out, soCanhBao, trangThai: "bo-qua" };
  }
  if (soLech === 0) {
    in_(`KẾT QUẢ: ĐẠT — snapshot khớp bản máy kiểm (nguồn sổ ${ma}, schemaVersion ${manifest.schemaVersion}, ${tongItem} item khớp bản máy kiểm)${soCanhBao ? ` · cảnh báo ${soCanhBao}` : ""}`);
    return { thoat: 0, stdout: out, soCanhBao, trangThai: "dat" };
  }
  in_(`KẾT QUẢ: HỎNG — ${soLech} lệch`);
  return { thoat: 1, stdout: out, soCanhBao, trangThai: "hong" };
}

// trợ giúp nhỏ: đẩy lệch (tách để dòng kiểm giữ gọn)
function in_lech(mang, tin) { mang.push(tin); }

// ---- CLI: đọc sổ nguồn rồi truyền bảng tên vào bộ kiểm thuần ----
// chỉ chạy khi tệp được gọi TRỰC TIẾP (test import phải không chạy CLI)
const chayTrucTiep = process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1]);
if (chayTrucTiep) {
  if (!duong || !existsSync(join(duong, "manifest.json"))) {
    console.error("dùng: node kiem.mjs <đường-thư-mục-snapshot> (phải có manifest.json)");
    process.exit(1);
  }
  const bangTen = await docBangTen();
  if (bangTen === null)
    console.error("sổ nguồn không nối được — nguồn tra-sổ sẽ bỏ qua có tên (0 đỏ, 2112-22)");
  // 2012-4 lần 7 (4): truyền NULL (không Map rỗng) — lý do bỏ qua đúng «không nối được sổ nguồn»
  const kq = kiemSnapshot(duong, bangTen);
  // thoát sau khi ống đã nhận hết: process.exit ngay thì macOS cắt đầu ra ở 64 KB
  process.stdout.write(kq.stdout, () => process.exit(kq.thoat));
}
