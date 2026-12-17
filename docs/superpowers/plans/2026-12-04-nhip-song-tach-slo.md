# Kế hoạch VH2 — nhip-song-tach-slo (nháp, chờ Cổng Phạm vi rồi Cổng 1.5)

> Soạn trước theo hai khuyến nghị (Hỏi-1 giữ đỏ, Hỏi-2 thoát 1). Mạnh chọn khác thì sửa: Hỏi-1 bỏ → bước 1 bỏ nhánh giữ đỏ và `held`,
> rút AC-2/E2; Hỏi-2 bỏ → bước 3 in dòng `dut` ra stderr, không đổi mã thoát và WEBHOOK, sửa AC-4/E4.

| Người vận hành thấy gì khác | Đụng đâu | Phục vụ |
|---|---|---|
| Máy biết kênh S03 còn chạy hay đã ngừng | `scripts/lib/nhip-song.mjs` (mới) | AC-1, AC-2, AC-5 |
| Kết luận khớp bộ canh đang chạy | `scripts/nhip-song.test.mjs` (mới) | AC-3, AC-8 |
| Lệnh kiểm độ tươi có thêm một dòng | `scripts/check-freshness.mjs` | AC-4, AC-5 |
| Bản tin lên phần mềm có thêm khối | `pipeline/push-ops-facts.mjs` | AC-5, AC-6, AC-7 |
| Phần mềm đọc được khối | `app/src/lib/ops-facts.ts` (một tên) | AC-6 |

## Bước

1. **Hàm xét và hàm đọc thư mục.** `xetNhip({ now, moiNhat })` → `{ status, ageSeconds, thresholdSeconds, held, frame, last }`; giờ VN bằng +07 cố
   định (không dùng giờ máy). `docBanThuMoiNhat(thuMuc)` → Date, ném lỗi có mã `KHONG_CO` · `KHONG_DOC` · `TRONG`, thông điệp không mang đường
   dẫn. `thuMucBanThu()` đọc `NHIP_SONG_THU_MUC`, vắng thì `<gốc>/collector/snapshots`. Viết test trước: E1, E2 (ma trận rồi mã, rồi đột biến).
   Kiểm: `node --test scripts/nhip-song.test.mjs`. independent: false. Phục vụ E1, E2.
2. **Khớp với bộ canh L6(a) và phát lại 30 ngày.** Test rút dòng `SONG_MTIME=` từ scripts/zalo-watchdog.sh; 153 ô; `probes/xuat-moc.mjs` xuất
   `fixtures/moc-30-ngay.json` (độ lệch giây giữa các mốc, chỉ số) kèm số đếm khoá. Xuất một lần trên máy thu, chỉ đọc, không cần s4.
   Kiểm: cùng lệnh bước 1. independent: true (sau 1). Phục vụ E3, E8.
3. **check-freshness.** `runCheck(client, { nhip = null })`: không truyền thì đầu ra y như cũ (các bài gọi `runCheck` không đổi); chỉ `main()`
   truyền. Luồng in theo bảng AC-4. Test CLI cũ đặt `NHIP_SONG_THU_MUC` như đã đặt thư mục sao lưu: rà từng ca đếm dòng stdout, stderr; không
   nới assert. Kiểm ở M5: `probes/db.sh VH2-AC-4`, `VH2-AC-5`, và trọn scripts/check-freshness.test.mjs. Phục vụ E4, E5.
4. **push-ops-facts.** Khối `liveness` qua `measure()`, thư mục `path.join(ROOT, "collector/snapshots")`; `now` là `OPS_FACTS_NOW`. `captureOpsFacts`
   dựng thư mục bản thu tạm trong gốc tạm; cập nhật danh sách chín khối của pipeline/scripts/ops-facts-so-tong-hop.test.mjs thành mười (thêm ô
   «không đo được» của khối mới). Kiểm ở M5: `probes/db.sh VH2-AC-7`, trọn tệp test đó. Phục vụ E5, E6, E7.
5. **Bên đọc.** Thêm `"liveness"` vào `OPS_FACT_BLOCKS`; test round-trip `app/tests/nhip-song-facts.test.ts`. Gộp sau khi CG22 có kết luận (GS).
   Kiểm: tsc, eslint tại chỗ; `probes/app.sh VH2-AC-6` ở M5. Phục vụ E6.
6. **Lỗi cấy + hồ sơ.** Đột biến từng ô ở `expected` phải đỏ đúng ca; probes/may-thu.sh (E9, thoát 2 ngoài máy thu). ROADMAP §2.3 thuộc ZCode —
   chỉ ghi §4; thêm một dòng trong docs/ops/runtime-map.md. CONTEXT.md thêm thuật ngữ «Nhịp sống» nếu chữ lên đầu ra lệnh. Phục vụ E9.

## Chỗ chạy
Mac mini: bài không DB, tsc, eslint. M5: mọi bài DB, đường nền (GS báo lượt, sau CG22). Mac mini có s4: chỉ E9 (xếp sau P4).

## Rủi ro
- Test CLI cũ đếm dòng: thêm dòng nhịp có thể làm đỏ; xử lý ở bước 3 bằng thư mục tạm, không nới phép kiểm.
- Không chạy song song VH8 (cùng push-ops-facts). Không sửa scripts/lib/freshness.mjs (P4 đang làm).
- Quay lui: gỡ commit; không migration, không lịch, không dữ liệu phải dọn. Khối thừa trong facts tự mất ở lượt đẩy kế.
