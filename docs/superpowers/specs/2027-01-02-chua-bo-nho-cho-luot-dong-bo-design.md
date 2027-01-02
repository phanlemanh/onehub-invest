# HT130 chừa bộ nhớ cho lượt đồng bộ: thiết kế phạm vi

Ngày 02/01/2027. Hồ sơ: `_acceptance/chua-bo-nho-cho-luot-dong-bo/`. Chưa có mã sản phẩm. Mọi số có nguồn; số ước ghi là ước.

## 1. Kết luận

- Lượt chép trọn hôm nay giữ khoảng 3,3 GB dữ liệu sống, bằng khoảng 80% mức Node cho phép (4.096 MB). Số này đo ở M5, **chưa đo ở Mac mini**.
- Bật danh bạ Người (NG5) thì mô hình cho khoảng 3,95 GB, và lượt chỉ chạy lọt khi trần từ khoảng 4.020 MB. Trần cũ khi ấy gần như hết chỗ thừa.
- Khuyến nghị: đặt trần 8 GB cho riêng bước đồng bộ, in số bộ nhớ mỗi lượt, và cảnh báo khi dùng từ 70% trần. Không sửa `pipeline/sync-cloud.mjs`.
- Cách sửa gốc là chia nhỏ phần gửi. Nó để hàng sau, vì cùng chỗ với ba hàng đang sửa tệp ấy.

## 2. Số đã đo

| Số | Giá trị | Nguồn |
|---|---|---|
| Trần mặc định của Node 24.21.0 ở Mac mini | 4.288 MB, gồm 4.096 MB vùng dữ liệu sống lâu và 192 MB vùng mới | `v8.getHeapStatistics()` ngày 02/01 |
| Đặt `--max-old-space-size=8192` | trần thành 8.384 MB | như trên |
| Chép trọn ở Mac mini, RSS cao nhất | 5.178 MB (lượt 03:14); ít nhất 5.121 MB (lượt 03:45, phép đo dừng giữa lượt) | tệp đo của giám sát `ram-sync-0201.tsv`, mỗi 5 giây |
| Tăng dần ở Mac mini, RSS cao nhất | 2.677 MB, một lượt (04:28 ngày 02/01, 77 giây) | lấy mẫu `ps` mỗi 5 giây |
| Chép trọn ở M5, dữ liệu còn sống sau dọn rác lớn | 3.262 MB, trung bình năm lượt | hồ sơ AC7 `ap.md`, 01–02/01, main `2b1218f64` |
| Chép trọn ở M5, RSS cao nhất | 4.644 MB (4.279 tới 5.142) | như trên |
| Tăng dần ở M5, RSS cao nhất | 2.472 tới 2.632 MB, bốn lượt | hồ sơ HT85 `ap.md`, 25/12 |
| Đổi từ tăng dần sang chép trọn giữa lượt, ở M5 | 5.113 MB so với 4.427 MB của lượt trọn cùng lần đo, vẫn xong với trần mặc định | như trên, bản chép 23/12, khoảng 2,26 triệu dòng |
| Số dòng mỗi lượt | 2.423.756 (01/01 19:55Z) | `cloud-sync.log` |
| Tăng tự nhiên, chưa có bảng Người | 8.700 tới 29.400 dòng mỗi ngày, tuỳ đoạn đo từ 20/12 tới 01/01; nhanh nhất là 24–27/12 | `cloud-sync.log` |
| Sáu bảng Người | 509.267 dòng (20/12 16:41Z), 564.517 dòng (21/12 13:56Z), giữa hai lần đo luật lọc có đổi; chưa biết nhịp tăng | hồ sơ NG5 `ap.md` |
| Số lần tràn bộ nhớ từ trước tới nay | 0 trong nhật ký hiện có | tìm `heap out of memory`, `mã 134` trong `cloud-sync.log` |
| Một tiến trình từng vượt trần 4 GB | sập ở 4.092 MB, khi chạy hai lượt đẩy trong một tiến trình | thiết kế HT107, ca `overlap` |

