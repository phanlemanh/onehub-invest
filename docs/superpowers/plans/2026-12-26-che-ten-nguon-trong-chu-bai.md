# HT95 che tên nguồn trong chữ bài: kế hoạch thi công

Hợp đồng: `_acceptance/che-ten-nguon-trong-chu-bai/contract.md` (Mạnh duyệt 26/12). Thiết kế: `docs/superpowers/specs/2026-12-25-che-ten-nguon-trong-chu-bai-design.md`.
Các bước làm tuần tự ở phiên chính, không tách worktree: mọi bước dùng chung một hàm che.

1. **Hàm che chung** `app/src/lib/che-chu-bai.ts`: `cheChu`, `docSoTenBatBuoc` (sổ rỗng, vắng, lỗi thì ném), `cheRoiCat`, `boONhapCoTen`.
2. **Dòng chảy dữ liệu**: câu đọc trả nguyên bài; `data-flow-content.tsx` che rồi cắt 600 ký tự; khoá dòng bảng nhóm là số thứ tự (AC-1, AC-2, AC-7, AC-8).
3. **Gắn nhãn**: `tinKe`, `nhomCuaLat`, `doiChieu`, `bangTruongHop` che; `baiDeGhi` giữ chữ gốc; ô nháp có tên thì bỏ (AC-3, AC-4, AC-7).
4. **Căn giá tốt**: `hoanTat` thêm toà, tầng, đường, khu vực; số nhà và mã căn giữ nguyên (AC-5, AC-7).
5. **Thu thập**: `getZaloGroups` che tên ở cuối, sau khi ghép nhật ký cổng và tài khoản (AC-6). Chờ HT102 (`pheu-s03-bo-dong-nhip-do`) vào main.
6. **Test** `app/tests/che-ten-trong-chu-bai.test.tsx` theo từng AC, mỗi phép có chiều đỏ. Test cũ dựng lược đồ riêng thiếu sổ tên thì thêm sổ tên giả.
7. **Bộ đo** `_acceptance/che-ten-nguon-trong-chu-bai/rang/`: hai cây trên cùng dữ liệu, bản sản xuất (E1, E2, E3, E12), theo khuôn của hồ sơ HT94.
8. Kiểm kiểu, lint, chạy thử trên M5, rồi chấm.

## Khác bản thiết kế

- Câu đọc của Dòng chảy dữ liệu trả nguyên bài thay vì 800 ký tự. Bài có nhiều tên dài thì 800 ký tự sau khi che còn dưới 600, và đoạn hiện ra sẽ hụt so với AC-2.
  Bộ che vẫn chỉ đọc 800 ký tự đầu; thiếu mới đọc cả bài.
- AC-7 đổi một điều hồ sơ `the-gan-nhan-nguoi-dang` (đã ký) đang hứa ở AC-3 của nó: sổ tên rỗng hay vắng thì route nhãn vẫn trả 200, chỉ giấu tên người đăng.
  Từ vòng này route trả lỗi. Phải nêu ở thẻ Cổng Bằng chứng.
