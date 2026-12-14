import { createHash, randomBytes } from "node:crypto";

/**
 * Khuôn khoá khách API — BẢN CHÉP của `data-api/src/lib/khoa-khach.ts` (PB14; app không nhập được data-api). Test PB16
 * (`tests/khach-api-ops.test.tsx`) so từng hàm với bản của data-api: sửa một bên mà quên bên kia thì đỏ.
 * Khoá `ohk_` + 43 ký tự base64url của 32 byte ngẫu nhiên; DB chỉ giữ sha256 hex và 12 ký tự đầu.
 */
export const TIEN_TO_KHOA = "ohk_";
export const DO_DAI_TIEN_TO_LUU = 12;
export const KHUON_KHOA = /^ohk_[A-Za-z0-9_-]{43}$/;

export function taoKhoa(): string {
  return TIEN_TO_KHOA + randomBytes(32).toString("base64url");
}

export function bamKhoa(khoa: string): string {
  return createHash("sha256").update(khoa, "utf8").digest("hex");
}

export function tienToKhoa(khoa: string): string {
  return khoa.slice(0, DO_DAI_TIEN_TO_LUU);
}
