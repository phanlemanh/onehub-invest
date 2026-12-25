# Lượt chấm 3 — chạy tới phán quyết, vòng cuối

Khởi 03:20, xong 05:09 ngày 24/12 (giờ VN), trên commit `14c9ddc800981b02629fa0dd4720a133b9a3f355`. Phán quyết: `PENDING-JUDGMENT`.

**Mọi phép chấm máy đạt:** E1–E11 và chín bộ test, không ca nào đỏ. E4, E5, E7, E10 và bộ test chạy trên M5; phần còn lại và đối chứng ở Mac mini.
Đối chứng của E10 vượt trần 180 giây, tám lệnh kia chưa có ở mã cũ, nên lượt này không có đối chứng cũ, mới cho eval nào.

**Lượt soát nêu ba mục trong hợp đồng, mức vừa, chưa sửa.** Giám sát phán không tự sửa sau vòng cuối, nên chúng chờ người quyết ở Cổng Bằng chứng.

## Ba mục ấy chạm bao nhiêu tin thật

Đếm sau lượt chấm, trên chính ô đường của bản chép E7 dùng (mốc 23/12 13:47 giờ VN): 218.463 tin có ô đường, 25.357 dạng ô khác nhau. Đếm bằng phép khác
với E7: tách mọi tiếng dính ngay sau chữ số ra rồi hỏi tiếng ấy còn ở đầu ra không.

| Mục | Ví dụ | Tin thật đang bị |
|---|---|---|
| Số dính liền tên có tiếng đầu hai chữ cái: mất tiếng đầu | «45Lê Lợi» ra «Lợi» | 0 |
| E7 không thấy kiểu mất chữ ấy | — | 0 tin bị bỏ sót khi đếm lại bằng phép trên |
| Số đứng trước «Tháng N» được giữ như ngày | «45 Tháng 8» ra «45 Tháng 8» | 0 tin có số lớn hơn 31 trước chữ «tháng» |

- 103 tin có chữ dính sau chữ số. 89 tin giữ đủ; 14 tin mất chữ dính, và đọc từng ô thì chữ mất là phần của số nhà hay lời tả («3xx», «12AB», «48BIS»,
  «5WC», «12.5ha»), không phải tên đường. Riêng «02Đường Hẻm Số 8» ra trống.
- Chỉ một tin có số dính liền tiếng hai chữ cái («10an Duong Vuong P10 Q6») và nó ra đúng.
- Số từ 1 tới 31 trước «Tháng N» ngoài mười ngày của AC-2: 62 tin API, 11 tin trang tin, tám dạng («29 Tháng 3» 55 tin, rồi «27 Tháng 4», «21 Tháng 4»,
  «21 Tháng 3», «6 tháng 1»). Các dạng này đọc như tên đường là ngày; máy không phân được chúng với số nhà, nên không khẳng định cả 62 tin đều đúng.

**Điều này nói gì và không nói gì.** Ba mục là lỗi thật của hàm. Tin đang có không gặp, nhưng tin mới về hằng ngày có thể gặp: khi ấy trang tin và API
trả tên đường cụt mà không báo.

## Số của E7 trên commit này

Nhật ký lưu của E7 trong lượt chấm chỉ còn đoạn cuối. Số dưới lấy từ lượt chạy trọn trên M5 ngay trước đó, cùng commit, cùng bản chép; riêng dòng
«tin bị bỏ số» đếm sau trên bản kéo về.

| | API | Trang tin |
|---|---|---|
| Tin bị bỏ số (gồm tin ra trống) | 10.643 | 4.192 |
| Còn lộ số nhà, số ngõ (trước → sau) | 10.590 → 13 | 3.001 → 5 |
| Ô thành trống | 2.121 | 204 |
| Mất phần tên mang số | 0 | 0 |
| Số sau tên bị bỏ, cần đọc (số của tên có thể mất) | 21 | 10 |

## Giao diện

E9 chụp trên Mac mini thay cho M5 (giám sát phán, sổ quyết định dòng 13). Server chạy từ worktree ở cổng 3471 bằng phiên chỉ đọc, kiểm trên chính server
trước và sau khi chụp; danh sách DB trước và sau lượt giống nhau. Bốn ảnh không có email đăng nhập, không có tên nguồn thật.

