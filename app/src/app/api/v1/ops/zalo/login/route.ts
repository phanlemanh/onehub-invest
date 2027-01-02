import { NextResponse } from "next/server";

import { kiemQuyen } from "@/lib/ops-access";
import { LoiViec, ghiRoiLam } from "@/lib/audit";
import { docTiep, moSoDoc, trangThaiSauDangNhap, type MaTrangThai, type SoDoc, type TrangThaiDangNhap } from "@/lib/bai-dau-sau-dang-nhap";
import {
  AccountIdError,
  cancelZaloLogin,
  coTienTrinhDangNhap,
  kenhNoi,
  startZaloLogin,
  zaloAdminPaths,
  zaloLoginStatus,
  type LuotDangNhap,
} from "@/lib/zalo-admin";

export const dynamic = "force-dynamic";

/**
 * Luồng QR login tài khoản zalouser từ web:
 *   POST   { accountId }   → dừng lượt cũ, spawn `channels login` detached, trả QR base64 + trạng thái
 *   GET    ?account=<id>   → poll: QR còn quét được, trạng thái từ lúc xin mã tới bài S03 mới đầu tiên (VH6)
 *   DELETE ?account=<id>   → huỷ process login
 * Phản hồi chỉ có mã trạng thái và giờ — không tên nhóm, người đăng, tên hay hồ sơ tài khoản thu (tầng A).
 * Quyền `zalo.admin` (admin, không bearer — TV1); bật và huỷ đăng nhập ghi audit trước khi chạy/dừng tiến trình.
 */

/** Giữ trạng thái của một lần đăng nhập 60 phút: đóng hộp hay tải lại trang vẫn xem được, hôm sau thì không còn. */
const GIU_MS = 60 * 60_000;
/** Chỗ đọc nhật ký của từng lượt đăng nhập; lượt bị thay thì sổ của nó tự mất. */
const soDoc = new WeakMap<LuotDangNhap, SoDoc>();

const truocMoc = (ma: MaTrangThai): TrangThaiDangNhap => ({ ma, dangNhapLuc: null, luc: null, han: null, nhacLuc: null });

/** Trạng thái của một lượt đã thoát 0: mốc là lúc lệnh thoát, không phải lúc bấm nút. */
async function sauDangNhap(accountId: string, luot: LuotDangNhap | null): Promise<TrangThaiDangNhap | null> {
  const moc = luot?.ketThuc?.luc;
  if (!luot || moc === undefined || Date.now() - moc > GIU_MS) return null;
  const so = soDoc.get(luot) ?? moSoDoc(luot.nhatKy);
  soDoc.set(luot, so);
  await docTiep(zaloAdminPaths().hookLog, so, moc, accountId);
  // Kênh cần vài chục giây để chạy lại; có bài rồi thì khỏi hỏi.
  const kenh = so.baiLuc === null && Date.now() - moc > 60_000 ? await kenhNoi(accountId) : null;
  return trangThaiSauDangNhap({ moc, baiLuc: so.baiLuc, hongLuc: so.hongLuc, loiDoc: so.loiDoc, kenh, now: Date.now() });
}

/** `truoc`: lượt mới dừng trước khi có mã thì phiên cũ vẫn còn, nên trạng thái của lần thành công trước vẫn đúng. */
async function docTrangThai(accountId: string) {
  const { qrBase64, processAlive, luot, thanhCong } = await zaloLoginStatus(accountId);
  const ra = (trangThai: TrangThaiDangNhap | null, truoc: TrangThaiDangNhap | null = null) => ({ qrBase64, processAlive, trangThai, truoc });
  if (!luot || luot === thanhCong) return ra(await sauDangNhap(accountId, thanhCong));
  if (!luot.ketThuc) return ra(truocMoc(qrBase64 ? "cho-quet" : luot.anhLuc === null ? "sinh-ma" : "ma-het-han"));
  if (Date.now() - luot.ketThuc.luc > GIU_MS) return ra(null);
  if (luot.anhLuc !== null) return ra(truocMoc("chua-dang-nhap"));
  return ra(truocMoc("chua-co-ma"), await sauDangNhap(accountId, thanhCong));
}

export async function POST(req: Request) {
  const q = await kiemQuyen(req, "zalo.admin");
  if (!q.ok) return q.res;
  const body: unknown = await req.json().catch(() => null);
  // Không cắt khoảng trắng: id đệm khoảng trắng là id lạ (bước kiểm trong startZaloLogin trả 400).
  const raw = body && typeof body === "object" ? (body as { accountId?: unknown }).accountId : undefined;
  const accountId = typeof raw === "string" ? raw : "";
  try {
    const r = await ghiRoiLam(q.actor, "zalo.admin", { thao_tac: "login.start", accountId }, () => startZaloLogin(accountId));
    const t = await docTrangThai(accountId);
    // Lời xin mã bị một lời khác thay thì về tay không: trả mã của lượt đang chạy.
    return NextResponse.json({ ...r, ...t, qrBase64: t.qrBase64 ?? r.qrBase64 });
  } catch (e) {
    if (!(e instanceof LoiViec)) return NextResponse.json({ error: "không ghi được nhật ký — không bắt đầu đăng nhập" }, { status: 500 });
    return NextResponse.json(
      { error: e.message || "lỗi bắt đầu login" },
      { status: e.goc instanceof AccountIdError ? 400 : 500 },
    );
  }
}

export async function GET(req: Request) {
  const q = await kiemQuyen(req, "zalo.admin");
  if (!q.ok) return q.res;
  const accountId = new URL(req.url).searchParams.get("account");
  if (!accountId) return NextResponse.json({ error: "thiếu account" }, { status: 400 });
  return NextResponse.json(await docTrangThai(accountId));
}

export async function DELETE(req: Request) {
  const q = await kiemQuyen(req, "zalo.admin");
  if (!q.ok) return q.res;
  const accountId = new URL(req.url).searchParams.get("account");
  if (!accountId) return NextResponse.json({ error: "thiếu account" }, { status: 400 });
  // Không có tiến trình đăng nhập nào: không có gì để dừng, không dòng audit.
  if (!coTienTrinhDangNhap(accountId)) return NextResponse.json({ ok: true });
  try {
    await ghiRoiLam(q.actor, "zalo.admin", { thao_tac: "login.cancel", accountId }, () => cancelZaloLogin(accountId));
  } catch (e) {
    if (!(e instanceof LoiViec)) return NextResponse.json({ error: "không ghi được nhật ký — không dừng đăng nhập" }, { status: 500 });
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
