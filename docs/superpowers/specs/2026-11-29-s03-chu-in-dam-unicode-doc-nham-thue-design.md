# PL46 — Bài S03 viết chữ kiểu Unicode đọc nhầm loại và giá (`s03-chu-in-dam-unicode-doc-nham-thue`)

## Vấn đề

Môi giới S03 hay viết tiêu đề bằng chữ in đậm Unicode (khối Mathematical Alphanumeric, U+1D400–U+1D7FF): «𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 …
2,15 𝐭𝐲̉», «𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ … 𝐆𝐢𝐚́ 6tr5». Mắt người đọc như chữ thường; regex của `parsePost`, `laYeuCau`, `suyLoai` thì không
khớp, vì «𝐁» không phải «B». Có ba hậu quả:

1. **Bài bán thành tin thuê.** Không khớp «bán», «tỷ», nên giá «2,15» đọc thành 2–9 triệu và bài thành tin thuê giá vài
   triệu. PL44 (Treo-9, `d-20261128T172059Z-19`) bắt gặp ca này: bài thuê thật ORIGAMI 5,5 tr/tháng nay chung một tin với 6
   bài bán Rainbow in đậm.
2. **Bài thuê rơi.** Không khớp «cho thuê» và đơn vị, nên bài không ra loại cũng không ra giá, và không thành tin.
3. **Câu tìm không được nhận là Yêu cầu.** «𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / 8TR» qua mặt `laYeuCau`.

Hàng `doc-so-m2-bi-sot` (05/11) đã đưa riêng khâu diện tích qua NFKC và ghi rõ trong mã: «Chỉ diện tích đi qua NFKC: đổi
giá kéo theo thước giá và gom tin, việc riêng.» (`pipeline/transform-zalo.mjs`, `parsePost`). PL46 là việc riêng ấy.

## Bảng phủ ca (DB máy thu 29/11 ~04:45Z, chỉ đọc; luật trên `origin/main` ab58833a6)

Lệnh đo S1: `node _acceptance/s03-chu-in-dam-unicode-doc-nham-thue/probes/dem-s1.mjs` (chỉ đọc; thước S4 là `pipeline/scripts/do-chu-in-dam.mjs --kiem`, viết ở S3). Bài = post mới nhất
của mỗi `post_id` qua `loadStgPosts` (đã gạt post thử). Tin = `sale_offers` S03 (10.031 dòng).

**Theo họ kiểu chữ** (một bài có thể mang nhiều họ):

| Họ kiểu chữ | Bài | Ai đọc phía sau |
|---|---|---|
| Đậm có chân U+1D400–1D433 | 1.533 | transform S03 → `sale_offers`, Yêu cầu, xếp hạng giá (420), cổng Invest |
| Chữ số đậm U+1D7CE–1D7FF | 1.174 | như trên, thêm SĐT người bán («Xem số») |
| Đậm không chân U+1D5A0–1D66F | 127 | như trên |
| Nghiêng U+1D434–1D49B | 93 | như trên |
| Chữ viết, fraktur, nét kép | 8 | như trên |
| Toàn khổ U+FF01–FF5E | 3 | như trên |
| **Tổng bài có chữ kiểu** | **1.565** / 277.784 | |

**Theo nhánh, đọc chữ gốc → đọc NFKC** (`parsePost`, `laYeuCau` của main):

