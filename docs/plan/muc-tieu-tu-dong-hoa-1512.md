# Bản mục tiêu — tự động hoá đường ống tin (15/12/2026)

**Khung đã chốt; từng việc còn qua Cổng Phạm vi của nó.** Mạnh nêu 15/12 ở phiên «Refactor onehub-invest repo» bốn ý định rời
nhau, giao «Framing → Phân tích → Hoàn thiện cho lộ trình», rồi chốt «Lấy năm vòng» (ROADMAP §3 mục 78). Việc: chưa có mã · tên ngắn «quy hoạch nền dữ liệu». Bản này đứng trên bản phạm vi
`pham-vi-nen-ba-tang-1512.md`: bản phạm vi là phần nền, bản này là kết quả mà nền phục vụ.

**Số ở §2 và §4 là số lúc soạn (15/12).** Số đo sau đó ở §9; hai chỗ lệch nhau thì dùng §9.

**Đích vòng phút đã đổi 24/12:** 10 phút tính tới lúc tin hiện trên cổng và API, thời gian làm giàu báo riêng (ROADMAP §3 mục 83).
Chữ «đã làm giàu» trong đích 10 phút ở bản này là lời 15/12, giữ để tra; chỗ nào lệch thì theo mục 83.

Bốn ý định của Mạnh, viết lại bằng lời của kho:

1. Một bài vừa thu được (ví dụ từ S03) thành tin hoàn chỉnh, đã phân loại và làm giàu, tới người dùng API sau 5–10 phút.
2. Mỗi đêm toàn bộ việc phân loại, nhóm, gộp, xoá được xử lý định kỳ.
3. Việc gắn nhãn tự chạy để cải thiện: các model đọc đối kháng nhau, một model lớn phân xử.
4. Việc thu dữ liệu tự lập lịch định kỳ, theo chuẩn đầu ra đã xác định.

## 1. Khung: năm vòng trên một băng chuyền, và một nấc vặn

Bốn ý định không phải bốn tính năng. Chúng là **các vòng lặp của cùng một băng chuyền, chạy ở các nhịp khác nhau**. Thêm một
vòng thứ năm mà bốn ý kia đều cần: vòng canh.

| Vòng | Nhịp | Câu hỏi nó trả lời | Người nhận |
|---|---|---|---|
| Vòng thu | theo lịch từng nguồn | nguyên liệu có về đúng lúc, đúng khuôn, đủ không | đường ống |
| Vòng phút | từng bài, vài phút | bài mới bao lâu thì thành tin dùng được | người dùng API, người dùng Invest |
| Vòng đêm | mỗi đêm | kho sáng nay đã được đối soát bằng toàn cảnh chưa | người dùng API, người vận hành |
| Vòng học | theo lát nhãn | máy đọc đúng tới đâu, việc nào được tự quyết | Mạnh (ký nấc), người gắn nhãn |
| Vòng canh | liên tục | hỏng ở đâu, ai biết, máy tự dừng gì | người vận hành, giám sát |

**Nấc vặn chung** là thang tự chủ nấc 0–4 đã chốt (ROADMAP §3 mục 61). «Tự động hoá tới đâu» đo bằng một bảng: mỗi loại việc
đang ở nấc nào. Lên nấc là chữ ký của Mạnh cho từng ô; bản này không nâng nấc nào.

**Hai vòng dính nhau, phải nói rõ từ đầu.** Vòng phút chỉ ra được «tin hoàn chỉnh» ở những ô máy đã được tự áp. Ô nào còn phải
qua người duyệt thì không thể xong trong 10 phút. Vậy tốc độ của vòng phút bị chặn bởi vòng học: vòng học nâng được ô nào lên
nấc tự áp thì tin tức thời đầy thêm ô đó.

## 2. Hiện trạng từng vòng

Số lấy từ hồ sơ đo gần nhất của kho. Cơ sở dữ liệu máy thu không mở trên máy soạn bản này, nên **chưa đo lại hôm nay**.

