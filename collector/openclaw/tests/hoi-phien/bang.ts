// bang.ts (VHZ3-AC-2) — bảng «mốc của lượt hỏi × việc xen vào × câu trả lời × phiên lưu còn hay chết», quét hết, không chọn ca.
// Luật: chỉ kết luận mất phiên khi có bằng chứng dương. Bằng chứng dương: kho trống; máy chủ từ chối đăng nhập bằng phiên lưu; phiên vừa đăng nhập ra
// trong chính lượt này, hay phiên của kết nối đang sống, bị từ chối. Bằng chứng về một phiên đã bị việc khác thay thì không tính.
// Việc cuối là HAI việc nối nhau. Bảng 226 ô trước 30/12 mỗi ô chỉ có một việc xen vào nên không thấy: quét QR xong thì phiên mới luôn nằm trong bộ nhớ,
// so bộ nhớ là đủ; phải bỏ tiếp phiên mới ấy thì bộ nhớ mới trống lại y như lúc lượt A đi hỏi.
// Lượt A bắt đầu ở giây 0, việc xen vào từ giây 0,5, câu trả lời A đang chờ về ở giây 9.
import { appendFileSync } from "node:fs";
import { expect, vi } from "vitest";
import { getZaloUserInfo } from "../../../extensions/zalouser/src/zalo-js.js";
import { GIAY, type KetQuaHoi, moSan, PHUT, type San } from "./khung.js";
import { KetNoiGia } from "./mang-gia.js";

export const MOC = ["đọc kho", "đăng nhập", "hỏi phiên sẵn có", "hỏi phiên vừa đăng nhập", "đăng nhập lại", "hỏi lần hai", "hỏi lúc kết nối đang sống"] as const;
export const VIEC = ["không gì", "lượt khác đã thay phiên", "lượt khác đang đăng nhập", "lượt khác bỏ phiên, đăng nhập hỏng vì mạng", "kênh lên rồi kết nối đóng", "lượt khác chờ chung lần đăng nhập", "kênh mở, chờ chung lần đăng nhập", "quét QR xong", "quét QR xong, phiên mới rớt mạng ngay"] as const;
export const TRA_LOI = ["được", "từ chối", "rớt mạng", "quá giờ"] as const;
type O = { moc: (typeof MOC)[number]; viec: (typeof VIEC)[number]; traLoi: (typeof TRA_LOI)[number]; con: boolean };

const cho = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const laQR = (viec: O["viec"]) => viec.startsWith("quét QR xong");
const DANG_NHAP = new Set<string>(["đăng nhập", "đăng nhập lại"]);
const chung = (viec: O["viec"]) => viec.endsWith("chờ chung lần đăng nhập");

/** Ô có thể xảy ra thật. Trả câu lý do nếu không. */
function boVi({ moc, viec, traLoi, con }: O): string | null {
  // Lượt A giữ khoá đăng nhập thì lượt khác và kênh chỉ chờ chung: không ai thay, bỏ hay đóng được gì. Ngoài hai mốc ấy thì không có gì để chờ chung.
  if (viec !== "không gì" && !laQR(viec) && chung(viec) !== DANG_NHAP.has(moc)) return "đang đăng nhập thì mọi lượt khác chờ chung, và chỉ lúc ấy";
  if (moc === "đọc kho" && viec === "lượt khác bỏ phiên, đăng nhập hỏng vì mạng") return "chưa ai đăng nhập thì không có phiên để bỏ";
  if (!con && (traLoi === "được" || laQR(viec))) return "phiên lưu vừa dùng được thì chưa chết";
  if (moc === "đọc kho" && (traLoi === "rớt mạng" || traLoi === "quá giờ")) return "bước đọc kho không ra mạng; kho đọc lỗi đo ở E1";
  if (moc === "đọc kho" && traLoi === "từ chối" && (laQR(viec)) !== con) return "kho trống là phiên lưu chết, trừ khi vừa quét QR";
  if (moc === "đọc kho" && traLoi === "từ chối" && viec !== "không gì" && !laQR(viec)) return "kho trống thì không lượt nào có phiên";
  if (laQR(viec) && traLoi === "được" && moc !== "đọc kho") return "quét QR xong thì máy chủ bỏ phiên cũ";
  if (con && traLoi === "từ chối" && DANG_NHAP.has(moc) && !laQR(viec)) return "từ chối đăng nhập bằng phiên lưu là phiên lưu chết";
  return null;
}
export const cacO: O[] = MOC.flatMap((moc) => VIEC.flatMap((viec) => TRA_LOI.flatMap((traLoi) => [true, false].map((con) => ({ moc, viec, traLoi, con }))))).filter((o) => !boVi(o));
export const tenO = (o: O) => `${o.moc} · ${o.viec} · ${o.traLoi} · phiên lưu ${o.con ? "còn" : "chết"}`;

