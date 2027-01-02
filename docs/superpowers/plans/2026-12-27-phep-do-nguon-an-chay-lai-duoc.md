# HT106 phép đo nguồn ẩn chạy lại được — kế hoạch

**Đích:** 35 phép của bốn hồ sơ data-api đo đúng mã sau BT11. Thiết kế:
`docs/superpowers/specs/2026-12-27-phep-do-nguon-an-chay-lai-duoc-design.md`; hợp đồng và 12 phép: `_acceptance/phep-do-nguon-an-chay-lai-duoc/`.

**Ràng buộc:** không sửa mã sản phẩm, `_acceptance/config.yaml`, hợp đồng, báo cáo hay chữ ký của bốn hồ sơ cũ. Ô chạm DB chỉ chạy trên
khe M5. Mẫu cấy không khớp đúng một chỗ thì thoát 2 nêu tệp.

| # | Việc | Tệp | Kiểm | Trạng thái |
|---|---|---|---|---|
| 1 | Sửa thước sáu phép | `probes/pha.mjs`, `probes/do-db.mjs` (tin hiển thị được) · `probes/moi-route.mjs` (lược đồ mẫu) · `probes/pha.mjs` (liên hệ người bán) | E1–E4 | viết xong; mẫu cấy và phần chấm đã thử trên nhật ký giả, ô chạm DB chờ khe |
| 2 | Phép thay cho bảy phép nghỉ | `rang/so-va-tay.mjs`, `rang/con-gia-tri.mjs`; E5–E7 gọi lệnh của BT11 | E5–E9 | E8, E9 đạt tại máy; E5–E7 chờ khe |
| 3 | Viết lại chữ | bốn `evals.yaml` | E10 | xong |
| 4 | Khai nghỉ bảy phép | ba `evals.yaml` | E10 | xong, commit giữ ở máy tới khi ký |
| 5 | Chạy lại 28 phép còn dùng | `rang/con-song.mjs` | E11, E12 | danh sách đúng 28 phép, 14 lệnh; lượt chạy chờ khe |

Sau khi BT11 vào main: lấy main một lần, vẽ lại bản đồ, xin khe, chấm. Ký xong ghim năm hồ sơ trong một làn rồi mới đẩy commit khai nghỉ.