| Ô | Bài | Chữ khác nhau | Kết quả NFKC | Giữ? |
|---|---|---|---|---|
| A. Ngoài tin, gốc không ra gì → NFKC ra thuê, không phải câu tìm | 473 | ~68 | thành tin thuê (ước ~60–70 khoá gom) | giữ, thu lại tin rơi |
| B. Ngoài tin, gốc không ra gì → NFKC ra bán | 72 | ~27 | thành tin bán (ước ~20–25 khoá) | giữ |
| C. Ngoài tin → NFKC là câu tìm (`laYeuCau` 31 → 307 trên toàn tập kiểu chữ) | 304 | ~70 | Yêu cầu, không thành tin | giữ, đúng PL42 |
| D. Tin thuê sống mà mọi bài là bài bán in đậm (giá NFKC ≥ 1 tỷ) | 7 tin · 25 bài | — | sang tin bán giá tỷ | giữ (ô đo chính) |
| E. Tin thuê sống còn lại có bài kiểu chữ | 31 tin | — | giữ thuê | giữ |
| F. Tin bán sống có bài kiểu chữ | 38 tin (1 đổi giá) | — | giữ bán | giữ |
| G. Trong tin → NFKC là câu tìm | 3 bài | — | rời tin, thành Yêu cầu | giữ |
| H. Còn lại không ra loại cả hai phía | ~190 | — | không đổi | ngoài phạm vi: không có tín hiệu BĐS |

Các trường đổi trên tập kiểu chữ: giá 890 bài · PN 951 · SĐT 565 · loại 558 · diện tích 1 (khâu diện tích đã NFKC từ 05/11).
Ước khoá gom mới của A + B: **89** (khoá xấp xỉ = loại · giá · DT · PN · người đăng). Số thật đo ở S4 bằng thước hai lượt.

**Đo lại 30/11 trên luật PL43 + PL44** (nhánh đã gộp main c308f1276; `probes/dem-s1.mjs`, DB máy thu chỉ đọc, sau lượt nhanh
00:00Z chạy luật PL43): 1.609 / 284.494 bài có chữ kiểu (1.606 toán học, 3 toàn khổ); ô A 473 → 490 (+3,6%) · ô B 72 → 77 ·
ô D 7 tin (không đổi) · ô E 31 tin · ô F 38 tin (1 đổi giá) — không đổi; lệch loại 578, lệch giá 916 bài; tin S03 sống 10.313.
Không ô nào lệch quá 30% so với S1, nên ngưỡng AC-7 giữ nguyên. Probe không tách ô C, G: thước S4 đo.

**Đối chứng — bài không có chữ kiểu** (276.219 bài): NFKC đổi chữ của 30.749 bài («²» → «2» 29.129, «‼» → «!!» 8.725,
«⁉», nbsp, «…» → «...»), nhưng kết quả `parsePost` chỉ đổi ở **5 bài**, cả 5 đều là một bài đăng danh sách đường dẫn của
đại lý (giá 50 → 100 triệu, không phải tin rao). Các trường loại, DT, PN, SĐT đổi ở 0 bài.

Ô bỏ (ngoài phạm vi, vì):
- Tiêu chí của Yêu cầu (`pipeline/lib/yeu-cau.mjs` đọc ngân sách, loại hình trên `post.text`): bài tìm in đậm thành Yêu cầu
  nhưng ngân sách có thể trống. Tệp nằm ngoài vùng của hàng, nên ghi thành Hỏi-2.
- Đường đọc ảnh (`vlm-anh.mjs`), `eval-classify.mjs`, transform S05 (`transform-fb.mjs`) cũng gọi `parsePost`: giữ nguyên,
  theo tiền lệ khoanh luật của PL43 (`d-20261128T024943Z-19`). S05 ít chữ kiểu và chưa đo.
- Ô H: chữ kiểu không mang giá hay loại, NFKC không đổi gì.

## Thiết kế

1. **Một chữ đọc cho mỗi bài ở transform S03.** Trong `runTransformZalo`, sau `loadStgPosts`, mỗi bài có thêm
   `chuDoc = (p.text ?? "").normalize("NFKC")`. Mọi hàm DIỄN GIẢI chữ ở transform đọc `chuDoc`: `parse`, `docLoaiHinh`,
   `suyLoai`, `chinhLoaiThueTy`, `ganPhuongS03`, luật Yêu cầu, đọc tầng. Chữ lưu (`stg_zalo_posts.text`, chữ hiển thị,
   ảnh chứng) KHÔNG đổi.
