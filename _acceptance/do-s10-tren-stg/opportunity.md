---
schema_version: 1
slug: do-s10-tren-stg
feature: Ô độ tươi của S10 đo trên bảng stg_s10_stock (lượt nạp gần nhất có dòng) thay vì mức bản thu, nên lượt thu hỏng ra 0 dòng không còn hiện «tươi»
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: FR1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng FR1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/mo-neo-1411.md#205ae0c2908f25ab6439f2d578e4bd0d66965b72` · `onehub-invest-tri-thuc:wiki/dot/dat-lai-lo-trinh-1511.md#2642227ca74f406e05bb1e7f277d9bdb81beacb9`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Ô độ tươi của S10 đo trên bảng stg_s10_stock (lượt nạp gần nhất có dòng) thay vì mức bản thu, nên lượt thu hỏng ra 0 dòng không còn hiện «tươi»

Vì sao: Ngoài hợp đồng của hàng khai-slo-s10-s11 (review-findings, đề xuất new-contract): probe S10 đo ở mức bản thu dù bộ nạp stg_s10_stock đã có, nên S10 báo «fresh» cả khi lượt nạp ra 0 dòng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «check-freshness và /ops đọc S10 từ stg: lượt nạp 0 dòng thì S10 không «fresh»; lượt có dòng thì «fresh» như cũ; có ca kiểm đối chứng đỏ trên bản cũ (bản thu mới, stg rỗng); các nguồn khác không đổi kết quả» chưa?
- Kết quả nào là SỐNG: [đề xuất] check-freshness và /ops đọc S10 từ stg: lượt nạp 0 dòng thì S10 không «fresh»; lượt có dòng thì «fresh» như cũ; có ca kiểm đối chứng đỏ trên bản cũ (bản thu mới, stg rỗng); các nguồn khác không đổi kết quả
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «check-freshness và /ops đọc S10 từ stg: lượt nạp 0 dòng thì S10 không «fresh»; lượt có dòng thì «fresh» như cũ; có ca kiểm đối chứng đỏ trên bản cũ (bản thu mới, stg rỗng); các nguồn khác không đổi kết quả» khi hết timebox
- Timebox: …
