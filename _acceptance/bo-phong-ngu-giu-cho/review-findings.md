# Review findings — bo-phong-ngu-giu-cho, round 1

## Trong hợp đồng

- **Bảng nghĩa cột và hằng NGHIA_COT vẫn khai S16 có phòng ngủ ở nhà thấp tầng, trái luật mới** — `docs/architecture/quy-uoc-thuoc-tinh-can.md:18` · medium · AC: AC-8
  Dòng 18 của bảng NGHIA-COT vẫn ghi «S16 | bedrooms | bedroom | bedroom», tức cột `bedroom` dùng được ở cả cao tầng lẫn thấp tầng. Hằng tương ứng ở pipeline/lib/thuoc-tinh-can-chuan.mjs dòng 24 cũng vậy: `bedrooms: { cao: "bedroom", thap: "bedroom" }`. Chú thích của hằng ghi `null` nghĩa là nguồn không cho trường đó ở loại nhà ấy.  Luật DA84 trong `phatBieuTuDong` bỏ phòng ngủ S16 ở mọi nhà thấp tầng. Đoạn chữ mới ngay dưới bảng (dòng 43) cũng nói chỉ dùng ở nhà cao tầng. Vậy cùng một tài liệu nói hai điều trái nhau, và hằng khai nghĩa cột lệch với mã.  AC-8 của hợp đồng đòi «bảng nghĩa cột nói rõ khi nào phòng ngủ S16 được dùng, khớp với luật trong mã». Probe quy-uoc của DA84 chỉ kiểm câu chữ và bảng ví dụ PHONG-NGU-S16. Probe của DA77 chỉ so bảng với hằng, mà cả hai cùng sai. Không phép đo nào bắt được chỗ này; tôi đã chạy `tai-lieu.sh quy-uoc` và nó xanh.  Hướng sửa: đổi `thap` thành null ở hằng và «—» ở bảng, cùng một lượt.
- **Mục «Số chạy thử» của tờ áp chứa số đếm bằng SQL, không phải số của lượt chạy thử** — `_acceptance/bo-phong-ngu-giu-cho/ap.md:27` · low · AC: AC-7
  AGENTS.md đòi hồ sơ có đủ năm thứ, trong đó có «số chạy thử», thì chữ ký Cổng Bằng chứng mới phủ lời áp lên DB máy thu. Hợp đồng (Context) và bang-phu-ca.md cũng hứa số chính xác lấy từ lượt chạy thử; hợp đồng ghi rõ số ấy «nằm trong `ap.md`».  Mục 2 của ap.md mang tên «Số chạy thử» nhưng câu mở đầu ghi các số được «Đếm bằng SQL viết riêng (`probes/dem-doc-lap.sql`)» trên DB máy thu ngày 26/12. Tờ áp không có kết quả nào của `thuoc-tinh-can-s16.mjs` chạy không cờ: không có số ô để trống, `dong_moi`, ô mới, ô đổi hay ô mất. Trong khi đó lệnh áp khai sẵn `--du-kien-moi 0 --du-kien-doi 0`.  Probe `tai-lieu.sh ap` vẫn xanh vì chỉ kiểm mục không trống và tổng bảng khớp số khai. Trước khi đưa ký cần thêm kết quả lượt chạy thử thật, đặt cạnh số SQL.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **Nhiều eval thiếu trong `paths` chính tệp chứa luật mà chúng đo, nên sửa luật sau khi ghim không làm bằng chứng cũ đi**
  Người dùng thấy gì: Nếu sau này luật bỏ số phòng ngủ giữ chỗ bị đổi, một số phép kiểm (API, trang Danh bạ, đồng bộ cloud) có thể không được chạy lại, nên lỗi ở đó có thể lọt tới người dùng.
  Căn cứ: Hiện chưa gây sai dữ liệu nào cho người dùng, chỉ làm lưới kiểm sau này thưa hơn, nên ghi nhận là hạn chế đã biết.
  file: `_acceptance/bo-phong-ngu-giu-cho/evals.yaml`
  severity: medium
  Đề xuất: known-limits

- **Đảo kỳ vọng của ca test thuộc hồ sơ DA81 đã ký mà không sửa hồ sơ ấy hay ghi quyết định**
  Người dùng thấy gì: Người dùng không thấy gì khác, nhưng hồ sơ đã ký trước đó vẫn mô tả rằng phòng ngủ của các căn bị giữ còn được lưu, trái với cách chạy mới.
  Căn cứ: Không mất hay lộ dữ liệu, chỉ là hồ sơ cũ ghi lệch; người ký cần biết vì phép đo đã ký bị đổi kỳ vọng.
  file: `pipeline/tests/thuoc-tinh-can-s16-giu.itest.mjs`
  severity: medium
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 2/4 lỗi rơi vào file không bộ đo nào phủ (_acceptance/bo-phong-ngu-giu-cho/evals.yaml, pipeline/tests/thuoc-tinh-can-s16-giu.itest.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
