# NG0 — gộp người đăng và người mang số S06

Hàng NG0, đợt `danh-ba-moi-gioi-2811`, mốc MSB, là đầu đường găng NG0 → NG1 → (NG2 ∥ NG3) → NG7. Cổng Đáng: Mạnh 28/11 06:51Z
(ROADMAP §3 mục 66). Hàng dựng trên HD13 (`nguoi-noi-theo-sdt`).

## Đo S1 (DB máy thu, chỉ đọc, 01/12 khoảng 07:52Z)

- Ở S06, `giaiNguoi` sinh hai dòng `parties` cho mỗi tài khoản:
  - người đăng: khoá là bí danh `tai_khoan_nguon`, lấy từ `seller_ref ct:<số>`;
  - người mang số: khoá là bí danh `sdt`, chỉ khi `field_provenance.seller_phone.rule_id = s06-so-tren-tin`.
  Mọi tin S06 đều có tài khoản, nên người mang số không bao giờ có vai. Kết quả: 13.699 người S06 có 0 tin.
- Luật gộp HD13 không phủ cặp này vì hai lý do:
  1. `NGUON_GOP = ["S03","S05"]` (`pipeline/lib/danh-ba-nguoi.mjs:170`): S06 bị loại, vì HD13 viết lúc S06 chưa có SĐT. Lý do này
     phủ 13.709/13.709 cặp.
  2. Công tắc `danh-ba:gop-sdt` chưa từng bật (không có dòng `ops_audit`). Công tắc này là chung cho mọi nguồn.
- Nếu mở luật cho S06:
  - 13.697 cặp là một–một (môi giới, tức người có từ 5 vai: 5.274 cặp);
  - 12 cặp thuộc 2 số dùng chung, một số 4 tài khoản, một số 8 tài khoản. Chúng thành thẻ duyệt (HD17);
  - không tài khoản nào mang hai số.
- Môi giới S06 mang SĐT (đi qua chuỗi gộp): hôm nay 0; 28/11 đếm được 2. Cận trên sau gộp là 5.274.
  - Số «khoảng 5.003» trong câu giao là số cặp có người mang số trong danh bạ ngày 28/11; số đó tăng theo lượt dựng.
  - Người 0 tin: 14.401, sau gộp còn khoảng 704.
- 15 số S06 trùng người của S03. Đây là gộp khác nguồn, ngoài phạm vi (OOS-1 của HD13).

## Cách làm (lối A)

1. Thêm `"S06"` vào `NGUON_GOP`. `capMotMot`, `chonGop` và thẻ nhiều–nhiều (`the-duyet-nguoi.mjs`) dùng chung hằng này, nên cả ba
   tự phủ S06. Người đích của cặp S06 là người đăng (bí danh `tai_khoan_nguon`, có vai). Người mang số gộp vào người đăng.
2. Công tắc gộp theo từng nguồn:
   - dòng `ops_audit` mang `detail.nguon` (mảng mã nguồn) chỉ áp cho các nguồn đó;
   - dòng không có `nguon` (đời HD13) áp cho mọi nguồn như cũ;
   - với từng nguồn, dòng có id lớn nhất trong số dòng áp cho nguồn ấy thắng;
   - `dung-nguoi.mjs --cong-tac-gop bat --nguon S06 --ly-do «…»`.
   Bật S06 không kéo theo gộp S03/S05, vì số đó chưa được đo và chưa ai duyệt.
3. Thẻ duyệt nhiều–nhiều S06 chỉ sinh khi công tắc S06 bật: sau khi PR gộp, lượt dựng đêm không ghi gì mới cho S06 trước lượt áp.
4. Lùi hàng loạt: `dung-nguoi --lui-gop-nguon S06 --ly-do «…»` ghi công tắc tắt S06 rồi tách mọi người còn `merged` mà sự kiện gộp mang
   lý do `sdt-mot-mot S06` (cùng `tachNguoi` của HD13). Người tách ở `split` (trạng thái HD13 đã khai), bí danh và vai không mất.
5. Vết và đường lùi từng người dùng lại của HD13:
   - vết: `parties.status = merged` + `merged_into`, sự kiện `gop` với lý do `sdt-mot-mot S06`;
   - lùi: `--tach <party_key>`;
   - lượt hai gộp 0.
6. Thước:
   - `do-danh-ba-sdt.mjs` (N1) và `scripts/nap-lai-nguoi.mjs` phủ thêm S06;
   - thêm phép đếm độc lập «môi giới mang SĐT qua chuỗi gộp» bằng SQL viết riêng (`probes/dem-doc-lap.sql`).

Không có migration. Cloud không đổi.

## Lối đã loại

- Lối B: không gộp, chép số sang `party_contacts` của người đăng và cho nghỉ người mang số. Lối này trái câu giao («là một Người,
  gộp có vết và đảo được»), cần luật nghỉ cho 13.699 người, và giá gấp 2–3 lần lối A.
- Bật công tắc chung: gộp luôn cặp S03/S05 đang chờ mà chưa đo. Trái luật «đo trước khi build» và trái lời giao chỉ S06.

## Ngoài hàng, ghi để hàng sau biết

- `app/src/lib/ops/people.ts` chỉ đọc bí danh của chính người, không đi theo `merged_into`. Vì vậy ô số trên `/ops/people` chưa
  đổi sau NG0. Việc này của NG1/NG2/NG3; ô «Sẵn sàng gọi» của NG3 đổi từ 2 lên số đo sau NG0.

## Đặc tả UX

Không chạm giao diện.