**Đính chính lời giao.** Lượt 03:45 không phải lượt thường. Nhật ký ghi cả hai lượt là `kiểu lượt: tron (đối soát ngày 2027-01-02)`: lượt 03:14 hỏng vì đứt mạng ở bước gửi sau 775 giây, nên lượt 03:45 phải chép trọn lại. Vậy mức 5 GB là của lượt chép trọn. Lượt tăng dần đo được ở Mac mini lên 2.677 MB, gần số HT85 đo ở M5 (khoảng 2,5 GB).

**RSS không trả lời được câu «sắp tràn chưa».** RSS gồm cả vùng ngoài heap và rác chưa dọn. Trong mô hình, RSS của lượt chép trọn đứng quanh 570 MB dù trần đổi từ 480 lên 1.400 MB. Muốn biết còn bao nhiêu chỗ phải đọc heap.

## 3. Bộ nhớ nằm ở đâu

Đọc `pipeline/sync-cloud.mjs` (hàm `chayLuot`) và `pipeline/lib/so-bam-cloud.mjs`. Cả hai kiểu lượt đều đọc mọi dòng của mọi bảng vào bộ nhớ; lượt tăng dần chỉ bớt phần gửi.

Mô hình `probes/mo-hinh.mjs` dựng dữ liệu giả bằng một phần mười dữ liệu thật, gọi đúng hàm so băm và hàm chia gói của kho. Số dưới đây là dữ liệu còn sống sau khi ép dọn rác, **đã nhân mười**.

| Giữ gì | Chép trọn | Tăng dần |
|---|---:|---:|
| Sổ băm đọc từ máy thu | 0 | 0,28 GB |
| Mọi dòng đã đọc | 1,11 GB | 1,11 GB |
| Khoá và băm mới của từng dòng | 0,58 GB | 0,30 GB |
| **Mọi gói gửi, dựng sẵn hết trước khi gửi gói đầu** | **1,62 GB** | gần 0 |
| Cộng | 3,31 GB | 1,69 GB |

Mô hình cho 3,31 GB, M5 đo 3.262 MB: khớp, nhưng vì cỡ dòng giả (350 byte, 30% dòng có chữ tiếng Việt) được chọn để khớp. Cách chia giữa các phần là ước. Mô hình không có phần rác lúc đọc sổ băm, nên lượt đổi kiểu thật nặng hơn mô hình (HT85 đo RSS cao hơn 15%).

Gần một nửa bộ nhớ của lượt chép trọn là bản chép thứ hai của dữ liệu, dựng trước khi gửi.

## 4. Mức tăng khi bật NG5 và AC7

Trần nhỏ nhất mà mô hình chạy lọt, đã nhân mười, tìm bằng chia đôi, sai số 80 MB:

| | Hôm nay | Thêm NG5 |
|---|---:|---:|
| Chép trọn, cách gửi hiện nay | 3.380 MB | **4.020 MB** |
| Chép trọn, dựng từng gói khi gửi | 2.090 MB | 2.470 MB |
| Trần mặc định | 4.096 MB | 4.096 MB |

- **NG5:** thêm 564.517 dòng, 164,68 MB (đo khô 21/12). Lượt chép trọn thêm khoảng 0,64 GB dữ liệu sống, tức 19%. Lượt tăng dần thêm khoảng 0,32 GB.
- **Lượt đẩy đầu của NG5 là ca nặng nhất.** Sáu bảng chưa có trong sổ băm, số dòng mới vượt 200.000, nên lượt tăng dần tự đổi sang chép trọn giữa chừng. Ca đổi kiểu chưa từng xảy ra trên máy thu: nhật ký có 0 dòng «đổi kiểu: tron».
- **AC7:** lượt chép trọn đo được lệch 0,1% so với main. Bảng ảnh công khai sẽ lớn thêm theo số ảnh. Trần trên: 13.148 tin có tệp × 8 ảnh, khoảng 105.000 dòng, ước 0,14 GB.
- **Tăng tự nhiên:** mỗi dòng ước 1,4 KB, tức 12 tới 41 MB mỗi ngày, chưa tính bảng Người tự tăng. Không bật gì thêm thì chỗ thừa hôm nay (khoảng 720 MB) hết sau khoảng 18 tới 60 ngày. Bật NG5 với trần cũ thì chỗ thừa còn khoảng 80 MB, bằng đúng sai số của phép dò, hết trong vài ngày.

