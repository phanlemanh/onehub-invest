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
- [ ] Đo lại thời lượng 100 lượt đồng bộ gần nhất, gồm các lượt sau DO2 và HT69 (mục «Rủi ro thời gian»). Phần tính vào trần, lượt dài nhất
      nhân 1,252 mà trên 1.350 giây thì báo giám sát trước khi trình.
- [ ] Lượt đẩy đầu có giờ ban ngày, có người theo dõi, không trùng lượt chấm trên Mac mini.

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

## Rủi ro thời gian của lời 3 (giám sát chọn 21/12: đẩy như hiện nay, có ngưỡng dừng)

**Trần nào bọc bước nào** (đọc `pipeline/sync-cloud.mjs` hàm `syncOnce` và `scripts/cloud-sync.sh`):

| Trần | Bọc | Không bọc |
|---|---|---|
| 1.500 giây, lượt trọn (`CLOUD_SYNC_TRAN_TRON_GIAY`) | Riêng `sync-cloud`, từ đầu lượt tới lúc tráo xong: catalog, gate-pre, read, so, che, scan, stage, swap | `so-ghi`, `gate` sau tráo; mọi bước khác của tác vụ |
| 300 giây | Riêng pha tráo (swap), và không quá phần còn lại của trần 1.500 | |
| 45 giây | Riêng bước soát sau tráo (gate). Quá trần này thì lượt báo đỏ nhưng dữ liệu ĐÃ lên cloud | |
| Không có trần | Cả tác vụ `cloud-sync.sh`: `refresh-data-flow`, `push-ops-facts`, các bước đo, gồm `do-hang-ngay` của DO2 | |

`do-hang-ngay` chậm thêm vì DO2 (106 và 79 giây ở hai lượt cuối, trước đó giữa 40) không ăn vào trần 1.500; nó chỉ làm cả tác vụ dài hơn.

**Dư địa** (100 lượt trọn, 19/12 10:35Z tới 21/12 16:46Z; đo được, trừ hai cột «với NG5» là ước theo số dòng, nhân 1,252):

| Giây | Giữa | p90 | Dài nhất | Với NG5: giữa | Với NG5: dài nhất |
|---|---:|---:|---:|---:|---:|
| Phần tính vào trần 1.500 | 772 | 868 | 1.075 | 962 | 1.343 |
| Pha tráo (trần 300) | 174 | 179 | 183 | 218 | 229 |
| `tổng` in trong nhật ký | 820 | 918 | 1.129 | 1.012 | 1.397 |
| Cả tác vụ `cloud-sync.sh` | 979 | 1.097 | 1.459 | chưa ước | chưa ước |

- Còn dư địa: lượt giữa còn khoảng 540 giây, lượt chậm nhất còn khoảng 157 giây. Trong 100 lượt, nhân 1,252 thì 0 lượt vượt trần.
- Năm lượt chậm nhất đều trên 1.000 giây và đều rơi vào 21/12. Nguyên nhân chưa tìm; không có số đo tải máy đi kèm.
- Ước này coi mọi dòng nặng như nhau, chưa có số đo thật. Nó chưa tính bước soát sau tráo: bước ấy có trần 45 giây riêng, nay dài nhất 37 giây;
  NG5 gộp câu hỏi (đo một lần 8,3 giây khi cloud chưa có sáu bảng), chưa đo khi sáu bảng có dữ liệu.
- Nhịp hai lượt hiện nay giữa 31 phút, dài nhất 48. Tác vụ dài thêm thì nhịp có thể giãn thêm; chưa ước được bao nhiêu.
- Quá trần thì giao dịch tráo lùi trọn: cloud giữ dữ liệu cũ, mọi bảng trên cloud chậm một nhịp.

**Ngưỡng dừng:** sau lượt đẩy đầu và hai lượt kế, đọc dòng `sync xong` trong `cloud-sync.log`. Cộng catalog, gate-pre, read, so, che, scan,
stage, swap (đúng phần trần 1.500 bọc). Tổng ấy trên **1.350 giây**, hoặc swap trên **270 giây**, hoặc gate trên **40 giây** thì tắt công tắc và
báo giám sát. Không nâng trần. Đồng bộ tăng dần chỉ xét khi chạm ngưỡng. Tắt công tắc chỉ dừng gửi; dòng đã lên vẫn ở cloud.

**Giờ đẩy:** ban ngày, có người theo dõi, không trùng lượt chấm trên Mac mini.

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