/** Kết luận được phép. Cột «không gì» đòi đúng một kết luận, để không ai qua được bảng bằng cách lúc nào cũng nói «chưa hỏi được». */
export function phaiLa({ moc, viec, traLoi, con }: O): KetQuaHoi[] {
  if (viec === "không gì") {
    if (traLoi === "được") return ["linked"];
    if (traLoi !== "từ chối") return ["unknown"];
    return moc === "hỏi phiên sẵn có" && con ? ["linked"] : ["not-linked"];
  }
  return con ? ["linked", "unknown"] : ["unknown", "not-linked"];
}

/** Gây việc xen vào. Trả về phép kiểm, gọi ngay trước khi câu trả lời của lượt A về: việc ghi trên nhãn phải để lại dấu vết thật, ở mọi mốc. */
async function xen(s: San, viec: O["viec"], coPhien: boolean, a0: number): Promise<() => void> {
  const { may } = s;
  const cu = may.soDangNhap;
  const da = s.cacLuotHoi.length;
  const hong = may.soHongBuocHai;
  const phai = (dung: boolean, cau: string) => expect(dung, `VHZ3 khung: việc xen vào không xảy ra (${viec}): ${cau}`).toBe(true);
  if (viec === "không gì") return () => phai(may.soDangNhap === cu && s.cacLuotHoi.length === da, "có lượt khác chen vào");
  if (laQR(viec)) {
    s.quetXong();
    await cho(2 * GIAY);
    expect(may.chiNhanCookie, "VHZ3 khung: chưa quét QR xong").not.toBeNull();
    if (viec !== "quét QR xong") {
      const dang = may.dang;
      may.dang = "mang";
      const daHoi = s.cacLuotHoi.length;
      void s.hoiPhien(); // lượt khác hỏi trên phiên vừa quét thì rớt mạng: phiên ấy bị bỏ khỏi bộ nhớ
      await cho(1 * GIAY);
      expect(s.cacLuotHoi.length, "VHZ3 khung: lượt hỏi trên phiên vừa quét chưa xong").toBe(daHoi + 1);
      may.dang = dang;
    }
    return () => {};
  }
  if (viec === "lượt khác chờ chung lần đăng nhập") {
    void s.hoiPhien();
    return () => expect([s.dangHoi, may.soDangNhap - cu, may.dangChoDangNhap, KetNoiGia.dangMo.length], `VHZ3 khung: việc xen vào không xảy ra (${viec})`).toEqual([2, 0, 1, 0]);
  }
  if (viec === "kênh mở, chờ chung lần đăng nhập") {
    void s.mo();
    return () => expect([s.dangHoi, may.soDangNhap - cu, may.dangChoDangNhap, KetNoiGia.dangMo.length], `VHZ3 khung: việc xen vào không xảy ra (${viec})`).toEqual([2, 0, 1, 0]);
  }
  if (viec === "kênh lên rồi kết nối đóng") {
    if (KetNoiGia.dangMo.length === 0) void s.mo();
    await cho(7.4 * GIAY);
    phai(KetNoiGia.dangMo.length === 1, "kênh chưa lên để đóng");
    KetNoiGia.dangMo[0]!.dong(1006, "");
    return () => phai(KetNoiGia.dangMo.length === 0, "kết nối chưa đóng");
  }
  // Lượt B gặp đúng phiên A đang dùng và bị từ chối, nên bỏ phiên ấy rồi đăng nhập lại. Lúc kênh đang sống thì chính kênh đăng nhập lại, sau 5 giây.
  if (coPhien) may.phienBo.add(cu);
  if (viec === "lượt khác đang đăng nhập") may.chamDangNhap.set(cu + 1, 10 * GIAY);
  if (viec === "lượt khác bỏ phiên, đăng nhập hỏng vì mạng") may.dang = "buoc-hai";
  void s.hoiPhien();
  await cho(2 * GIAY);
  // Mạng lành lại ngay sau lần đăng nhập hỏng đầu tiên, để câu trả lời của lượt A về trên mạng lành.
  while (may.dang === "buoc-hai" && may.soHongBuocHai === hong && Date.now() < a0 + 8 * GIAY) await cho(0.25 * GIAY);
  if (may.dang === "buoc-hai") may.dang = null;
  return () => {
    phai(may.soDangNhap > cu, "không có lần đăng nhập nào thêm");
    if (viec === "lượt khác đang đăng nhập") phai(may.dangChoDangNhap === 1, "không ai còn đang đăng nhập");
    if (viec === "lượt khác bỏ phiên, đăng nhập hỏng vì mạng") phai(may.soHongBuocHai > hong, "không lần đăng nhập nào hỏng");
  };
}