**Tràn thì sao.** Node thoát mã 134, không có dòng `SYNC FAIL`. Chưa gửi gì thì cloud giữ dữ liệu cũ. Lượt kế bị buộc chép trọn, là kiểu nặng nhất, nên lại tràn: đồng bộ đứng cho tới khi có người đặt trần. Cảnh báo sẵn có chỉ mở sau hai lượt hỏng liền, khoảng 40 phút, và không nói lý do là bộ nhớ.

## 5. Cách đo heap mà không đổi kết quả

Nạp một tệp nhỏ vào trước lượt đồng bộ bằng cờ `--require`, đặt trong `NODE_OPTIONS` chỉ quanh đúng bước `sync-cloud`. Tệp bật bộ ghi dọn rác có sẵn của Node (`v8.GCProfiler`), và lúc tiến trình thoát in đúng một dòng:

```
BO NHO [cloud-sync] ma 0 giu 3310 MB tran 8384 MB ti-le 39 rss 4644 MB don 420
```

`giu` là mức cao nhất còn giữ ngay sau một lần dọn rác, lớn hay nhỏ; `ti-le` là phần trăm so với trần; `don` là số lần dọn. Số trong ví dụ là minh hoạ.

- Không sửa `sync-cloud.mjs`, không ép dọn rác, không chạm dữ liệu, không ghi tệp.
- Bản nháp chạy trong mô hình: thời gian không đổi thấy được (0,97–0,98 giây không đo, 0,97–0,99 giây có đo). Mã thoát 0 và 1 giữ nguyên; mã 1 vẫn có dòng đo; tràn thì mã 134 và không có dòng.
- Độ sai: hai mươi lượt chép trọn và đổi kiểu, có và không có NG5, ở năm mức trần, đọc lệch từ −16% tới +19% so với mức sống thật. Chỉ đọc sau lần dọn lớn thì sai hơn: trần càng rộng Node càng ít dọn lớn, và số đọc thấp hơn thật tới 27% (240 so với 331 MB).
- Không dùng bản chụp heap và không bật báo cáo lỗi của Node: hai tệp ấy chứa dữ liệu máy thu và khoá đồng bộ.
- Tệp đo thiếu thì `--require` làm Node thoát ngay. Vì vậy tệp bọc phải kiểm tệp có thật rồi mới thêm cờ: mất phép đo thì lượt vẫn chạy. Tệp đo sai cú pháp thì Node cũng thoát, và tệp bọc không bắt được; ca đó do test và CI giữ.
- Dòng gọi `job_run cloud-sync sync-cloud node "$ROOT/pipeline/sync-cloud.mjs"` giữ nguyên từng chữ. Chèn cờ vào giữa thì test đã ký nhận nhầm tên bước, và phép quét đường rời máy của hồ sơ `truong-nhan-s03-081` bỏ sót bước này mà vẫn xanh. Bỏ biến ngay sau bước để các bước khác không nhận.
- Bộ đồng bộ không mở tiến trình Node con nào, nên cờ không lan đi đâu.

## 6. Hai lối

| | Lối 1: trần 8 GB cho riêng bước này | Lối 2: giảm mức dùng |
|---|---|---|
| Việc | Đặt cờ quanh bước đồng bộ trong `scripts/cloud-sync.sh` | 2a: dựng từng gói ngay lúc gửi. 2b: đọc và so theo từng mẻ |
| Sau khi bật NG5 (ước) | 3,95 GB trên trần 8.384 MB, 47% | 2a: 2,1 GB trên trần cũ 4.288 MB, 49% |
| Đổi dữ liệu gửi | Không | 2a: không, nếu giữ đúng gói và thứ tự. 2b: đổi thứ tự soát và gửi |
| Rủi ro | Mac mini cho tiến trình này dùng nhiều RAM hơn | 2a: sửa lõi đường đẩy cloud. 2b: luật soát tên nguồn phải xong trên mọi dòng trước khi gửi dòng đầu, nên phải đọc hai lượt |
| Chồng hàng khác | Không chạm `sync-cloud.mjs` | Cùng tệp với HT115, HT113 và AC7 |
| Chấm | Một lượt dài ở M5 | Thêm 23 ca của HT107 |

