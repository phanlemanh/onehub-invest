# Tờ xin lời riêng: NG5 danh bạ Người lên cloud, phần chạm cloud

**Trạng thái: soạn sẵn 21/12, CHƯA trình, CHƯA chạy lệnh nào.** Chữ ký Cổng Bằng chứng không phủ ba việc dưới đây. Lệnh đầy đủ nằm ở
`ap.md`, bước 2, 3, 4; tờ này không chép lại để hai chỗ không lệch nhau.

## Chỉ trình khi đủ các điều này

- [ ] NG5 đã vào `main` và checkout chính trên máy thu đã kéo về.
- [ ] Bước 1 của `ap.md` (migration 177 trên DB máy thu) đã áp và kiểm khớp.
- [ ] HT69 chặn tin ảnh lên cloud (PR https://github.com/phanlemanh/onehub-invest/pull/821) đã vào `main` và một lượt đồng bộ sau đó đã xong. HT69 cùng
      sửa `pipeline/sync-cloud.mjs`, nên lượt đẩy đầu xếp sau nó (giám sát, 21/12).
- [ ] Chạy khô lại trên `main` lúc đó, bản chép DB máy thu mới (lệnh `--kho` ở `ap.md` bước 4). Điền số mới vào bảng dưới.
- [ ] Đọc chỗ trống gói Supabase. Cỡ dự kiến lớn hơn nửa chỗ trống thì dừng.
- [ ] Đọc thời lượng 100 lượt đồng bộ gần nhất (mục «Rủi ro cần quyết»).

## Ba việc xin

| Lời | Việc | Tác động |
|---|---|---|
| 1 | Tạo sáu bảng Người trên cloud, thêm một cột vào `sale_offers`, thêm nhãn tra cứu | Bảng rỗng, khách và người dùng đăng nhập không đọc được |
| 2 | Cấp quyền đọc, chèn, xoá trên sáu bảng cho role đồng bộ `sync_swap` | Không có quyền sửa; không role nào khác đổi |
| 3 | Bật công tắc `cloud-sync:danh-ba-nguoi` | Lượt đồng bộ kế tự đẩy dữ liệu: đây chính là lượt đẩy đầu |

Lời 1 và 2 có thể cho cùng lúc. Lời 3 nên cho riêng, sau khi đã kiểm xong lời 1 và 2.

## Năm thứ của từng việc

| | Lời 1: tạo bảng | Lời 2: cấp quyền | Lời 3: bật công tắc, đẩy lượt đầu |
|---|---|---|---|
| Lệnh áp | `ap.md` bước 2, tệp `docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql` | `ap.md` bước 3, tệp `docs/ops/cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql` | `ap.md` bước 4, `--cong-tac-nguoi bat` kèm lời nguyên văn |
| Số chạy thử (21/12, M5) | 6 bảng, 1 cột, 24 nhãn; áp hai lần không lỗi | 18 quyền | 564.517 dòng, bảng dưới |
| Sao lưu trước | Ghi lại: sáu bảng và cột mới chưa có; số nhãn hiện có | Ghi lại: `sync_swap` chưa có quyền nào trên sáu bảng | Sáu bảng đang rỗng; ghi số dòng `sale_offers` trên cloud |
| Cách lùi | Xoá sáu bảng, chỉ mục và cột mới (đã chạy thử trên DB thử) | Thu hồi quyền (đã chạy thử trên DB thử) | Tắt công tắc, rồi xoá dòng trên cloud. **Xoá dòng cần thêm lời riêng** |
| Lệnh kiểm sau | `--kiem-anon`; đếm bảng, cột, 24 nhãn | Đúng 18 dòng quyền | `--kiem-anon` và `--hai-phia` (E9, AC-8) |

`--kiem-anon` và `--hai-phia` chưa chạy thử được vì cần cloud thật.

## Số chạy khô (vòng 5, bản chép DB máy thu ngày 21/12)

| Bảng | Dòng gửi | Ở lại máy thu | Cỡ trên khuôn cloud |
|---|---:|---:|---:|
| `parties` | 69.014 | 88 | 11,16 MB |
| `party_aliases` | 118.236 | 327 | 27,17 MB |
| `party_roles` | 235.411 | 1.051 | 58,16 MB |
| `party_contacts` | 952 | 48 | 0,48 MB |
| `party_activity_stats` | 50.804 | 88 | 26,82 MB |
| `party_activity_weeks` | 90.100 | 54 | 15,95 MB |
| **Cộng** | **564.517** | | **139,74 MB** |

Tên nguồn thật 0, cột cấm 0, dòng còn mã tin ảnh 0. Cỡ này đo trên bảng mới nạp; mỗi lượt đồng bộ trọn xoá rồi chèn lại, nên cỡ thật giữa
hai lần dọn có thể lớn hơn. Đo lại sau hai lượt đầu.

## Rủi ro cần quyết trước lời 3: lượt đồng bộ dài hơn

- **Đo được** (nhật ký `cloud-sync.log`, 100 lượt gần nhất tới 21/12 16:46Z, đều là lượt trọn): giữa 820 giây, p90 918, dài nhất 1.129.
  Trần một lượt trọn là 1.500 giây; đã có hai lượt đỏ vì quá trần (16/12). Pha tráo 163 tới 183 giây, trần 300.
- **Ước, chưa đo:** sáu bảng thêm 564.517 dòng vào 2.239.669 dòng, tức 25%. Nếu thời gian tăng theo số dòng thì lượt giữa khoảng 1.000 giây,
  lượt dài nhất khoảng 1.400 giây, sát trần. Số đo thật chỉ có ở lượt đẩy đầu.
- **Hậu quả nếu quá trần:** lượt ấy dừng, cloud giữ dữ liệu cũ, không mất gì; mọi bảng trên cloud chậm một nhịp.
- **Ngưỡng dừng đề xuất:** sau lượt đầu, tổng trên 1.350 giây hoặc pha tráo trên 270 giây thì tắt công tắc và báo giám sát, không nâng trần.
- Trước khi trình, giám sát chọn: chấp nhận theo ngưỡng trên, hay bật đồng bộ tăng dần trước. Đồng bộ tăng dần có sẵn trong mã nhưng đang
  tắt; bật nó là một quyết định riêng.

## Nhắc cho người áp (giới hạn đã biết của vòng 5)

- **Ngoài-1:** bằng chứng không tự cũ khi ai đó sửa `pipeline/lib/danh-ba-nguoi.mjs`, `pipeline/lib/lien-lac-nguoi.mjs` hoặc
  `app/src/lib/ops/people-nguon.ts`. Trước lời 3, chạy `git log 89e4353c8..origin/main` trên ba tệp này; có đổi thì chạy lại E6, E7, E12.
- **Ngoài-4:** luật giữ hay gửi số điện thoại đọc từ chữ bài chưa có ca thử riêng. Trước lời 3, lượt chạy khô phải cho `party_contacts`
  khớp đếm thẳng; lệch một dòng cũng dừng.
- **Ngoài-2:** nếu lùi bằng cách xoá dòng trên cloud rồi bật lại, chạy một lượt trọn (`--tron`). Lượt tăng dần sẽ chỉ gửi dòng đổi và báo xong
  dù cloud thiếu gần hết.

## Câu trình (điền số mới rồi mới gửi)

> NG5 danh bạ Người lên cloud: xin anh lời riêng để (1) tạo sáu bảng trên cloud, (2) cấp quyền cho role đồng bộ. Hai việc này chưa đưa
> dữ liệu nào lên. Kiểm xong em xin tiếp lời (3) bật công tắc, tức lượt đẩy đầu: `___` dòng, `___` MB, gồm tên và số điện thoại người bán,
> chỉ hiện trong Cổng Ops.
