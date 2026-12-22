# khong-cloud.sh — nạp bằng `source` ở đầu mỗi probe. "${KHONG_CLOUD[@]}" <lệnh> chạy lệnh với môi trường không có khoá cloud: bỏ mọi biến
# SUPABASE_*, CLOUD_*, POSTGRES_* và đổi HOME sang thư mục trống, vì sync-cloud.mjs còn đọc khoá từ ~/.oneinvest/cloud.env. Lệnh docker và
# db-thu.sh chạy ngoài lớp này (docker cần HOME thật). Còn thấy khoá thì thoát 2 trước khi chạy gì.
NHA_TRONG="$(mktemp -d)"
KHONG_CLOUD=(env)
while IFS= read -r b; do KHONG_CLOUD+=(-u "$b"); done < <(env | sed -nE 's/^((SUPABASE|CLOUD|POSTGRES|VERCEL)_[A-Za-z0-9_]*)=.*/\1/p')
KHONG_CLOUD+=("HOME=$NHA_TRONG")
"${KHONG_CLOUD[@]}" node -e '
  const thay = Object.keys(process.env).filter((k) => /^(SUPABASE|CLOUD|POSTGRES|VERCEL)_/.test(k));
  if (require("fs").existsSync(require("path").join(require("os").homedir(), ".oneinvest", "cloud.env"))) thay.push("cloud.env");
  if (thay.length) { console.error("khong-cloud: còn thấy " + thay.join(", ")); process.exit(1); }' || exit 2
