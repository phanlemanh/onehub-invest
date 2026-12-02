---
schema_version: 1
slug: transform-phan-moi-lo-nho
feature: Tin vừa nạp vào stg_* được transform thành tin, căn, giá theo lô 2–5′, suốt 24 giờ
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: TT3
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng TT3 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/tin-tuc-thoi-2411.md#3914441459c65e017c20bd1167635e62db3d2bb8` — chưa có trang: mã TT3
Mốc: Tin S03, S06 lên màn trong vài phút: S03 trung vị ≤ 15′, S06 ≤ 30′ — 07/12/2026.

Tin vừa nạp vào stg_* được transform thành tin, căn, giá theo lô 2–5′, suốt 24 giờ

Vì sao: Hôm nay transform chạy sau lượt nạp (40–55′) và S03 chỉ nạp 07–22h. Bước nạp là của làn thu (ZV).

## Số đo (máy thu, chỉ đọc, 03/12 khoảng 05:30 VN)

Đơn vị là phút. «Đăng → đủ trường» là lúc tin có đủ loại nhà và khu vực để hiện. Chưa tính bước đẩy lên cloud.

| Chặng | Số tin | Trung vị | p90 | Cách đo |
|---|---|---|---|---|
| S03, thu → thành tin (02/12) | 4.846 | 29 | 50 | giờ thu và giờ ghi phát biểu đầu |
| S03, vào bảng nạp → thành tin (02/12) | 4.846 | 19 | 32 | ước: bảng nạp không ghi giờ vào, suy từ số thứ tự giao dịch |
| S03, thu ngoài 07–22h → thành tin (02/12) | 423 | 92 | 330 | như dòng đầu; đêm không có lượt nạp 15 phút |
| S06, tin thu đuôi, thu xong → thành tin (01/12) | 1.747 | 383 | 854 | giờ xong của bản thu gốc và giờ ghi phát biểu đầu |
| S06, tin thu đủ, thu xong → thành tin (01/12) | 1.527 | 15 | 36 | như dòng trên |
| S03, đăng → đủ trường (tin đăng 01–02/12) | 181 | 27 | 50 | dữ kiện loại nhà và khu vực |

- S06 của 02/12 không ghi ở bảng: tin thu sau 14:00 chưa được xử lý lúc đo, nên số đẹp giả.
- **Thước TT1 có thể báo S03 chậm hơn thật.** TT1 in 739 phút cho 02/12 vì đợi thêm nhãn của lượt đọc gộp đêm (nhãn có sau 651 phút).
  Điều kiện hiện của Invest không đòi nhãn ấy. Bỏ nhãn thì tin đủ trường sau 27 phút. Cần kiểm lại trước khi dùng TT1 chấm TT3.
- TT1 cũng không đo chặng «vào bảng nạp → thành tin». TT3 phải làm thêm lệnh đo này.
- Một lượt nạp nhanh S03: phần trước làn Claude (nạp) 575 giây, rồi transform 181 giây (trung vị, 213 lượt); p90 là 851 và 280 giây. Tin nạp
  đầu lượt phải chờ nạp hết mới được transform. Đây là chỗ chậm chính.
- Nhân đôi, số hôm nay: 0 bài S03 nằm ở hai tin sống; 0 tin sống chung khoá gốc (S03, S05, S06). S03 có 269 dòng trùng khoá gốc nhưng
  mỗi khoá chỉ một tin sống.

## Bảng phủ ca (S1)

| Chiều | Giá trị | Số | Xử lý | Ai đọc phía sau |
|---|---|---|---|---|
| Bài S03 của lô | mới, không trùng tin cũ | chưa đếm | tin mới, khoá cấp theo bài | Invest, Ops, gắn toà và căn |
| | thuộc tin đã có | 7.497 tin sống có từ hai bài | thừa kế khoá cũ, không tạo tin hai | như trên |
| | làm hai tin cũ nhập lại hay tách ra | chưa đếm | lô lấy trọn cụm liên quan; không chắc thì để lượt đầy đủ | như trên |
| | tìm mua, rổ hàng, quảng cáo | chưa đếm | không thành tin, như lượt đầy đủ | số Ops |
| Tin nghỉ | tin ngoài lô | 10.255 tin sống | lô KHÔNG cho tin nào nghỉ | mọi màn |
| Chạy lại | cùng lô hai lần; lô và lượt đầy đủ cùng lúc | — | khoá một người ghi; kết quả không đổi | mọi màn |
| Ngữ cảnh nhóm | mục đích, loại hình suy từ cả nhóm | 68 nhóm trong bảng nạp | đọc cả nhóm, không chỉ lô | loại tin, loại nhà |
| Giờ | ngày 07–22h / đêm | 4.423 / 423 tin thu 02/12 | lô chạy 24 giờ; đêm cần làn thu nạp | Invest |
| S06 | 161.660 tin đủ giá và diện tích | — | ngoài phạm vi: PL38 | — |

