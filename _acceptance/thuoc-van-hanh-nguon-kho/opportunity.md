---
schema_version: 1
slug: thuoc-van-hanh-nguon-kho
feature: "Người vận hành mở trang Thu thập và thấy mỗi nguồn kho một thẻ: lần thu gần nhất, số dòng nạp, biến động so với lần trước và cảnh báo khi kho co rút"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: NK2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng NK2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-soat-nguon-2011.md#8f38e6ef2f8b8dd1fe5d65c45b7661b03d08fd9a` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Người vận hành mở trang Thu thập và thấy mỗi nguồn kho một thẻ: lần thu gần nhất, số dòng nạp, biến động so với lần trước và cảnh báo khi kho co rút

Vì sao: Lát B của ROADMAP §3 mục 58. Hôm nay nạp S07 và S10 đã ký nhưng bảng nạp 0 dòng mà không màn nào báo.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên trang Thu thập của Ops máy thu: mỗi nguồn khai họ «kho» có một thẻ, số trên thẻ khớp lệnh đếm trên DB máy thu; nguồn đã ký nạp mà bảng nạp 0 dòng hiện đỏ có lý do; cấy một lần thu ít dòng hơn lần trước thì cảnh báo co rút bật; cloud chỉ nhận số gộp và mã nguồn» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên trang Thu thập của Ops máy thu: mỗi nguồn khai họ «kho» có một thẻ, số trên thẻ khớp lệnh đếm trên DB máy thu; nguồn đã ký nạp mà bảng nạp 0 dòng hiện đỏ có lý do; cấy một lần thu ít dòng hơn lần trước thì cảnh báo co rút bật; cloud chỉ nhận số gộp và mã nguồn
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên trang Thu thập của Ops máy thu: mỗi nguồn khai họ «kho» có một thẻ, số trên thẻ khớp lệnh đếm trên DB máy thu; nguồn đã ký nạp mà bảng nạp 0 dòng hiện đỏ có lý do; cấy một lần thu ít dòng hơn lần trước thì cảnh báo co rút bật; cloud chỉ nhận số gộp và mã nguồn» khi hết timebox
- Timebox: …