| Vòng | Đã có | Số đo gần nhất | Chỗ hở |
|---|---|---|---|
| Thu | sổ nguồn có nhịp thu từng nguồn; lệnh kiểm độ tươi; báo động khi S03 đứt | S02 khai nhịp 840 giờ thay vì 24 (HT49, chưa mở) | chuẩn đầu ra chưa thành bản máy kiểm (BT3); lịch thu đuôi và bộ thu đuôi S06 đang chờ làn thu (TT5, TT6); lịch chưa hiện trên Ops (TV18) |
| Phút | mốc «tin lên màn trong vài phút» đã giao (thước chốt 24/11: S03 p50 ≤ 15′, p90 ≤ 60′); cloud nhận tin mới trong 1–2′ | 26/11: S03 p50 70′, S06 514′. 05/12: chặng «bảng nạp → thành tin» p50 1,6–3,0′; chặng nạp của làn thu p50 19′, p90 32′ | thước hiện nay **không tính bước model đọc** (lời Mạnh 05/12). Bước đọc chạy ở lượt đêm nên S03 mất 1–3 ngày mới có căn, giá đã làm giàu. Việc đọc liên tục theo lô nhỏ (TT2) chưa mở |
| Đêm | lượt đêm S06; làm giàu hằng đêm; bài chỉ có ảnh tự thành tin theo luật | danh sách giá tốt còn tối đa 217 dòng lặp căn trên 1.680 (số 30/11) | gom bài thành tin hai tầng và đổi giá vẫn là một tin (GT5, GT6) chưa mở; các bước ghi căn chưa chung một khoá (VH7); lượt đêm chưa có sổ lượt chạy (BT5, BT6) |
| Học | hai lần đọc độc lập có trích dẫn; máy chỉ tự ghi khi luật và model trùng nhau; ba model chấm trên cùng tập nhãn vàng; thẻ cài để đo hệ số bắt lỗi | ô «Tự động hoá» trên trang Chất lượng: 0. Tỉ lệ giữ nháp 105 trên 110, chưa tách được «đúng» với «người không thấy lỗi» | nhãn chưa ghi ai lưu, model nào, nấc nào (NB2); chưa có bước phân xử khi hai lần đọc lệch; mới một ô (số phòng ngủ) được đề nghị tự áp (NB3, chưa mở) |
| Canh | S03 đứt thì có người được báo trong 35 phút (đã giao) | 0% lượt chạy tra được bằng truy vấn | lượt chạy chưa nhìn thấy trên Ops (BT6b); job thoát khác 0 khi không có lỗi thật (VH5, chưa mở) |

## 3. Phân tích: năm điều phải chỉnh trong ý định ban đầu

1. **«5–10 phút» chặt hơn thước đang chốt và đo một đoạn dài hơn.** Thước 24/11 là 15 phút, đo tới lúc tin hiện trên Invest và
   bỏ bước model đọc. Ý mới đo tới lúc tin **đã làm giàu** có trên API. Cần một thước mới, không sửa thước cũ.
2. **«Tin hoàn chỉnh» phải có hai lớp.** Lớp tức thời: các ô do luật xác định điền và các ô máy đã được tự áp. Lớp bổ sung: các
   ô còn chờ người duyệt, tới sau và làm tin đổi. API đã có đường «tin đổi» (mốc đối tác tích hợp, pha 2) để chở lớp này.
3. **«Xoá» nên là «rút».** Tin hết hạn hay trùng thì rút khỏi màn và API, không xoá khỏi kho. Xoá dữ liệu cần lời riêng của
   Mạnh và hạn giữ chưa chốt (luật 1). API đã có đường «tin rút».
4. **Hai model đồng ý với nhau chưa phải là đúng.** Model cùng đọc một bài có thể sai cùng chiều. Kho đã có cách chống: lần đọc
   thứ hai dùng model khác họ, model không thấy đáp án của luật, và thẻ cài để đo người lẫn máy bắt được bao nhiêu lỗi. Bước
   phân xử chỉ thay người ở ca thường; người vẫn soát mẫu, và ngưỡng mở là cận dưới Wilson theo từng ô.
5. **Model lớn để phân xử chạm luật 6.** Chữ bài và ảnh hiện chỉ được gửi tới đúng ba model đã chốt 06/11. Dùng một model lớn
   hơn làm trọng tài cần lời riêng của Mạnh, nêu tên model.

## 4. Hoàn thiện: năm mốc kết quả