**Khuyến nghị lối 1, kèm đo và cảnh báo.** Nó xong trước NG5 và AC7 mà không chờ hàng nào. Lối 2a là cách sửa gốc rẻ nhất, đáng làm thành hàng riêng sau HT115 và HT113, và không muộn hơn khi dòng đo vượt 60%. Lối 2b chưa đáng làm.

**RAM của Mac mini.** Máy có 64 GB; rạng sáng 02/01 hệ điều hành báo còn 45 tới 65%, vùng tráo đĩa dùng khoảng 7 trên 8 GB. Trần là mức cho phép, không phải mức giữ sẵn. Ước lượt chép trọn sau NG5 lên khoảng 6 GB RSS, thêm khoảng 1 GB so với hôm nay.

## 7. Cảnh báo

- Bộ đẩy cảnh báo đã đọc phần nhật ký mới của `cloud-sync` mỗi lượt. Thêm một tên đọc từ nhật ký, `cloud-sync-bo-nho`, theo đúng khuôn `cloud-sync-chan-xoa` của HT85.
- **Mở** ngay từ lượt đầu khi `ti-le` từ 70 trở lên, hoặc khi bước `sync-cloud` thoát mã 134.
- Mã 134 là tiến trình tự huỷ, không riêng tràn bộ nhớ. Chỉ nói «đã tràn» khi cùng lượt có chữ `heap out of memory` của Node; không có thì nói «tự huỷ, chưa rõ lý do».
- **Đóng** khi một lượt chép trọn xong với `ti-le` dưới 70. Lượt tăng dần không đóng được: nó nhẹ hơn hẳn, nếu cho đóng thì cảnh báo mở rồi đóng mỗi ngày.
- **Mất phép đo:** lượt chép trọn xong mà không có dòng đo, hay dòng ghi `don 0`, thì không đóng được gì. Hai lượt chép trọn liền như vậy thì mở, với chữ «không đo được».
- Cảnh báo có tiêu đề riêng, vì lượt có thể vẫn xong bình thường lúc nó mở.
- Vì sao 70%: 70% của 8.384 là 5.869 MB. Phép đo được phép đọc thấp 20%, nên mức thật tối đa khoảng 7.340 MB, còn khoảng 850 MB tới 8.192 MB. Ở nhịp tăng nhanh nhất đã thấy thì còn khoảng ba tuần để làm lối 2a. Để 80% thì số thật có thể đã chạm trần.
- Sau NG5 mức ước 3.950 MB, cộng sai số đọc cao 25% là khoảng 4.940 MB, bằng 59%: chưa tới ngưỡng.

## 8. Bảng phủ ca

| Lượt | Xong | Hỏng có bắt lỗi (mã 1) | Tràn (134) | Bị ngắt từ ngoài |
|---|---|---|---|---|
| Chép trọn | AC-2, AC-5, AC-6 | AC-2 | AC-5 | ngoài phạm vi: không có dòng đo, không mở không đóng |
| Tăng dần | AC-2, AC-5 | AC-2 | AC-5 | như trên |
| Đổi kiểu giữa lượt | AC-6 | AC-2 | AC-5 | như trên |
| Đẩy riêng tin S03 (`lan-nhanh-s03.mjs`) | ngoài phạm vi: lệnh khác, chỉ đọc phần tin S03 vừa đổi, không qua `cloud-sync.sh` | | | |

