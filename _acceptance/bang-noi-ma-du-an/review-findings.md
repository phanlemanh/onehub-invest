# Review findings: bang-noi-ma-du-an (round 2)

## Trong hợp đồng

Không có.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **daoLuat của DA3 đảo được luật của mọi nguồn (S08 DA55, S09 DA42, S06 DA32), trái rào NGUON_KHONG_AP và khác khuôn daoTheLuat có sẵn**
  Người dùng thấy gì: Người vận hành gõ nhầm mã luật của nguồn khác thì có thể vô tình gỡ các liên kết dự án mà việc khác đã nối. Các liên kết đó chỉ chuyển về trạng thái chưa nối, không bị xoá, nhưng phải nối lại.
  Căn cứ: Chỉ xảy ra khi người vận hành chủ động gõ lệnh đảo với mã sai, dòng dữ liệu không bị xoá nên khôi phục được, và sửa sau không tốn nhiều.
  file: `pipeline/noi-du-an-nguon.mjs`
  severity: high
  Đề xuất: known-limits

- **Bốn executor noi_da_* mới trong config.yaml trỏ tới tệp test không tồn tại**
  Người dùng thấy gì: Trong cấu hình nghiệm thu có bốn mục kiểm không chạy được vì thiếu tệp. Người dùng cuối không bị ảnh hưởng, chỉ khiến mô tả kiểm tra sai lệch.
  Căn cứ: Không đụng tới dữ liệu hay màn hình của người dùng, và không mục nào đang được hồ sơ này gọi tới nên không gây lỗi thật.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **daoLuat đảo được luật của bất kỳ hàng nào (S06 DA32, S08 DA55, S16 phân khu): không kiểm luật có phải của DA3 không**
  Người dùng thấy gì: Một lệnh đảo gõ nhầm mã có thể gỡ liên kết dự án của nguồn khác về trạng thái chưa nối, làm số dự án chưa nối trên màn Ops tăng lên bất ngờ.
  Căn cứ: Cần thao tác tay sai mã mới xảy ra, dữ liệu không bị xoá và nối lại được, nên hậu quả nhẹ và chi phí sửa thấp.
  file: `pipeline/noi-du-an-nguon.mjs`
  severity: medium
  Đề xuất: known-limits