## Vì sao hai lượt trước dừng

Lượt 1 (`luot-cham-1.md`): số nhà, số ngõ đứng sau phường, tổ, ấp còn lộ, và bộ dò bỏ qua đúng các đoạn ấy. Lượt 2 (`luot-cham-2.md`): «số N» giữa đoạn còn lộ,
và tên đường là ngày bị mất khi sau nó có số trần. Cả hai là lỗi mức cao, dừng để sửa. Lượt này chạy tới phán quyết.

## Sau khi Mạnh ký, 24/12

- Làn máy trước chữ ký (`repin-lane.mjs --allow-dirty --skip-unchanged`) **không chạy**: hook `chan-s4` của đợt chặn vì dãy N1 đang giữ khoá `s4`.
- Thay bằng `pr-san-sang.mjs --slug so-nha-khong-ra-ngoai --chi-xet` (kit 3.10.0, chỉ đọc, không chạy bộ test) trên `18f288ca2` cộng các trường chữ ký
  chưa commit. Kết quả: mã 0, «bằng chứng còn mới — 0 tệp vật đổi so verified_commit 14c9ddc». Đó là ca mà làn tự bỏ qua, nhưng chính làn thì chưa chạy.
- Chữ ký commit ở `70ca3579e`, rồi mới gộp `main` `5c33e6c32` ở `0dc39b79d`. PB42 trong `main` đổi 11 tệp thuộc `paths` của E10, E11 nên bằng chứng cũ;
  phải ghim lại trước khi gộp PR 866. Giám sát phán không chạy bù làn, vì lượt ghim ấy chạy sau khi lấy `main` và phủ rộng hơn.
- Lượt ghim đầu trên M5 (`repin-20261224T055137Z-96055`, `f11438ceb`): chạm trần 120 phút, không ca đỏ. 9/9 bộ test xanh trong 41 phút, E1–E7 giữ theo phần đổi,
  E8 xanh; E10 chạy khoảng 79 phút thì bị cắt, E11 chưa chạy. Trần đặt thiếu: lượt chấm 3 riêng E10 đã mất 61 phút. Không ghi ghim.
- Soát trước khi ghim lại thấy hai chỗ lệch: E11 đỏ vì bộ công cụ ghi năm dòng của hồ sơ này vào `_acceptance/so-gioi-han.tsv` sau lượt chấm 3
  (`bc7dd6702`); câu «không SKIP» của E10 không còn đúng vì PB42 mang vào năm ca cố ý bỏ qua. Mạnh duyệt sửa AC-10, E11, E10 lúc 08:02:02Z 24/12, dòng sổ 30.

## Năm ca của PB42 bị bỏ qua trong E10

Năm ca nằm ở `data-api/test/toa-treo-sau-that.test.ts` của PB42 gán dự án cho toà treo sâu, vào nhánh này khi gộp `main`:

| Ca | Đo gì |
|---|---|
| `PB42-chieu-that/tong` | mọi toà của danh bạ có dự án |
| `PB42-chieu-that/treo-sau` | toà ở cụm về dự án 1, toà ở nút building về dự án 16 |
| `PB42-chieu-that/loc-bang-so` | `?project=` của hai dự án trả số toà bằng `building_count` của sổ |
| `PB42-chieu-that/ten-phan-khu` | toà ở cụm mang tên phân khu chứa cụm |
| `PB42-chieu-that/chieu-do` | luật hai cấp thiếu đúng số toà treo sâu |

- Vì sao bỏ qua: chúng đo trên bản chép DB máy thu, nên tự bỏ qua khi thiếu `PB42_DO_THAT=1`. E10 chạy trên DB thử trống của lượt, không có dữ liệu ấy.
- Đã đo ở đâu: hồ sơ `du-an-cho-toa-treo-sau`, E13 và E14, lệnh `rang/chay.sh chieu-that`, máy M5 khe `phu-3`, mã 0, lượt chấm 1 ngày 23/12 tại
  `7e77e78bc` (`minted-du-an-cho-toa-treo-sau-E13-r1`, `…-E14-r1`). Lượt ghim của PB43 không đo lại chúng.
