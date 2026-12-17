# Review findings: chi-so-muc-gan (round 4)

## Trong hợp đồng

- **Hình dạng 4 (chỉ có kiểm âm, không có đối chứng dương): huy hiệu «ô tụt» chỉ được kiểm là không mang số khác**
  AC: AC-6
  file: `app/tests/muc-gan.test.tsx:241`
  severity: medium
  source: measurement
  detail: Tên ca hứa: một ô tụt ở nhiều mức vẫn đếm là một ô, trên Alert lẫn huy hiệu. Phía Alert có kiểm dương (dòng 238 tìm chữ "1 ô tụt So với trung bình 7 ngày."). Phía huy hiệu chỉ có dòng 241: `(t.match(/(\d+) ô tụt(?! so)/g) ?? []).filter((x) => x !== "1 ô tụt").length, 0`. Phép kiểm này chỉ nói «không có số nào khác 1». Không có dòng nào kiểm rằng huy hiệu (`data-muc-gan-badge`, muc-gan-bang.tsx:23) có mặt trong HTML của ca này và ghi «1 ô tụt». Thêm nữa, `(?! so)` viết thường còn chữ trên màn là «So» viết hoa, nên regex còn khớp cả chữ của Alert. Nếu huy hiệu biến mất hoặc không dựng ở ca nhiều mức, ca vẫn xanh.
  rationale: AC-6 đòi dòng vùng có cảnh báo mang huy hiệu; ca kiểm chỉ chứng phủ định nên không chứng được huy hiệu có mặt.

- **Hình dạng 1 (đo chỉ dẫn thay vì đầu ra): trạng thái «lỗi có Thử lại» của trang được kiểm bằng cách dò mã nguồn page.tsx**
  AC: AC-6
  file: `app/tests/muc-gan.test.tsx:206`
  severity: medium
  source: measurement
  detail: Trong ca «bảy trạng thái», trạng thái lỗi được kiểm bằng `assert.match(readFileSync(join(GOC, "app/src/app/ops/quality/page.tsx")), /<RegionError what="số mức gắn">\s*<Suspense fallback=\{<MucGanSkeleton \/>\}>\s*<MucGanKhoi /)`. Phép kiểm này đọc chữ trong tệp nguồn, không dựng trang. Ca ở dòng 256 có dựng thật, nhưng chỉ bọc `RegionError` quanh một component giả `Khoi` viết trong test, không dựng `MucGanKhoi` thật của trang. Nên việc trang thật nối bộ đọc lỗi vào ranh giới lỗi chỉ được chứng bằng regex trên mã nguồn. Đổi cách viết JSX mà hành vi giữ nguyên thì ca đỏ; hành vi sai mà chữ vẫn khớp thì ca vẫn xanh.
  rationale: AC-6 đòi đủ bảy trạng thái khi dựng khung, trong đó có «lỗi có Thử lại»; trạng thái này chỉ được chứng bằng dò chữ mã nguồn, không dựng thật.

- **Hình dạng 5 (tuyên quét cả lớp nhưng chỉ có điểm-case): E8 hứa «mọi cột khác của data_flow_snapshot» bằng bản main, nhưng chỉ so mục S03 trong facts.sources**
  AC: AC-7
  file: `pipeline/tests/muc-gan.itest.mjs:451`
  severity: medium
  source: measurement
  detail: E8 hứa: «mọi cột khác của data_flow_snapshot bằng bản 600 lấy từ merge-base chạy trên cùng fixture». Nhưng `kiem600` chỉ lấy `nguonFacts(..., "S03")` rồi lặp `for (const k of Object.keys(cu)) ... assert.deepEqual(moi[k], cu[k])`. Như vậy chỉ so các khoá trong mục S03 của `facts.sources`. Các nguồn khác, các phần khác của `facts` và các dòng `time_window` khác đều không được so. Phép lặp đi theo khoá của bản cũ, nên khoá mới thêm ở bản nhánh cũng không bị bắt.
  rationale: AC-7 đòi các ô khác của số liệu theo ngày không đổi so với bản main; phép so chỉ chạm phần S03 nên không chứng đủ.

## Ngoài hợp đồng — người quyết ở Gate 2

Các lỗi dưới đây nằm ngoài phạm vi đã duyệt ở Cổng Phạm vi và CHƯA qua bác bỏ đối kháng — người quyết, máy không sửa và không chấm thứ máy không được sửa.

- **After a backfill run, the «Mức gắn» frame shows the old day's numbers instead of the newest day**
  Người dùng thấy gì: Sau khi chạy bù một ngày cũ, khung «Mức gắn» trên trang chất lượng có thể hiện số của ngày cũ đó thay vì ngày mới nhất, cho tới lần chạy hằng ngày kế tiếp. Không có báo lỗi, chỉ có dòng «Ngày đo» để nhận ra.
  Căn cứ: Chỉ xảy ra khi người vận hành chạy bù tay, số đúng lại ở lần chạy hằng ngày kế tiếp, và không mất hay lộ dữ liệu.
  file: `app/src/lib/do-hang-ngay.ts`
  severity: medium
  Đề xuất: known-limits

- **Hình dạng 2 (fixture viết tay đúng khuôn bên đọc): ma trận DF-AC-3 tự viết lại luật «chỉ nhận khu cấp phường» thay vì đọc qua recordsSql thật**
  Người dùng thấy gì: Một ca kiểm phụ tự viết lại luật chỉ nhận khu cấp phường nên có thể không đỏ nếu luật thật bị đổi lại. Người dùng không thấy gì khác vì ca kiểm chính vẫn bắt được lỗi này.
  Căn cứ: Lỗi này vẫn bị ca kiểm khác bắt, nên rủi ro cho người dùng rất thấp và sửa thêm không đáng công.
  file: `app/tests/ops-dong-chay.test.tsx`
  severity: low
  Đề xuất: wont-fix

Cụm ngoài vùng phủ: cluster: n-a (không đo được — không eval nào khai paths, hoặc dưới ngưỡng cụm).