Mỗi vòng là một mốc có pha. Phần nền của chặng 2 thành pha đầu của vòng mà nó phục vụ. Không mốc nào gắn ngày. Lượt cắt
`nen-ba-tang-1512` đưa vào lộ trình các việc mới có mã `BT`; việc đã có giữ nguyên mốc hiện tại của nó.

**Sửa 17/12 (ROADMAP §3 mục 79):** việc đã có mà năm vòng cần nay dời vào mốc MSD của vòng đó, trừ GT5, GT6 (ở lại MS4) và
PB40, AC5 (đang dở). Các câu «việc đã có, giữ nguyên mốc» ở dưới là hiện trạng lúc cắt 15/12; bản rà:
`ra-sau-moc-msd-1712.md`.

### MSD1 — Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết

Chuẩn đầu ra của một nguồn gồm bốn thứ: **đúng khuôn** (qua bộ kiểm hợp đồng), **tươi** (trong hạn độ tươi của nguồn), **đủ**
(độ phủ so với vũ trụ đã khai của nguồn), **an toàn** (trong nhịp và trần đã duyệt; luật 5, luật 8).

| Pha | Kết quả | Việc |
|---|---|---|
| 1 | Khối thu đứng riêng, hợp đồng thu do máy giữ | BT3, BT4, BT12, BT13, BT13b |
| 2 | Chuẩn đầu ra của từng nguồn có bộ kiểm; người vận hành thấy lịch trên Ops | BT21, TV18, HT49, ZC7 |
| 3 | Lịch thu đuôi tự chạy theo nhịp và trần của nguồn | TT5, TT6 (đang chờ làn thu; job nền mới cần lời riêng) |

Thước: số nguồn đang thu đạt đủ bốn chuẩn trong 7 ngày liền. Hôm nay chưa đo được vì «đúng khuôn» và «đủ» chưa có bộ kiểm.

### MSD2 — Vòng phút: một bài S03 thành tin đã làm giàu trên API trong 10 phút

*Từ 24/12 đích tính tới lúc tin hiện: ROADMAP §3 mục 83.*

| Pha | Kết quả | Việc |
|---|---|---|
| 1 | Có thước «bài vào máy → tin đã làm giàu có trên API», chia theo bốn chặng | BT22, chỉ đọc; nối thước đang có (TT1) |
| 2 | Chế biến chạy khi có snapshot mới, không chờ lịch (S06 trước, rồi S03) | BT7, BT8, BT15 |
| 3 | Bước model đọc chạy liên tục theo lô nhỏ thay cho lượt đêm | TT2, BT9 |
| 4 | Đạt thước | hạ chặng nạp của làn thu; nâng nấc từng ô theo vòng học |

Thước đề nghị: p50 ≤ 10′, p90 ≤ 30′. Ngân sách mỗi chặng để đạt p50:

| Chặng | Số gần nhất | Ngân sách |
|---|---|---|
| Thu và nạp (làn thu) | p50 19′, p90 32′ | 3′ |
| Bảng nạp → thành tin | p50 1,6–3,0′ | 3′ |
| Model đọc, phân loại, làm giàu | ở lượt đêm, 1–3 ngày | 2′ |
| Lên cloud và có trên API | 1–2′ | 2′ |

Hai chặng chặn mốc là chặng nạp của làn thu và bước model đọc. Bước đọc 24/7 ở đỉnh khoảng 800 bài mỗi giờ, 7,2 giây mỗi bài,
cần khoảng hai luồng; tiền model mỗi ngày cần một trần do Mạnh duyệt.

### MSD3 — Vòng đêm: mỗi sáng kho đã được đối soát, có báo cáo và lùi được

| Pha | Kết quả | Việc |
|---|---|---|
| 1 | Lượt đêm tra được: bước nào chạy, bao lâu, hỏng ở đâu | BT5, BT6, VH5 |
| 2 | Gộp và nhóm: bài đăng lại và đổi giá không thành dòng mới | GT5, GT6, VH7 |
| 3 | Rút: tin hết hạn, tin trùng rời màn và API theo luật xác định | BT23 (chờ); nối đường «tin rút» của API |
| 4 | Báo cáo sáng: đêm qua gộp, nhóm, rút bao nhiêu | BT24 (chờ) |

