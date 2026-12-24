# Tờ áp — HT85 bật lại đồng bộ tăng dần

Chạy SAU khi PR gộp, từ checkout chính ở `main`, trên Mac mini. Lệch số thì dừng và báo giám sát, không tự sửa cho khớp. Không bước nào chạy DDL
hay cấp quyền trên cloud, không migration.

| Bậc | Việc | Lời cần có |
|---|---|---|
| 1 | Gộp PR: mã mới chạy, kiểu lượt vẫn là chép trọn | chữ ký Cổng Bằng chứng |
| 2 | Bật tăng dần trên cloud thật | **cần lời riêng của Mạnh** (ghi dữ liệu cloud theo đường mới) |

Gộp PR không bật gì. Khác duy nhất ngay sau gộp: lượt xoá quá nửa số khoá của một bảng thì dừng trước khi gửi, ở cả lượt chép trọn.

## Lệnh áp

Bậc 1. Kiểm rằng vẫn chép trọn và sổ băm đã dựng:

```bash
node scripts/cloud-sync-kieu.mjs xem
```

Phải thấy «kiểu đặt: chép trọn», «sổ: tốt», «bảng đang bị chặn xoá: không». Có bảng bị chặn thì xử xong (mục «Khi một bảng bị chặn») rồi mới tới bậc 2.

Bậc 2, chỉ khi có lời riêng của Mạnh. Chọn giờ không sát 03:00, không có lượt nặng khác trên máy:

```bash
node scripts/cloud-sync-kieu.mjs bat
```

Lệnh ghi hai dòng vào tệp cấu hình riêng của máy thu (kiểu tăng dần, trần 240 giây), giữ bản cũ bên cạnh. Có hiệu lực từ lượt kế, không khởi động lại gì.

**Lượt bật đầu tiên: đo lại từng pha trước khi giữ bật.** Chờ lượt kế xong rồi đọc dòng của nó:

```bash
grep -E 'kiểu lượt|đổi kiểu|sync xong|SYNC FAIL' pipeline/logs/cloud-sync.log | tail -6
```

Ghi vào hồ sơ thời gian từng pha (đọc, sổ, che, soát, gửi, hoán đổi, ghi sổ, soát sau) và số dòng gửi, đặt cạnh số ở mục «Số chạy thử». Giữ bật chỉ khi
lượt ghi `kiểu lượt: tang-dan`, tới lúc ghi xong dưới 240 giây, không có `SYNC FAIL`.

**Ba lượt đầu: xem đủ ba thứ ở mỗi lượt.**
1. Kiểu lượt là `tang-dan`. Là `tron` thì đọc lý do trong ngoặc: «ba lượt liền gửi hỏng», «lượt trước hỏng ở pha …» (`truoc-gui` là lượt trước bị giết hay hết bộ nhớ trước lúc gửi), «cloud khác sổ …» đều phải tìm nguyên nhân.
2. Số dòng gửi hợp với việc vừa chạy trên máy thu; lượt không có gì đổi thì gần 0.
3. Số dòng cloud bằng sổ (lệnh đối chiếu ở mục «Lệnh kiểm sau»).

## Số chạy thử

Đo trên M5 bằng `probes/may-thu.sh`, 03:21 tới 03:47 ngày 25/12, sha `35d2e8895`; nguồn là bản chép DB máy thu chụp 03:15:57 cùng ngày, chép tiếp sang
cụm dùng một lần; cloud thử cùng máy. M5 có lượt chấm khác chạy cùng lúc (tải 3 tới 7 trên 18 nhân) nên thời gian có thể dài hơn lúc máy rỗi. Đủ 32 bảng,
2.280.394 dòng.

| Lượt | Kiểu | Gửi (dòng) | Tới lúc xong | Đỉnh bộ nhớ |
|---|---|---|---|---|
| Trọn, mã trước HT85 | trọn | 2.280.394 | 169,6 s | 4.864 MB |
| Trọn, mã HT85 | trọn | 2.280.394 | 160,8 s | 4.605 MB |
| Không gì đổi | tăng dần | 0 | 36,8 s | 2.493 MB |
| Đổi khoảng 10.000 dòng | tăng dần | 9.975 | 38,5 s | 2.472 MB |
| Đổi khoảng 130.000 dòng | tăng dần | 129.887 | 41,4 s | 2.632 MB |
| Đổi 200.000 dòng | tăng dần | 199.887 | 52,6 s | 2.530 MB |