Ai đọc dòng mới: bộ đẩy cảnh báo (có chủ ý). Ai đọc cùng nhật ký mà không được đổi: thước «Đồng bộ cloud» và `audit-all.sh` (gọi thước ấy), `cloud-sync-kieu.mjs xem`, sổ lượt chạy BT5, thước đăng đến Invest, `push-ops-facts.mjs`, `doc-nguon.mjs` của bộ đẩy, `do-nhip-cloud-sync.mjs`.

## 9. Ranh giới và thứ tự

**Sửa:** `scripts/cloud-sync.sh`, `scripts/lib/do-bo-nho.cjs` (mới), `scripts/do-bo-nho.test.mjs` (mới), bốn tệp `scripts/lib/canh-bao/{job,nhat-ky-luot,xet-job,soan}.mjs`, `scripts/canh-bao-job.test.mjs`, `docs/ops/runtime-map.md`, `docs/ops/canh-bao-day.md`, hồ sơ này.

**Hai chỗ phải đổi trong test đã ký**, vì bộ đẩy thêm một tên: hằng đếm tên `SO_TEN` trong `scripts/canh-bao-job.test.mjs` cộng thêm một, và danh sách tên không in dòng «Lượt đỏ liền» thêm tên mới. AC7 cũng đổi đúng hai chỗ này. Ngoài ra chỉ thêm ca.

**Không sửa:** `pipeline/sync-cloud.mjs`, `pipeline/lib/**`, `scripts/check-freshness.mjs`, lịch launchd, `_acceptance/config.yaml`.

| Hàng | Chồng tệp | Thứ tự |
|---|---|---|
| HT115 mất mạng không tính đồng bộ hỏng | Không, nhưng làm cũ bằng chứng của nhau: E3b, E4, E6 đo `sync-cloud.mjs` mà HT115 sửa; một phép đo của HT115 đọc thư mục cảnh báo mà HT130 sửa | HT130 chấm và gộp trước thì rẻ nhất. HT115 gộp trước thì E6 chạy sau khi lấy main |
| HT113 đồng bộ cloud không chờ vô hạn | Không; cũng sửa `sync-cloud.mjs` | HT113 đã xếp sau HT115 |
| DO2 đo một căn nhà (đã gộp) | Không, nhưng test của nó đòi `cloud-sync.sh` không khác main | Phép đo ấy đỏ trên nhánh HT130, xanh lại sau khi gộp; ghim lại hồ sơ DO2 sau khi gộp |
| NG5 danh bạ Người lên cloud | Không; mã đã ở main, còn công tắc tắt | HT130 gộp và có số thật của một lượt chép trọn ở Mac mini **trước** khi bật công tắc |
| AC7 ảnh cho tin mới | Bốn tệp cảnh báo, test của chúng, `runtime-map.md`, `canh-bao-day.md`; hai bên cùng đổi dòng nạp và danh sách tên | Hàng nào gộp trước cũng được, hàng sau lấy main. HT130 gộp **trước** khi bật công tắc AC7 |

## 10. Chưa biết

- Heap thật của lượt đồng bộ ở Mac mini. Lượt đầu sau khi gộp sẽ in ra; không có cách đọc nó từ ngoài mà không tạm dừng tiến trình.
- Mức thật khi NG5 bật trên dữ liệu thật: AC-6 đo ở M5 trước khi trình Cổng Bằng chứng.
- Nhịp tăng của sáu bảng Người, nên chưa nói chắc được trần 8 GB đủ trong bao lâu. Không kể chúng thì từ 3.950 tới ngưỡng 70% còn khoảng 47 tới 160 ngày. AC-6 đếm lại sáu bảng trên bản chép mới để có điểm thứ ba.
- **Trần thời gian, ngoài phạm vi hàng này.** Lượt chép trọn 03:45 ngày 02/01 mất 1.357 giây tính tới lúc tráo xong, trong đó bước gửi 990 giây; các lượt 28–31/12 mất 797 tới 919 giây. Trần là 1.500 giây, và ngưỡng dừng của NG5 là 1.350. Một đêm chậm như thế mà có thêm bảng Người thì có thể quá trần thời gian dù đủ bộ nhớ. Chưa biết vì sao bước gửi chậm.