## Cách chạy lô mà không nhân đôi

1. Lô lấy bài mới, cộng mọi bài cùng tin và cùng khoá gom, rồi chạy đúng bộ đọc của lượt đầy đủ.
2. Khoá tin vẫn cấp bằng `assignStickyIds`; ghi bằng «có rồi thì cập nhật» theo mã tin.
3. **Không gọi bước cho tin nghỉ.** Hôm nay `writeOffers` luôn gọi `reconcile_stale_offers`, hàm này cho nghỉ mọi tin không có trong lượt.
   Gọi với một lô nhỏ thì gần hết 10.255 tin sống sẽ nghỉ. Đây là rủi ro lớn nhất, phải có test đỏ.
4. Một khoá chung: lô và lượt đầy đủ không bao giờ ghi cùng lúc.
5. Lượt đầy đủ vẫn chạy làm lưới an toàn. Phép kiểm: chạy các lô rồi chạy lượt đầy đủ, số tin và từng cột không đổi.

Việc đo trước khi viết mã: thời gian của 181 giây transform nằm ở đâu (đọc, gom, hay ghi).

## Tệp sẽ sửa và chia với PL38

P2 trả lời 03/12, hai bên cùng ghi bảng này.

| Tệp | Ai sửa |
|---|---|
| `pipeline/transform-zalo.mjs`, `pipeline/lib/transform-lo-nho*` (mới), phần dưới ranh giới làn của `scripts/zalo-import-daily.sh` | TT3 (P4) |
| `matchPhuong` trong `transform-zalo.mjs` | P4 giữ; không đổi kết quả mà không hỏi P2 (`transform-chotot` gọi hàm này) |
| lệnh đo «vào bảng nạp → thành tin», S03 và S06 (tệp mới) | TT3 (P4); PL38 dùng lại |
| `pipeline/transform-chotot*`, `pipeline/gan-sdt-s06.mjs`, phần transform của `scripts/chotot-daily.sh` | PL38 (P2) |
| `write-offers`, `offer-key`, `assert` | không bên nào sửa; cần thì hỏi trước |
| `pipeline/sync-cloud.mjs`, `scripts/cloud-sync.sh` | HT10 |
| `scripts/thu-duoi-s06.sh` | làn thu (ZCode) |

Điểm vướng: bước cho tin nghỉ nằm trong `writeOffers`, tệp dùng chung. Lối ra là `runTransformZalo` đã nhận `ghiTin` từ ngoài, nên lô truyền
bản ghi không cho nghỉ, đặt ở `pipeline/lib/transform-lo-nho*`; không sửa `write-offers`.
`scripts/zalo-import-daily.sh` và tệp lệnh đo chưa có trong `ranh_gioi` của TT3: cần GS mở.

## Cần lời riêng của Mạnh

- Dịch vụ nền mới để chạy lô: tên dự kiến `com.oneinvest.transform-lo-nho`, mỗi 2–5 phút. Không có thì lô chỉ chạy theo lượt nạp 15 phút.
- Nạp S03 ban đêm (22–07h): sửa lịch `com.oneinvest.s03-nap-15phut`, việc của làn thu ZV. Không có thì tin đêm vẫn chờ sáng.
- Chưa xin, chưa cài gì ở vòng này.

## Hỏi ở Cổng Đáng

- Hỏi-1: làm TT3 không? Khuyến nghị **làm, chỉ phần S03**; S06 để PL38. Lối khác: xếp lại.
- Hỏi-2: có cho dịch vụ nền mới không? Khuyến nghị **chưa quyết ở cổng này**; hỏi ở Cổng Phạm vi khi đã có số của bước đo.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: bài S03 vừa vào bảng nạp có thành tin trong 10 phút không, và có đúng như lượt đầy đủ không?
- Kết quả nào là SỐNG: [đề xuất] S03 «vào bảng nạp → thành tin» p90 ≤ 10 phút trong một ngày trọn (nền 02/12: 32 phút, ước); chạy lại lô
  không thêm bản ghi; không tin nào nghỉ vì lô. Phần S06 chuyển sang PL38: chờ GS và Mạnh phán.
- Kết quả nào là CHẾT: [đề xuất] hết timebox mà p90 vẫn trên 10 phút, hay lô cho kết quả khác lượt đầy đủ.
- Timebox: [đề xuất] 2026-12-07 (MSV2). Chỉ một mình TT3 chưa đưa S03 lên màn dưới 15 phút: còn bước nạp (gần 10 phút) và đẩy cloud (HT10).
