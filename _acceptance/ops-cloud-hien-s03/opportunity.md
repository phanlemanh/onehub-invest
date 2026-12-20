---
schema_version: 1
slug: ops-cloud-hien-s03
feature: Người vận hành mở /ops/collections trên cloud và thấy kênh S03 «Đứt» kèm «đứt từ <giờ>» khi facts báo kênh không nối, có mục «Kênh S03 đứt» trong danh sách cần chú ý, và không thấy badge xanh khi facts cũ
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH3
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH3 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#dc2bb68510586d8bebe7bd1e4f45ef2eb31139be` — chưa có trang: mã D4
Mốc: Vòng canh: hỏng thì có người biết, mọi lượt chạy nhìn thấy được trên Ops, máy đề xuất bước xử — chưa có ngày.

Người vận hành mở /ops/collections trên cloud và thấy kênh S03 «Đứt» kèm «đứt từ <giờ>» khi facts báo kênh không nối, có mục «Kênh S03 đứt» trong danh sách cần chú ý, và không thấy badge xanh khi facts cũ

Vì sao: 13–14/11 trang Ops cloud (nơi Mạnh xem từ xa) hiện «Chưa có tín hiệu sống» suốt sự cố: nhánh cloud dùng CLOUD_EMPTY.zaloHealth dù facts đã mang health (uptime 0%).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Facts connected=false → trang cloud hiện «Đứt» và mục attention «Kênh S03 đứt»; facts connected=true → «Đang nối»; facts cũ 46′ → Alert facts cũ, 0 badge xanh cho S03; thiếu facts → «Chưa có tín hiệu sống» như cũ; trang máy thu không đổi» chưa?
- Kết quả nào là SỐNG: [đề xuất] Facts connected=false → trang cloud hiện «Đứt» và mục attention «Kênh S03 đứt»; facts connected=true → «Đang nối»; facts cũ 46′ → Alert facts cũ, 0 badge xanh cho S03; thiếu facts → «Chưa có tín hiệu sống» như cũ; trang máy thu không đổi
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Facts connected=false → trang cloud hiện «Đứt» và mục attention «Kênh S03 đứt»; facts connected=true → «Đang nối»; facts cũ 46′ → Alert facts cũ, 0 badge xanh cho S03; thiếu facts → «Chưa có tín hiệu sống» như cũ; trang máy thu không đổi» khi hết timebox
- Timebox: …
