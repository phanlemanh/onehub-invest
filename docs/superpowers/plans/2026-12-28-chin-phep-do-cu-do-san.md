# HT99 chín phép đo cũ đỏ sẵn — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Làm trong phiên này, tuần tự.

**Goal:** chín phép đo đã ký và hai phép kèm chạy lại được trên main, vẫn đỏ đúng lỗi chúng canh.

**Architecture:** phép phạm vi so đúng commit gộp của hàng; phép cần dữ liệu mẫu tự dựng bằng hàm ghi thật của bộ thu; đối chứng mã cũ đứng ở commit cũ. Không sửa mã sản phẩm.

**Spec:** `docs/superpowers/specs/2026-12-28-chin-phep-do-cu-do-san-design.md`, hợp đồng `_acceptance/chin-phep-do-cu-do-san/contract.md`.

## Global Constraints

- Chỉ đổi: `probes/`, `evals.yaml`, `soat-tien-trinh.md`, mục Notes của `contract.md` trong sáu hồ sơ; vật của hồ sơ này; tài liệu; hai trang máy sinh. Không sửa tiêu chí, chữ ký, `config.yaml`, mã ngoài `_acceptance/`.
- Không lượt nào chạm DB trước khi giám sát xếp chỗ. Phép 2, 7 trên từ điển thật chỉ chạy khi giữ khoá; lúc viết mã dùng lưới giả và `docker` giả.
- Tên nguồn thật không viết trong tệp nào; ca gài dùng tên giả.
- Mỗi phép một commit; chạy thấy đỏ trước khi sửa, gài lỗi thấy đỏ sau khi sửa.

## Giao diện chung

- Biến `PHAM_VI_KHOANG=<gốc>..<đầu>` đổi khoảng so của mọi phép phạm vi, chỉ dành cho ca gài lỗi. Mặc định `<commit gộp>^1..<commit gộp>`. Khoảng rỗng hay commit không có trong kho: thoát khác 0 và in `KHOANG RONG` hay `KHONG CO COMMIT`.
- Mỗi phép in `đã soát <n> tệp trong khoảng <gốc>..<đầu>`.
- `_acceptance/chin-phep-do-cu-do-san/probes/lib/`: `du-lieu-mau.mjs` (`dungPhepDo(thuMuc, soBan) → {kho, ten[]}`), `transform-gia.mjs` (`vietTransformGia(pipelineDir) → vet`, `kiemTransformGia(vet, out, coNap) → null | lý do`), `kho-tam.mjs` (`khoTam() → {dir, git, commit, xoa}`).

## Review Focus

- Bản chép thiếu lịch sử (clone nông): phép báo `KHONG CO COMMIT`, không xanh.
- `launchctl` lỗi hay vắng: phép 3 đỏ, không coi là chưa cài.
- Hai bản thu mẫu ghi trong cùng một giây: tên vẫn khác nhau và đúng thứ tự.
- Mã cũ không biên dịch được ở phép 11: báo riêng, không đếm là ca đỏ.
- Tệp trong bảng soát có hai dòng: E8 bắt.

## Các việc

- [x] **1. Phép 1, 5, 10 (`pham-vi.mjs`).** Thay `merge-base` bằng khoảng cố định `ef37bcc6a`, `aaab1819e`, `6da78b9f6`. Phép 1 đọc hàng lộ trình và hợp đồng ở đầu khoảng; script tuần và tệp test vẫn đọc cây. Phép 5 bỏ câu lịch. Phép 10 đọc `test-nua.json` và script thu trong khoảng. Chạy: cả ba thoát 0; `PHAM_VI_KHOANG=HEAD..HEAD` thoát 1.
- [x] **2. Phép 2.** `soat-ten.sh` nhận khoảng `be9fc94cd`, truyền đầu khoảng cho `soat-manh.mjs`; `soat-ten-chieu-do.mjs` truyền `origin/main..HEAD`. Chạy `soat-ten-chieu-do.mjs` với từ điển giả: `CHIEU DO OK`.
- [x] **3. Phép 3.** Khoảng `c644f2a50`; hàm `chup_lich` in trạng thái và băm plist, gọi trước và sau bước 3 và 4; khác thì `LICH DOI`; không đọc được thì `KHONG DOC DUOC LICH`.
- [x] **4. Phép 7.** Tạo `_acceptance/sao-luu-ma-hoa-b2/probes/ranh-gioi-luc-gop.mjs`: `git clone --shared` ở `8b4405212`, chạy công cụ của commit ấy với `--base <gốc>`. `evals.yaml` E11 trỏ sang. Với `docker` giả: thoát 0; DB không đọc được thoát 2.
- [x] **5. Phép 8.** Thêm 14 dòng của thiết kế §4 vào `soat-tien-trinh.md`. `SOAT OK`.
- [x] **6. Phép 11.** Phần mã cũ dựng ở `ef37bcc6a` (`banChep` nhận gốc cây), hai tệp lấy ở `^1`. Lỗi biên dịch in `MA CU KHONG BIEN DICH`.
- [x] **7. Chạy nguyên trạng phép 4, 6, 9** trên DB dùng một lần khi giám sát cho chỗ. Nguyên nhân khác thiết kế §2 thì dừng và báo.
- [x] **8. Phép 9.** `git archive 2beb7d6ba scripts pipeline` vào thư mục tạm, nối `pipeline/node_modules`, chạy test cũ ở đó.
- [x] **9. Phép 4, 6.** Dùng `dungPhepDo` khi không có `S06_DUOI_DO`; bỏ `transform-chotot.mjs` khỏi danh sách nối, đặt bản giả; thêm dòng kiểm lời gọi; cuối lượt so tập dòng kiểm với `lib/dong-kiem.json`.
- [x] **10. Phép đo của HT99 (E1, E2, E3, E6, E8, E10, E11, E12, E13)** theo `expected` trong `evals.yaml`.
- [x] **11. Ghi chú sáu hồ sơ.** Mục Notes: phép nào đổi, mã quyết định `d-…` của sổ này, tiêu chí nào đo theo nghĩa mới; `expected` của phép đổi nói đúng việc nó đo.
- [x] **13. Phép 12 (thêm 29/12, `d-20261229T072953Z-15`).** `do-lai-2012.mjs` dựng thư mục liên kết tạm chỉ gồm các bản danh sách có tới bản thử 20/12; phép chứng hai chiều `do-lai-hai-chieu.mjs` (E14).
- [x] **12. Chấm lại sáu hồ sơ.** Hai làn xanh ngày 29/12: `repin-20261229T073812Z-18990` (M5, bốn hồ sơ), `repin-20261229T080828Z-78700` (Mac mini, hai hồ sơ). Chấm HT99 là bước S4 của vòng.
