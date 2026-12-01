# HT53 — ci-test-local chạy container node bằng user thường

Hàng nền phát sinh, GS giao 30/11 (dãy P4, T2, không mã lộ trình).

## Vấn đề

`scripts/ci-test-local.mjs` chạy từng job của `.github/workflows/ci-test.yml` trong `docker run node:<bản>` không có `--user`,
nên test chạy bằng root. Root bỏ qua quyền tệp: ca `QV-AC-5 zalo` (`app/tests/quyen-bon-vai.test.tsx:612`) `chmod 0o444` tệp
cấu hình rồi đòi `zalo/groups POST` trả từ 400 trở lên, nhưng root ghi được nên trả 200 — đỏ giả ở mọi lượt soát M5 (b10f40dc9,
edffbe0de: «việc lỗi phải ≥ 400 (được 200)»). Runner GitHub chạy bằng user `runner` nên CI thật xanh.

## Cách sửa

- `nguoiChay()` trả `uid:gid` của tiến trình gọi và `HOME=/tmp/ci-home`; tiến trình gọi là root thì ném có tên (không chạy
  container root lặng lẽ).
- `lenhDocker({...})` dựng đối số `docker run` với `--user <uid:gid>`, `-e HOME=…`, và tạo `$HOME` trước script của job
  (`git config --global`, cache npm cần HOME ghi được).
- `chayJob` dùng `lenhDocker`. Container PostGIS của service giữ nguyên.

KHÔNG cho ca QV-AC-5 bỏ qua khi root — lời giao của GS.

## Bảng phủ ca

| Chiều | Giá trị | Ca | Ai đọc phía sau |
|---|---|---|---|
| uid gọi | user thường (501:20, 1001:1001) · root · thiếu | CTU-AC-1 | `chayJob` |
| Đối số docker | có `--user` trước ảnh · thiếu · root | CTU-AC-2 | docker |
| Ngữ nghĩa quyền | user thường ghi 0444 bị chặn · đối chứng root ghi được | CTU-AC-3 | ca QV-AC-5 |
| Job thật | job app trên bản sạch HEAD | `ht53_ci_app` | soát M5, người ký hồ sơ có app |
