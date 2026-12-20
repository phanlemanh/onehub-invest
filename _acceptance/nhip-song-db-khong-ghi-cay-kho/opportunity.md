---
schema_version: 1
slug: nhip-song-db-khong-ghi-cay-kho
feature: Bộ test nhịp sống của check-freshness không đặt tệp tạm nào trong cây làm việc của kho, nên ca BT1-AC-1 (trạng thái git trước và sau như nhau) không đỏ khi hai bộ test của scripts/ chạy chồng nhau
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT68
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT68 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã HT68
Mốc: Vòng phút: một bài S03 thành tin đã làm giàu có trên API trong 10 phút — chưa có ngày.

Bộ test nhịp sống của check-freshness không đặt tệp tạm nào trong cây làm việc của kho, nên ca BT1-AC-1 (trạng thái git trước và sau như nhau) không đỏ khi hai bộ test của scripts/ chạy chồng nhau

Vì sao: Ghim lại ZC29 đỏ 19/12 vì test chập chờn: scripts/nhip-song-db.test.mjs ghi tệp đối chứng scripts/.nhip-doi-chung-<pid>.mjs vào cây kho, ca BT1-AC-1 so trạng thái git trước và sau nên thấy tệp lạ khi chạy chồng. Mang sang đợt MSD (báo cáo đóng đợt dot0-cam-mau 20/12); GS cấp mã 20/12, sửa trước khi ghim lại ZC29.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Chạy scripts/nhip-song-db.test.mjs: git status --porcelain --untracked-files=all trước, trong và sau lượt như nhau; chạy song song nhip-song-db.test.mjs với ca BT1-AC-1 (probes/ca.sh 1 3 của bang-sau-so-cua-nen) 10 lượt liền: 10 / 10 xanh; ca đối chứng của nhip-song-db (bản check-freshness ở base) vẫn chạy và vẫn đỏ đúng chỗ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Chạy scripts/nhip-song-db.test.mjs: git status --porcelain --untracked-files=all trước, trong và sau lượt như nhau; chạy song song nhip-song-db.test.mjs với ca BT1-AC-1 (probes/ca.sh 1 3 của bang-sau-so-cua-nen) 10 lượt liền: 10 / 10 xanh; ca đối chứng của nhip-song-db (bản check-freshness ở base) vẫn chạy và vẫn đỏ đúng chỗ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Chạy scripts/nhip-song-db.test.mjs: git status --porcelain --untracked-files=all trước, trong và sau lượt như nhau; chạy song song nhip-song-db.test.mjs với ca BT1-AC-1 (probes/ca.sh 1 3 của bang-sau-so-cua-nen) 10 lượt liền: 10 / 10 xanh; ca đối chứng của nhip-song-db (bản check-freshness ở base) vẫn chạy và vẫn đỏ đúng chỗ» khi hết timebox
- Timebox: …