Thước: dòng lặp căn trong danh sách giá tốt (30/11: tối đa 217 trên 1.680); tin quá hạn còn hiện; số đêm trong 7 đêm lượt xong
trước giờ đã định.

### MSD4 — Vòng học: nhãn tự sinh, máy phân xử, người soát mẫu, từng ô lên nấc

| Pha | Kết quả | Việc |
|---|---|---|
| 1 | Mỗi nhãn và mỗi lời gọi model có xuất xứ: ai lưu, model nào, nấc nào, loại việc nào | NB2, NB6, BT9, BT10 |
| 2 | Người gắn nhãn duyệt theo bảng lô, có hệ số bắt lỗi đo bằng thẻ cài | NB5, NB7 |
| 3 | Hai lần đọc lệch nhau thì model phân xử quyết, kèm lý do và trích dẫn; ca phân xử không chắc lên thẻ người | BT25 (chờ lời về model phân xử) |
| 4 | Từng ô lên nấc tự áp khi đạt ngưỡng, mỗi ô một chữ ký | NB3 (ô số phòng ngủ), rồi ô kế |

Thước: tỉ lệ giá trị do máy quyết trên trang Chất lượng (hôm nay 0); cận dưới Wilson của độ đúng theo ô; phút người trên 100
nhãn.

### MSD5 — Vòng canh: hỏng thì có người biết, máy tự dừng phần nguy hiểm và đề xuất bước xử

| Pha | Kết quả | Việc |
|---|---|---|
| 1 | Báo động khi S03 đứt (đã giao) | — |
| 2 | Mọi lượt chạy của mọi nguồn nhìn thấy được; job chỉ đỏ khi có lỗi thật | BT6b, VH3, VH5 |
| 3 | Agent vận hành đọc sổ lượt chạy, chẩn đoán một việc «nguồn ngừng thu», đề xuất bước xử ở nấc 1 | BT20 |

Thước: thời gian từ lúc hỏng tới lúc có người biết, theo nguồn; tỉ lệ báo động giả.

### Ngoài năm mốc

- **MSD6 quyền dùng của nguồn một chỗ** (BT11, BT11b) là điều kiện để vòng phút tự đưa tin ra API mà không ai soát tay từng
  đường. Giữ là mốc nền riêng.
- **BT1 bảng sáu số, BT2 sổ thực thể, BT14 ranh giới được máy giữ** giữ như bản phạm vi.

## 5. Việc mới so với lộ trình

Ngoài phần nền của chặng 2, khung năm vòng thêm năm việc. Hai việc cắt được ngay, ba việc chờ điều kiện:

| Mã | Việc | Thuộc | Trạng thái ở lượt cắt |
|---|---|---|---|
| BT22 | Thước «bài vào máy → tin đã làm giàu trên API» theo bốn chặng | MSD2 pha 1 | cắt; chỉ đọc, làm được ngay |
| BT21 | Chuẩn đầu ra của nguồn thành dữ liệu, có lệnh kiểm bốn ô | MSD1 pha 2 | cắt; đứng trên BT3 |
| BT23 | Rút tin theo luật xác định ở lượt đêm | MSD3 pha 3 | chờ số đo sau GT5, GT6 và lời về luật rút |
| BT24 | Báo cáo sáng của lượt đêm | MSD3 pha 4 | chờ BT6b giao |
| BT25 | Bước phân xử khi hai lần đọc lệch | MSD4 pha 3 | chờ lời về model trọng tài |

Lệnh lùi cả lượt đêm không thành việc riêng: mỗi bước ghi dữ liệu đã phải có cách lùi trong hồ sơ của nó.

## 6. Thứ tự đề nghị

1. **Làm ngay được, chỉ đọc:** thước của MSD2 (BT22), bảng sáu số (BT1), sổ thực thể (BT2).
2. **Đợt đầu, song song trên hai làn:** MSD1 pha 1 (làn thu) và MSD3 pha 1 cùng MSD5 pha 2 (làn sản phẩm, chung ba việc sổ lượt chạy).
3. **Đợt hai:** MSD4 pha 1–2 và MSD2 pha 2. Vòng học đi trước một nhịp vì vòng phút bị nó chặn.
4. **Đợt ba:** MSD2 pha 3–4, MSD3 pha 2–4, MSD4 pha 3–4.