export async function chayO(o: O, giu: (s: San) => void): Promise<void> {
  const song = o.moc === "hỏi lúc kết nối đang sống";
  const s = await moSan(song ? {} : { sucKhoeSauMs: 5 * PHUT });
  giu(s);
  const { may } = s;
  if (laQR(o.viec)) await s.moQuetQR();
  if (song) {
    const mo = s.mo();
    await cho(12 * PHUT);
    await mo;
    expect(KetNoiGia.dangMo.length, "VHZ3 khung hỏng: kênh không sống trước khi gây lỗi").toBe(1);
    await cho(s.nhipKe - Date.now() + 5 * GIAY);
  }
  const TRE = o.traLoi === "quá giờ" ? 300 * GIAY : 9 * GIAY;
  if (o.moc === "hỏi phiên sẵn có" || o.moc === "đăng nhập lại" || o.moc === "hỏi lần hai") await getZaloUserInfo(s.hoSo);
  const n = may.soDangNhap; // phiên đang có trong bộ nhớ, nếu có
  let cua = n; // phiên mà câu trả lời ở giây 9 nói về
  if (o.moc === "đọc kho") {
    may.chamKho = 9 * GIAY;
    if (o.traLoi === "từ chối") may.dang = "kho-trong";
  } else if (o.moc === "đăng nhập") {
    may.chamDangNhap.set((cua = n + 1), TRE);
  } else if (o.moc === "hỏi phiên vừa đăng nhập") {
    may.cham.set((cua = n + 1), TRE);
  } else if (o.moc === "đăng nhập lại") {
    may.phienBo.add(n);
    may.chamDangNhap.set((cua = n + 1), TRE);
  } else if (o.moc === "hỏi lần hai") {
    may.phienBo.add(n);
    may.cham.set((cua = n + 1), TRE);
  } else {
    may.cham.set(n, TRE);
  }
  const a0 = Date.now();
  const a = s.hoiPhien();
  await cho(0.5 * GIAY);
  expect([may.soDangNhap, s.cacLuotHoi.at(-1)?.luc === Date.now()], "VHZ3 khung: lượt A không ở đúng mốc").toEqual([cua, false]);
  may.cham.clear();
  may.chamDangNhap.clear();
  if (may.dang === "kho-trong" && o.con) may.dang = null; // lượt A đã đọc thấy kho trống
  const kiem = await xen(s, o.viec, o.moc !== "đọc kho", a0);
  await cho(Math.max(0, a0 + 8.5 * GIAY - Date.now()));
  kiem();

  if (o.traLoi === "từ chối") may.phienBo.add(cua);
  else may.phienBo.delete(cua);
  const chet = o.moc === "đọc kho" && !o.con ? ("kho-trong" as const) : ("tu-choi-khong-data" as const);
  if (o.traLoi === "rớt mạng") {
    may.dang = "mang";
    await cho(1 * GIAY);
  }
  may.dang = o.con ? null : chet;
  await cho(30 * GIAY);
  const kq = await a;
  await cho(60 * GIAY);
  const sau = s.hoiPhien();
  await cho(30 * GIAY);
  const kqSau = await sau;
  if (process.env.HP_RA) appendFileSync(process.env.HP_RA, `${JSON.stringify({ ten: tenO(o), o, kq, kqSau, soDangNhap: 0 })}\n`);
  const phai = phaiLa(o);
  if (kq === "not-linked" && !phai.includes(kq)) expect.fail("VHZ3-AC-2 kết luận mất phiên khi chưa có bằng chứng");
  expect(phai, `VHZ3-AC-2 kết luận sai: ${kq}`).toContain(kq);
  expect(kqSau, "VHZ3-AC-2 lượt hỏi kế tiếp vẫn chưa ra sự thật").toBe(o.con ? "linked" : "not-linked");
}