2. **Khoá gom giữ chữ gốc.** `repostKey` khi rơi vào nhánh `text:normText(post.text)` vẫn băm chữ gốc, nên `offer_id` của
   mọi tin hiện có không đổi chỉ vì NFKC. Tin chỉ đổi `offer_id` khi trường đọc được đổi thật (ô A, B, D, G).
3. **Mặc định của `parsePost` giữ nguyên.** Hàm vẫn nhận chữ gốc khi được gọi ở chỗ khác (S05, ảnh, eval, Yêu cầu). Khoanh ở
   transform S03, cùng khuôn PL43.
4. **Nhánh bài trên `/ops/data-flow`** (`pipeline/lib/nhanh-bai-s03.mjs`) đang tính nhánh bằng chính hàm của transform. Nếu
   Hỏi-1 được duyệt: bọc NFKC ở đầu tệp, giữ nguyên văn dòng quyết nhánh (đột biến DF6-AC-1 của app ghim dòng ấy). Nếu
   không: ô nhánh của 1.565 bài kiểu chữ lệch transform, ghi Known limits.
5. **Thước hai lượt** `pipeline/scripts/do-chu-in-dam.mjs --kiem`: chạy transform hai lượt (chữ gốc và NFKC) trên bản chép
   DB máy thu (`db/db-thu.sh`), in các ô và kiểm ngưỡng. Cùng khuôn với `do-tin-roi-oan.mjs` của PL43.
6. **Xếp chồng.** PL43 và PL44 đều sửa `transform-zalo.mjs` và đang đứng trước trong hàng gộp. S3 của PL46 bắt đầu trên main
   đã có PL44; chưa có thì gộp main vào nhánh trước S3, rồi đo lại bảng phủ ca bằng luật PL43 + PL44.

## Ô trên màn đổi và lệnh đo

| Ô | Từ (29/11, luật main) | Tới | Lệnh |
|---|---|---|---|
| Tin thuê S03 sống mà mọi bài là bài bán chữ kiểu (giá NFKC ≥ 1 tỷ) | 7 | 0 | probe S1 dòng «thue-ma-bai-ban»; S4: thước hai lượt |
| Tin S03 sống | 10.031 | tăng khoảng 80–90 (ô A + B), sai lệch đo lại ở S4 | thước hai lượt |
| Bài S03 kiểu chữ là Yêu cầu | 31 | ~307 | thước hai lượt |
| Tin rò của thước PL42 (`do-yeu-cau-lot-tin.mjs`) | đo ở S4 | không tăng | thước PL42 |

Tin S03 TĂNG là thu lại tin rơi (ô A, B), không phải tin rò: mỗi khoá mới đi kèm mẫu soi ở thước.

## Đường áp

Không có lượt áp riêng: lượt `zalo-import-daily.sh` kế tiếp sau gộp đưa luật vào hiệu lực, như PL42, PL43, PL44; không DDL.
Năm thứ cho chữ ký Cổng Bằng chứng (điền đủ ở S4, theo khuôn PL44): lệnh áp (lượt `zalo-import-daily.sh` từ `main`) · số chạy
thử (thước hai lượt trên bản chép) · sao lưu trước · cách lùi (hoàn commit; lượt transform kế dựng lại `sale_offers` từ `stg_*`
bất biến) · lệnh kiểm sau (`do-chu-in-dam.mjs` trên DB máy thu, so với số chạy thử).

## Lựa chọn đã loại

- **NFKC ngay trong `parsePost`**: đổi luôn S05, đường ảnh, eval-classify, Yêu cầu, những chỗ chưa đo. PL43 đã chọn khoanh
  về transform S03 vì đúng lý do này.
- **Bảng ánh xạ riêng cho khối Mathematical Alphanumeric**: phải tự giữ bảng. NFKC là chuẩn Unicode, đã dùng ở khâu diện
  tích, và đối chứng chỉ đổi 5 bài thường.
- **NFKC cả chữ lưu**: đổi chữ gốc nguyên văn, phạm luật snapshot và chữ bài bất biến.
