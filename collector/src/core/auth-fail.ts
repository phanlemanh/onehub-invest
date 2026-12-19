/**
 * auth-fail — dòng chuẩn lỗi xác thực một nguồn (VHZ4, dong-chuan-auth-fail):
 * `AUTH FAIL [S0x] <ISO UTC có Z>` ghi ra stderr, đúng một dòng mỗi lượt hỏng.
 * Khuôn khớp KHUON_AUTH_FAIL (scripts/lib/canh-bao/dieu-kien.mjs) để bộ đọc VH1
 * bắt tín hiệu `auth-fail-S0x`. Dòng chỉ mang mã và giờ — không token, cookie,
 * mã tài khoản, đường dẫn, tên miền nguồn. Mã thoát CLI không đổi.
 */

const DANG_MA = /^S\d{2}$/;

/** Dòng chuẩn: ném Error nêu mã khi mã không khớp ^S\d{2}$. */
export function dongAuthFail(ma: string, now: number = Date.now()): string {
  if (!DANG_MA.test(ma)) throw new Error(`auth-fail: mã nguồn sai dạng ('${ma}') — phải khớp ^S\\d{2}$`);
  return `AUTH FAIL [${ma}] ${new Date(now).toISOString()}`;
}

/** Ghi dòng chuẩn ra bộ ghi (mặc định stderr) đúng một lần; mã sai thì ném TRƯỚC khi gọi bộ ghi. */
export function ghiAuthFail(
  ma: string,
  now: number = Date.now(),
  ghi: (s: string) => void = (s) => process.stderr.write(s),
): void {
  const dong = dongAuthFail(ma, now); // ném trước khi ghi khi mã sai
  ghi(dong + "\n");
}