Lượt không gì đổi: đọc 24,1 s, nạp sổ và so băm 12,0 s; đọc tới soát tên 36,1 s, trần 75. Sau mỗi lượt số dòng và nội dung từng bảng hai phía bằng nhau; 2.117
dòng chỉ khác cách viết số (4.70 và 4.7), không đổi giá trị. Phép so bắt đúng một dòng bị sửa ở cloud thử.

Lượt tăng dần phải đổi sang trọn vì quá 200.000 dòng tốn hơn lượt trọn thường. Đo riêng một lần cùng đêm trên bản chép cũ hơn (dựng 23/12, 31 bảng): 192,3 s,
đỉnh 5.113 MB, so với 159,6 s, 4.427 MB cùng lần đo; vẫn xong với trần bộ nhớ mặc định của Mac mini.

Mạng và tốc độ cloud thật chưa đo được ở đó, nên lượt bật đầu tiên phải đo lại.

Số thật để so: ngày 05/12, bảy lượt tăng dần trên cloud thật mất 41 tới 102 giây với khoảng 1,2 triệu dòng; hôm nay khoảng 2,27 triệu dòng.

## Sao lưu trước

- Tệp cấu hình: lệnh `bat` tự giữ bản cũ `cloud.env.truoc-<giờ>` cạnh tệp, quyền 600.
- Dữ liệu cloud: cloud là bản chép của máy thu, dựng lại được bằng một lượt chép trọn; không cần bản sao riêng. Trước bậc 2, bảo đảm lượt gần nhất là lượt
  xong (`xem`, dòng «lượt gần nhất»), để điểm lùi là một bản cloud đúng.

## Cách lùi

```bash
node scripts/cloud-sync-kieu.mjs tat
```

Gỡ hai dòng cấu hình; từ lượt kế mọi lượt lại chép trọn, và lượt ấy đưa cloud về đúng máy thu. Muốn chép trọn đúng một lần mà vẫn giữ bật:

```bash
node scripts/cloud-sync-kieu.mjs ep-tron
```

**Lùi ngay, không chờ hỏi, khi gặp một trong hai:**
- hai lượt quá 240 giây trong 24 giờ (`SYNC FAIL [tran]`, hay hai lượt tăng dần xong quá 240 giây);
- số dòng một bảng trên cloud khác sổ mà không giải thích được bằng một lần sửa tay hay một lượt đứt mạng đã thấy trong nhật ký.

Lùi xong báo giám sát kèm các dòng nhật ký ở trên.

## Khi một bảng bị chặn

Lượt dừng với `SYNC FAIL [shrink]` và một dòng `CHẶN XOÁ <bảng>` cho mỗi bảng: máy thu mất quá nửa số khoá của bảng ấy. Cloud giữ nguyên bản trước ở MỌI bảng,
nên mọi trang trên cloud đứng số tới khi gỡ.
1. Tìm vì sao máy thu mất dòng. Mất do lỗi (transform hỏng, bảng bị rút nhầm): sửa máy thu, có dòng lại thì lượt kế tự hết chặn.
2. Mất là đúng ý (rút tin theo luật mới, đổi khoá): chép nguyên lệnh nhật ký in cho từng bảng, điền lý do:

```bash
node scripts/cloud-sync-kieu.mjs mo-chan --bang <bảng> --xoa <số khoá> --ly-do "<vì sao>"
```

Lệnh cho qua đúng bảng ấy, trong số khoá đã gõ, một lần, hạn 24 giờ, có dòng `ops_audit`. Số khoá tăng thêm thì lại chặn.

## Lệnh kiểm sau

```bash
node scripts/cloud-sync-kieu.mjs xem
```

Đủ: kiểu đặt đúng bậc đang ở, sổ tốt, không bảng nào bị chặn, lượt gần nhất mã 0, số lượt tăng dần hỏng trong 24 giờ là 0.

Đối chiếu số dòng cloud với máy thu: mỗi lượt tự so số dòng từng bảng cloud với sổ trước khi chọn kiểu; khác thì nêu bảng, hai số, rồi chép trọn. Số đếm dòng ấy không được tăng từ lúc bật:

```bash
grep -c 'cloud khác sổ' pipeline/logs/cloud-sync.log
```

Nhịp cả ngày, sau 24 giờ bật, theo ngưỡng riêng của hàng này:

```bash
node scripts/do-nhip-cloud-sync.mjs --gio 24 --khoang-giay 1200 --tran-giay 240
```

Đạt khi trung vị khoảng cách giữa hai lượt xong không quá 1.200 giây và phân vị 90 của lượt tăng dần không quá 240 giây. Đủ hai ngày sạch thì mới sang việc đưa danh bạ Người lên cloud (NG5).
