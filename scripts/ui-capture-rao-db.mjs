#!/usr/bin/env node
// ui-capture-rao-db.mjs <url> — rào của scripts/ui-capture.sh. Chụp trang /ops tạo tài khoản thử bằng
// dev-ops-account.mjs; thiếu DATABASE_URL thì script đó rơi về DB chung :5433 (đã xảy ra hai lần, 03/12).
// Trang ngoài /ops không chạm DB nên không đòi biến. Mã thoát: 0 cho đi · 2 URL sai · 8 thiếu DATABASE_URL.
let duong;
try {
  duong = new URL(process.argv[2]).pathname;
} catch {
  console.error("ui-capture: URL không đọc được");
  process.exit(2);
}
// Cùng phép nhận trang /ops với capture() trong ui-capture-login.mjs.
const ops = duong === "/ops" || duong.startsWith("/ops/");
if (ops && !(process.env.DATABASE_URL ?? "").trim()) {
  console.error(
    "ui-capture: thiếu DATABASE_URL — dừng, không chụp. Chụp trang /ops có ghi tài khoản thử vào DB; " +
      "đặt DATABASE_URL trỏ đúng DB mà app đang chạy dùng (DB thử), không dùng DB chung :5433.",
  );
  process.exit(8);
}