Như bản phạm vi, phần lớn việc chỉ mở sau khi chín việc của ba mốc lõi đang dở khép.

## 7. Việc cần lời riêng của Mạnh, mỗi việc ở cổng của nó

| Việc | Vì sao cần lời |
|---|---|
| Model lớn làm trọng tài nhận chữ bài và ảnh | luật 6: hiện chỉ ba model được nhận |
| Nâng từng ô lên nấc tự áp | luật 7, mục 61: mỗi ô một chữ ký |
| Trần tiền model mỗi ngày cho bước đọc 24/7 | tiền |
| Job nền mới cho lịch thu đuôi và chế biến theo sự kiện | plist mới, đổi cách máy thu chạy |
| Luật rút tin (bao lâu thì coi là hết hạn) | phán xét sản phẩm; không xoá dữ liệu |

## 8. Điều chưa rõ

- **Số hôm nay của vòng phút.** Số gần nhất là 26/11 và 05/12; chưa đo lại sau khi mốc tin nhanh giao.
- **«Tới người dùng API» là kéo hay đẩy.** Hôm nay đối tác kéo tăng dần. Nếu cần đẩy (báo ngay khi có tin) thì là một việc
  riêng, chưa có trên lộ trình.
- **Sức của làn thu.** MSD1 pha 1 và chặng nạp của MSD2 đều ở làn thu.
- **Ngưỡng của từng ô ở vòng học** theo bảng cỡ mẫu của mục 61; bản này không đặt số mới.

## 9. Số đo sau khi cắt lượt (cập nhật 20/12)

BT1 bảng sáu số của nền, BT2 sổ thực thể và BT22 thước vòng phút đã gộp. Hai thước cho số mới:

**Vòng phút**, BT22, DB máy thu, bảy ngày trọn 09–15/12 (`_acceptance/thuoc-vong-phut/evidence/do-that.md`). Mỗi ô là khoảng của
trung vị theo ngày.

| Chặng theo BT22 | p50 | Ngân sách | Số §4 đã dùng |
|---|---|---|---|
| Thu | dưới 1′ | 3′ | chặng nạp p50 19′ (05/12) |
| Nạp và thành tin | 10–11′ | 3′ | thành tin p50 1,6–3,0′ |
| Model đọc | 870–990′ (14,5–16,5 giờ) | 2′ | «1–3 ngày» |
| Lên cloud | 22–45′ | 2′ | 1–2′ |
| **Cả vòng** | **905–1.040′** (15–17 giờ); p90 1.310–1.390′ | đích p50 10′, p90 30′ | chưa đo được |

- BT22 đặt ranh giới chặng khác §4: bước nạp nằm ở chặng hai, không ở chặng một. Không so từng dòng với §4.
- Cả bảy ngày đều vượt đích. Bước model đọc chiếm gần trọn vòng, nên TT2 (đọc liên tục) quyết mốc MSD2.
- Ba chặng còn lại cộng lại khoảng 33–56′, vẫn vượt đích 10′. Làm xong TT2 chưa đủ; chặng lên cloud là chỗ kế tiếp.

**Sáu số của ADR-0020**, BT1, đo lại trên `main` `94f294878` ngày 20/12 bằng `node scripts/ranh-gioi/sau-so.mjs`:

| Số | 15/12 (ADR-0020) | 20/12 (thước BT1) | Đích |
|---|---|---|---|
| Lượt chạy tra được bằng truy vấn | 0% | 0% | 100% |
| Tệp chạy thật gọi model ngoài cửa agent | 4 | 2 | 0 |
| Tệp thu nằm ngoài khối thu | 6 | 6 | 0 |
| Nhập mã thật trái bảng luật | 20 | 20 | 0 |
| Hợp đồng thu có bản máy kiểm và test hai phía | chưa có | chưa có | có |
| Lệnh hằng ngày nối thu với chế biến | 4 | 5 | 0 |

Số thứ hai và thứ sáu đổi vì BT1 định nghĩa lại cách đếm, không phải vì có việc đã làm. Mốc để so trước và sau là
`scripts/ranh-gioi/moc-nen.json`.
