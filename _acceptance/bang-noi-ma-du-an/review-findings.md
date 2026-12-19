# Review findings — bang-noi-ma-du-an, vòng 5 (S4-r5)

Soát bởi một tác tử chỉ đọc, ngữ cảnh mới, trên M5 (làn tay theo phán của GS 05/12): diff vùng vật 52d931cd2..cb5331105, hợp
đồng, sổ S4-r4. Tái hiện trên DB lượt `oneinvest_suite_da3_review` dựng TEMPLATE oneinvest_may_thu, đã xoá; không ghi
oneinvest_may_thu, oneinvest hay tệp kho. Bản vòng 4 giữ ở `.acceptance-runs/bang-noi-ma-du-an/lan-tay/review-findings-r4.md`.

## Trong hợp đồng

1. **AC-5: áp lại sau khi đã áp một lần, đảo đủ mọi luật vẫn để bí danh sống** — mức vừa, ĐÃ TÁI HIỆN.
   - Chỗ: `pipeline/noi-du-an-nguon.mjs` ~228–233 (điều kiện `a.first_seen >= r.decided_at` trong `daoLuat`) cùng `apThe`
     ~150–175. Hồi quy do bản sửa d-…-71 (khuôn cũ nghỉ mọi bí danh sống khớp (mã, nút)).
   - Cơ chế: lượt 2 ghi lại mọi dòng nối dưới luật mới, nhưng bí danh đã đúng nút không ghi lại nên `first_seen` vẫn là giờ lượt
     1; `daoLuat` của luật lượt 2 bỏ qua chúng, luật lượt 1 không còn dòng nào trỏ tới.
   - Tái hiện (CLI `noi-du-an-nguon.mjs`, mỗi lệnh một giao dịch): áp S07 lượt 1 (luật #7–#10) → đảo #9 (T) → áp lượt 2 (luật
     #11–#14) → đảo đủ #7, #8, #10–#14. Bí danh `du_an/` S07 sống: trước áp 0 → sau lượt 1 347 → sau đảo #9 90 → sau lượt 2 347
     → sau đảo đủ **90** (26 K2 + 64 K3), dòng nối 0 noi / 6.074 chua_noi; băm bí danh còn hiệu lực `3ca2ee15…` ≠ trước áp
     `e3a7ba67…`.
   - Chiều đỏ không bắt được: mọi ca BN-AC-5 chạy trong một giao dịch (`trongGiaoDich`), nên `decided_at` = `first_seen`.
   - Hướng sửa: nhận bí danh của lượt theo «không có bí danh sống khớp trước lượt áp đầu tiên của DA3» hoặc ghi id bí danh vào
     luật; thêm ca hai giao dịch.
2. **E9 đỏ do thước: phép so đếm thiếu ca «nhiều nút tại K4» của bộ đo S1** — mức vừa (thước, không phải mã hàng).
   - Chỗ: `app/probes/da3-dau-cuoi.test.tsx` ~63–64 chỉ cộng `s1.bong.K4` vào «không khớp».
   - Bản ghi: S07 mã 6367 (vn-hanoi, xã vn-hanoi-viet-hung). S1 xếp «nhiều nút» tại K4 với nút 673 (931 m, khác xã) và nút 676
     (317 m, cùng xã), trùng từ 0,5. DA3 không có K4 (Out of scope) nên ra `khong-khop` — đúng hợp đồng. Bản ghi nhiều nút còn
     lại (mã 5140, tại T, nút 329 và 346) khớp hai phía.
   - Hướng sửa: cộng «nhiều nút tại K4» của S1 vào «không khớp»; đổi số AC-9 («bộ đo: 5.717 + K4 2») cho dữ liệu hiện tại
     (thẻ S07 hôm nay: K2 26, K3 64, T 257) hoặc ghi sổ lý do.
3. Probe E7 chiều đỏ phần 1 chỉ băm `registry_aliases` mà chính probe vừa cấy (hằng đúng, phép so phụ — đúng sổ d-…-74). Thấp.

## Đã kiểm, không thấy lỗi

Trigger `danh_ba_chi_them` (chỉ đặt `retired_at` một lần); luật khớp (chặn cùng tỉnh trước mọi căn cứ, ≥ 2 nút ra
`nhieu-nut`, K1 không bắn vì `mst: null`); nối có sẵn (`cuaHangKhac`, `daoLuat` từ chối luật S08/S09 và luật ngoài DA3); không
migration trong diff; bên đọc Ops (`doc.ts`, `registry-view.tsx`: tập S07/S16, S09 theo DA42, S10 không cộng); mọi probe chỉ
dựng DB `oneinvest_suite_da3_*` và dừng khi URL không phải `oneinvest_suite_*`.

## Ngoài hợp đồng — người quyết ở Gate 2

- **Probe dau-cuoi.sh ghi đè tệp evidence của hồ sơ khi chạy eval**
  Người dùng thấy gì: Mỗi lượt chấm E9 làm đổi `evidence/dau-cuoi.md` và `evidence/the-S07.md` trong cây hồ sơ, kể cả tệp là đầu vào của panel E10, nên cây bẩn sau lượt và băm đầu vào của hội đồng có thể đổi mà không ai chấm lại.
  Căn cứ: `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh` chép hai tệp vào `evidence/` khi nội dung khác; lượt E9 vòng 5 đổi the-S07.md (K2 11→26, T 274→257); phiên chấm giữ bản lượt ngoài git và trả hai tệp về bản cũ.
  file: `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh`
  severity: low
  Đề xuất: known-limits

## Vòng 6 (round 6) — `8f456844a2fb76f237faa72ec431f81db4bb54a3`

Người chấm: M5.chấm-2, làn tay. Soát phần đổi cb5331105 → 8f456844a (bốn tệp: `pipeline/noi-du-an-nguon.mjs`,
`pipeline/tests/noi-du-an-nguon.itest.mjs`, `app/probes/da3-dau-cuoi.test.tsx`, `_acceptance/bang-noi-ma-du-an/probes/dau-cuoi.sh`).

- **Mục 1 vòng 5 (AC-5, 90 bí danh sống sau đảo đủ luật): đã sửa, có chốt máy.** `daoLuat` nay lấy mốc là luật DA3 sớm nhất của
  nguồn thay vì luật đang đảo. Ca mới «dao-du-luat-sau-hai-luot-ap-nghi-het-bi-danh-DA3» áp hai lượt ở hai giao dịch rồi đảo đủ
  luật. Đối chứng: chép `pipeline/noi-du-an-nguon.mjs` của cb5331105 vào một cây tạm tại 8f456844a, chạy ap.sh trên bản chép →
  7 đạt, 1 đỏ đúng ca mới («đảo đủ luật nghỉ bí danh lượt một», còn 1 bí danh sống); log `evidence/cham-r6/doi-chung-ac5-ma-r5.txt`.
  Cây tạm đã gỡ, DB lượt đã xoá.
- **Mục 2 vòng 5 (E9 đỏ do thước): đã sửa.** Phép so cộng ca «nhiều nút tại K4» của bộ đo S1; E9 đạt. Lượt E9 vòng 6 không làm
  đổi `evidence/dau-cuoi.md` hay `evidence/the-S07.md`.
- **Mục 3 vòng 5 (probe E7 chiều đỏ phần 1 băm bí danh vừa cấy):** giữ nguyên, mức thấp, theo sổ d-…-74.
- **E10, hội đồng chấm lại: ba phiếu FAIL** (chi tiết ở evidence-report). Ba yêu cầu của vòng 3 còn mở: #58 chưa giải, chưa có
  luật hay cổng cho căn cứ T gặp nút đã xác minh, #107 và #293 sang K2 nhưng chưa có ghi chú xác minh. `the-S07.md` và
  `e10-cap-noi-S07.md` lệch nhau về số theo căn cứ; theo P3, tệp cặp nối không sinh lại giữa vòng, người quyết ở Cổng Bằng chứng.
- Mục «Ngoài hợp đồng» của vòng 5 giữ nguyên.

## Vòng 7 (round 7) — `52460a60c0b1f8a6399689952f03f3e169396a58`

Người chấm: M5.chấm-2, làn tay. Soát phần đổi 8f456844a → 52460a60c (`pipeline/lib/khop-du-an.mjs`,
`pipeline/scripts/khop-du-an.test.mjs`, hồ sơ).

- **E9 đỏ: bộ đo S1 và phép so chưa nhận ngả `t-xac-minh-thieu-can-cu`.** Thẻ tách S07 T 254 + ngả mới 3, S16 T 1 + ngả mới 1;
  bộ đo S1 đóng băng vẫn đếm T 257 (S07), 2 (S16) và không có ngả mới, nên phép so ở `app/probes/da3-dau-cuoi.test.tsx:100` đỏ.
  Lệch bằng đúng số bản ghi lời sửa chủ ý chuyển sang chờ duyệt, nên đây là thước chưa theo kịp, không phải mã nối sai. AC-9
  (`contract.md:102-107`) và Coverage (`contract.md:119`) cũng chưa khai ngả mới. severity: important. Đề xuất: người làm cho
  bộ đo S1 (hoặc phép so) tính ngả mới như một phần của T đóng băng, khai ngả ở AC-9 và Coverage, rồi chạy lại E9; nếu
  `the-S07.md` không đổi thì E10 mang sang được.
- **Hợp đồng còn số S07 cũ.** `contract.md:105` (K2 11, K3 62, T 274), `:111` (6.074 → 5.727), `:184` (ngưỡng sống «nối thêm S07
  347»), `:194-196`, `decisions.jsonl:62`; số đo nay là K2 26, K3 64, T 254 (344 cặp). Sổ chưa ghi vì sao K2 11 → 26. severity:
  important (ngưỡng sống của hồ sơ). Đề xuất: sửa cùng lượt với mục trên.
- **E10, hội đồng chấm lại trên đầu vào sinh lại cùng DB lượt: ba phiếu PASS, 0 cặp sai** (chi tiết ở evidence-report). Không
  chắc: #58 Palm City (chủ đầu tư lệch, địa chỉ khớp), #114 The Reflection West Lake (địa chỉ khác), #172 The President Park
  (≤ 300 m, nghiêng đúng). Đánh số trong `ghi-chu-xac-minh-e10.md` (#107, #293) là của bản vòng 6, nay là #168, #343; dòng
  định nghĩa ở `e10-cap-noi-S07.md:5-6` chưa nói chốt mới cho nút đã xác minh. severity: low.
- **Quy trình sinh đầu vào E10.** Lần sinh đầu dừng ở bước probe E9 (đỏ) trước khi tạo tệp cặp nối; người chấm sinh lại cả hai tệp
  trên một DB lượt mới, cho bước probe chạy tiếp khi đỏ (thẻ vẫn ghi `the-S07.md`). Nhật ký cả hai lần ở `evidence/cham-r7/`.

Ngoài hợp đồng mới (người quyết ở Gate 2):

- **Thẻ thiếu thông tin để duyệt từng mẫu; danh sách cặp không mang băm của thẻ**
  Người dùng thấy gì: Người duyệt mẫu S07 trên thẻ không thấy địa chỉ, chủ đầu tư hay xã của nút, phải tra từng tên sang danh sách cặp; phía nút S06 (245 cặp) chỉ có tỉnh · xã; không tự kiểm được thẻ và danh sách cùng một lượt
  Căn cứ: phiếu operational-feasibility của hội đồng E10 vòng 7; `evidence/the-S07.md`, `evidence/e10-cap-noi-S07.md`
  file: `pipeline/scripts/noi-du-an-nguon-e10.mjs`
  severity: low
  Đề xuất: known-limits
- **Xã của nút S08 lệch địa chỉ của chính nó; «An Phú, Quận 2» quy về xã An Phú cũ của Thuận An**
  Người dùng thấy gì: Ba nút do S08 đúc (#17, #213, #230) mang xã khác địa chỉ; địa chỉ Quận 2 quy về một xã ở tỉnh cũ khác. Chưa gây cặp nối sai, nhưng K3 và luật quận có thể trượt khi gặp tên trùng
  Căn cứ: phiếu domain-correctness và operational-feasibility của hội đồng E10 vòng 7
  file: `_acceptance/bang-noi-ma-du-an/evidence/e10-cap-noi-S07.md`
  severity: low
  Đề xuất: mở hợp đồng mới

## Vòng 8 (round 8) — `aa5f54f6a2b5bb46f7c8b46daba7711d717bf432`

Người chấm: M5.chấm-2, làn tay. Phần đổi `52460a60c` → `aa5f54f6a`: bộ đo S1 thêm ngả `t_xac_minh`, probe đầu–cuối so ngả ấy, hợp
đồng và hồ sơ áp ghi số 08/12 cạnh số cũ (sổ 84, 85 «Treo»), ghi chú xác minh thêm ba cặp; mã sản phẩm không đổi.

- **Mục 1 vòng 7 (E9 đỏ vì thước): đã sửa.** E9 đạt, mọi ngả hiệu 0; lượt vòng 7 trên thước cũ là chiều đỏ.
- **Mục 2 vòng 7 (hợp đồng còn số S07 cũ): đã ghi số mới cạnh số cũ, chờ Mạnh phê ở «Treo»** (sổ `d-20261208T074658Z-84`,
  `d-20261208T082025Z-85`).
- **Mục 3 vòng 7 (đánh số ghi chú E10 theo bản vòng 6): đã sửa** — ghi chú có mục ba cặp theo số bản vòng 7 (#58, #114, #172) và
  ghi #107 → #168, #293 → #343.
- `evidence/dau-cuoi.md` trên nhánh vẫn là bản lượt cũ (S07 T 257, ô 5.804); bản lượt vòng 8 ở `evidence/cham-r8/dau-cuoi-luot-E9.md`.
  severity: low. Đề xuất: người làm chép bản lượt mới vào `evidence/dau-cuoi.md` khi tiện; không phải đầu vào E10.
- Hai mục «Ngoài hợp đồng» của vòng 7 giữ nguyên.