- **Bốn executor noi_da_* mới trong config.yaml trỏ tới tệp test không có**
  Người dùng thấy gì: Có bốn mục kiểm trong cấu hình chỉ tới tệp không tồn tại. Người dùng không thấy gì khác đi, chỉ mô tả kiểm tra trong cấu hình bị sai.
  Căn cứ: Không ảnh hưởng dữ liệu hay màn hình người dùng, và dọn đi sau này rất rẻ.
  file: `_acceptance/config.yaml`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 3: «mỗi dòng nối đúng một bí danh» chỉ được kiểm bằng phép so tổng, không kiểm quan hệ giữa từng dòng và bí danh của nó**
  Người dùng thấy gì: Bài kiểm có thể vẫn xanh nếu một liên kết dự án gắn nhầm sang bí danh của dự án khác miễn tổng số khớp. Hiện chưa có dấu hiệu dữ liệu thật bị nối sai.
  Căn cứ: Rủi ro chỉ là bỏ sót lỗi trong tương lai chứ chưa gây mất hay lộ dữ liệu, và bổ sung phép kiểm sau này khá rẻ.
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: đếm luật lấy từ giá trị apThe trả về, không đếm dòng project_link_rules trong DB**
  Người dùng thấy gì: Bài kiểm tin lời khai của chính bước ghi thay vì đọc lại bảng luật, nên dòng luật thừa hoặc trùng có thể lọt qua. Chưa thấy dữ liệu thật bị trùng.
  Căn cứ: Không có hậu quả trực tiếp với người dùng, chỉ làm lưới kiểm lỏng hơn một chút, và sửa sau rất rẻ.
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: đường ghi thứ ba của S09 chỉ ghim «bam-lech» chung, không ghim lời «S09 do DA42 nối» mà E6 hứa**
  Người dùng thấy gì: Khi thử áp cho S09 bằng mã băm của S09, hệ thống vẫn từ chối nhưng bài kiểm không phân biệt được lý do từ chối. Người dùng vẫn không bị ghi nhầm dữ liệu S09.
  Căn cứ: Dữ liệu S09 vẫn được bảo vệ, chỉ là lời báo lý do có thể chưa đúng; hậu quả nhẹ và sửa sau rẻ.
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 1: chiều đỏ phần 1 của E7 cấy dòng vào registry_aliases rồi băm chính registry_aliases bằng SQL của probe, không đo đầu ra bên đọc s09-dung**
  Người dùng thấy gì: Phép thử cho thấy bên đọc báo đỏ khi có dữ liệu lạ lại chỉ đo chính bảng dữ liệu, chưa chắc đo đúng phần đọc của dự án S09. Màn hình người dùng chưa thấy sai.
  Căn cứ: Rủi ro là lưới an toàn yếu hơn tưởng, không phải lỗi đã xảy ra, và phần phép thử thứ hai vẫn gọi bên đọc thật.
  file: `pipeline/scripts/noi-du-an-nguon-that.mjs`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 4: hai phép quét «thẻ không in mã nguồn» chỉ có chiều âm, không có đối chứng dương rằng bộ quét bắt được mã khi thẻ in ra**
  Người dùng thấy gì: Bài kiểm chưa chứng minh được mình sẽ báo động nếu sau này thẻ duyệt lỡ in mã dự án gốc. Hiện thẻ không in mã.
  Căn cứ: Chưa có lộ dữ liệu nào, chỉ là lưới kiểm cho tương lai chưa được thử đỏ, sửa rẻ.
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 4: «có mặt ở danh sách khác nối sẵn» sau khi cấy nút không được so với trạng thái trước khi cấy**
  Người dùng thấy gì: Bài kiểm có thể xanh dù việc cấy nút thử không phải là nguyên nhân khiến dự án xuất hiện ở danh sách nối sẵn khác. Không ảnh hưởng dữ liệu thật.
  Căn cứ: Chỉ làm bài kiểm kém chặt, không gây lỗi cho người dùng, và bổ sung phép so rất rẻ.
  file: `pipeline/tests/noi-du-an-nguon.itest.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5: ma trận biên K2 trong E2 nêu 301 m và 350 m × khác xã/cùng xã nhưng thiếu ô 350 m cùng xã**
  Người dùng thấy gì: Một trường hợp biên (cách 350 m, cùng xã) chưa có bài kiểm riêng, nên nếu sau này sửa luật khớp có thể không ai phát hiện. Hiện chưa thấy dự án nào bị nối sai.
  Căn cứ: Chỉ là thiếu một ô kiểm ở biên, chưa gây hậu quả cho dữ liệu, và thêm ô rất rẻ.
  file: `pipeline/scripts/khop-du-an.test.mjs`
  severity: low
  Đề xuất: known-limits

- **Hình dạng 5: E8 tuyên đúng «chưa nối / đã nạp» cho S07 và S16 nhưng không assert S16.daNap**
  Người dùng thấy gì: Số dự án S16 đã nạp trên màn Ops chưa có bài kiểm đối chiếu riêng, nên nếu số này lệch thì ô chưa nối của S16 có thể sai mà không ai báo. Hiện chưa thấy lệch.
  Căn cứ: Rủi ro là bỏ sót lỗi tương lai ở một con số hiển thị, người dùng nhìn lại số liệu là thấy được, và thêm phép so rẻ.
  file: `app/tests/registry-nguon-chua-noi.test.tsx`
  severity: low
  Đề xuất: known-limits

⚠ Cụm ngoài vùng phủ: 4/12 lỗi rơi vào file không bộ đo nào phủ (_acceptance/config.yaml, pipeline/scripts/noi-du-an-nguon-that.mjs, pipeline/scripts/khop-du-an.test.mjs) — dừng và quyết: mở rộng hợp đồng hay rút phạm vi.
