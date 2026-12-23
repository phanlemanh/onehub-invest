# HT79 nâng kit 3.11.0 — thiết kế (22/12/2026)

## Vì sao, và vì sao giữa đợt

Lời Mạnh 22/12 ở phiên kit: «Nếu chọn điểm để nâng cấp giữa đợt MSD được không?», rồi «Chuyển kế hoạch». Kế hoạch ấy: chuẩn bị
ngay, nâng trong một khoảng ngừng cấp lượt sau khi HT72 bộ test dài chia phần song song vào `main`. Luật rút ra từ HT65 là
«không đổi giữa đợt», vì lần ấy gói điều phối đổi tên và đổi hành vi. Lần này mã của gói `dispatch` trùng byte giữa hai bản; chỉ
số bản và khuôn `LUAT.md` cho đợt mở mới là đổi.

Được gì: bản sửa không chạm sản phẩm thì chấm lại cùng lượt, một lần, không tính vào trần ba lượt; lượt kẹt vì hạ tầng chạy lại mà
không chạy lại eval đã xanh; mốc mang kết quả sang do máy tự tính.

## Đổi gì

| Chỗ | Đổi | Đo bằng |
|---|---|---|
| `.claude/settings.json` | `ref` v3.10.0 → v3.11.0 | AC-1 |
| Lớp chép CI (34 tệp) | chép lại ba tệp, thêm `lib/khoa-mac-dinh.cjs` | AC-2 |
| Phán quyết của lưới | không đổi | AC-3 |
| `_acceptance/config.yaml`, workflow, hồ sơ khác | không chạm | AC-4 |
| Script ghi cứng số bản | ba tệp sang 3.11.0 | AC-5 |
| Gói trên hai máy | `may/kit-may.py`: sao lưu, nâng, kiểm, lùi | AC-6 |
| Lõi của đợt và thứ tự làm | các bước trong khoảng ngừng, cách lùi | AC-7 |

## Quyết định chính

1. **Không cài 3.11.0 lên M5 trước khoảng ngừng.** `resolve-plugin.mjs` lấy bản cao nhất trong bộ đệm, nên cài cạnh nhau là đổi bản
   của lượt đang chạy. Kế hoạch gốc nói «cài cạnh»; số đo nói không được.
2. **Lùi trên máy trước, rồi đổi ghim của kho.** Bộ dò lấy bản cao nhất trong bộ đệm, nên phải đưa 3.11.0 ra khỏi đó. Lớp CI 3.11.0 trên
   `main` cho cùng phán quyết nên để lại được. Một công cụ làm cả nâng lẫn lùi, chạy lại được khi đứt giữa chừng. Sửa 23/12: phiên mở ở nơi
   chưa ghim v3.10.0 đưa 3.11.0 về lại, nên lùi hẳn cần thêm một PR đổi ghim, mọi worktree lấy `main` và ghim tạm ở kho khác (kế hoạch, phần B của mục lùi).
3. **Phép đo tệp chép so với băm git của thẻ**, ghi trong `rang/tep-v3.11.0.txt`, để chấm được ở máy chưa cài 3.11.0. Riêng AC-5, AC-6
   cần cả hai bản gói nên phải chấm ở máy có chúng (hôm nay là Mac mini).
4. **Không sửa hồ sơ HT65 nâng kit Delivery Loop 3.10.0.** Hai eval của nó (E2, E4) hứa đúng số 3.10.0 và sẽ đỏ. Sửa nó trong PR
   này là buộc ghim lại nó; để tới khi có PR chạm nó thì khai được thay bằng AC-2, AC-5 ở đây.
5. **Không bật khoá mới.** Khoá thứ năm bật mặc định của 3.11.0 (`cung_luot_khi_vat_khong_doi`) để theo mặc định của kit.
