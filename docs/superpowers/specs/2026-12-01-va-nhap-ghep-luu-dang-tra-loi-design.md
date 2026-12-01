# Vá nháp ghép PL35: lưu dạng trả lời của model, ghi sổ cuộc gọi, sửa gốc lỗi «không phải object JSON»

Hàng `va-nhap-ghep-luu-dang-tra-loi`, dãy U1 đợt dot0, chủ mã PL35. Sinh từ việc phụ P4-208 (18/11): `pipeline/label-nhap-ghep.mjs`
nháp nhãn toà · trục · căn cho lát `hai-khu-ghep` thì 117/345 lời gọi hỏng với cùng một câu «trả lời của model không phải object
JSON» (tầng op1-truc 66/75). Lệnh không lưu trả lời, không ghi `ai_calls`, nên không ai biết vì sao.

## Hiện trạng đo được (DB máy thu, 01/12, chỉ đọc)

| Lát | Thẻ | Chưa nháp | Chưa nháp, không trùng | Có nhãn người |
|---|---|---|---|---|
| hai-khu-ghep | 375 | 143 | 117 | 0 |

`ai_calls` không có dòng `viec = 'label-nhap-ghep'` nào: 117 lần hỏng ngày 18/11 không để lại dấu.

## Chẩn đoán (đo trước khi dựng)

Gọi đúng tác tử anthropic của lệnh (`tacTuAnthropic`, model mặc định Haiku 5.5) trên thẻ chưa nháp của lát, chế độ `--thu`, kết
nối DB chỉ đọc, bọc client để giữ trả lời thô (tệp ở scratchpad máy thu, không vào kho):

- **Trần 600 (mã hiện tại), 5 thẻ đầu:** 4/5 lời gọi hỏng, cả 4 có `stop_reason = max_tokens`, `output_tokens = 600`. Khối nội
  dung là `thinking` (một ca chỉ có `thinking`, không có `text`), phần `text` là JSON viết dở (`{"building":{"v":"PR5","trich`).
  Một lời gọi đạt: 548 token ra, gần chạm trần.
- **Gốc:** Haiku 5.5 bật thinking thích nghi mặc định, và `max_tokens` tính cả token thinking. Trần 600 đặt khi chưa tính
  thinking; thinking ăn gần hết trần nên JSON bị cắt. Giả thuyết «trả mảng khi nhiều căn» (P4, 18/11) không đúng: không ca nào
  là mảng.
- **Trần 8000, cả 117 thẻ (phép thử của phiên):** 116/117 đọc được, `stop_reason = end_turn` cả 117. Token ra p50 715, p95
  1.040, lớn nhất 1.281 — trung vị đã vượt trần 600 cũ, nên với trần cũ phần lớn lời gọi phải hỏng. Ca còn lại là bài chỉ có
  đường dẫn ảnh: model trả lời bằng chữ xin dán nội dung (dạng `khong-ngoac`) — đúng hành vi, không phải lỗi trần.
- **Chi phí đo được:** 117 lời gọi = 362.946 token vào + 82.795 token ra ≈ 0,08 USD (Haiku 5.5, 0,10 / 0,50 USD mỗi triệu).
  Trần 8000 là trần, không phải mức tiêu: chi phí theo token ra thật.
- Số của bằng chứng (`evidence/chan-doan.md`): cột «Trước» là phép thử trần 600 của phiên trên đủ 117 thẻ, xếp dạng bằng
  `dangTraLoi` của lệnh (`label-nhap-ghep-chan-doan.mjs --tom`); cột «Sau» lấy bằng chính lệnh đã vá, `--thu --ghi-dang`, và chỉ
  cột này có thước máy (AC-6).

## Phương án

1. **Sửa gốc: trần token ra 8000 cho cả hai đường** (anthropic, gateway) — hằng `MAX_TOKEN_RA` xuất khẩu, bằng đúng
   `MAX_TOKEN_RA` của đọc gộp S03 (`agent/src/enrich/doc-gop-s03/doc.ts`), giữ thinking mặc định như đường đó. Loại: tắt
   thinking (`{type:"disabled"}` — Haiku 5.5 nhận ở effort ≤ high) vì skill claude-api khuyên giữ thinking và hạ effort thay vì
   tắt, và đường đọc gộp S03 đã chọn giữ thinking; tắt là đổi chất lượng nháp mà chưa đo. Không stream: 8000 vẫn dưới mức SDK
   đòi stream.
2. **Phân loại dạng trả lời** — hàm thuần `dangTraLoi({ text, stop })` trả đúng một trong bảy dạng, theo thứ tự ưu tiên:
   `tu-choi` (stop `refusal`/`content_filter`) · `object` (đọc được object JSON) · `cat-max-tokens` (stop `max_tokens`/`length`) ·
   `rong` (không có chữ) · `mang` (JSON là mảng) · `khong-ngoac` (không có `{`) · `json-hong` (còn lại). Lỗi đọc mang dạng:
   «trả lời của model không phải object JSON (dạng: cat-max-tokens)» — câu đầu giữ nguyên để test cũ và người đọc log quen.
3. **Lưu dạng trả lời mỗi lời gọi** — tác tử gắn siêu dữ liệu (model, stop, token vào/ra, số ký tự, dạng) lên kết quả và lên lỗi
   (khoá Symbol, không đổi hợp đồng trả về object của tác tử giả trong test cũ). `nhapLat` đếm theo dạng (`kq.dang`), in một dòng
   «dạng trả lời: object N · cat-max-tokens M · …». Cờ mới `--ghi-dang <tệp.jsonl>`: mỗi lời gọi một dòng (item_id, tầng không cần,
   dạng, stop, token, số ký tự; khi dạng khác `object` kèm 160 ký tự đầu và cuối của chữ trả lời để người chẩn đoán đọc). Tệp
   chỉ ghi khi người gọi đưa đường; không mặc định ghi đâu.
4. **Sổ cuộc gọi `ai_calls`** (052) — mỗi lời gọi một dòng: `khach='pipeline'`, `viec='label-nhap-ghep'`, model, token, độ trễ,
   `ok`, `loi` = `dang:<dạng>` hoặc tên lớp lỗi (`het-tien`, `khoa`, `goi`) — không chép chữ bài, prompt hay đầu ra (luật của
   052), `trace = <lát>/<item_id>`. `--thu` không ghi `ai_calls` (lời hứa «--thu: gọi, in, không ghi» giữ nguyên). Bảng thiếu
   (DB chưa áp 052) hay câu ghi lỗi: in một dòng `JOB WARN [label-nhap-ghep] ai_calls: …` một lần, tắt ghi sổ, lát chạy tiếp —
   sổ là telemetry, không được làm hỏng lát.

Tầng op1-truc và các tầng khác không đổi luật nháp (câu trích phải có trong chữ bài, bài có nhãn người không đổi draft).

## Lượt áp sau gộp (lời áp đi cùng chữ ký Cổng Bằng chứng)

Chạy lệnh đã vá trên DB máy thu, từ `main`, để điền nháp cho 117 thẻ còn trống của `hai-khu-ghep` và để lại 117 dòng
`ai_calls`. Đủ năm thứ ở `_acceptance/va-nhap-ghep-luu-dang-tra-loi/ap.md`: lệnh áp · số chạy thử (lượt `--thu` của S3) · sao lưu
trước (chép `item_id, draft` của lát ra CSV) · cách lùi (đặt lại `draft = NULL` đúng các thẻ trong danh sách trống trước áp, trừ
thẻ đã có nhãn người) · lệnh kiểm sau. Chi phí: khoảng 117 lời gọi Haiku 5.5, đo ở lượt thử.

Số trên màn đổi: `/ops/labels` lát hai-khu-ghep, thẻ có nháp 232/349 → ≥ 340/349 (ngưỡng ở AC-7).

## Ngoài phạm vi

- `--lam-lai` cho các ô toà còn rỗng (46 thẻ gp-toa thiếu bí danh) — việc danh bạ, không phải lỗi gọi.
- Đổi model, đổi prompt, tắt thinking hay hạ effort — chưa có số đo chất lượng nháp; trần mới là sửa tối thiểu.
- Các lệnh gọi model khác thiếu sổ `ai_calls` (ngoài `label-nhap-ghep`).

## Bảng phủ ca

| Chiều | Giá trị | Số trong ô (DB máy thu / đo thử) | Ai đọc đầu ra phía sau |
|---|---|---|---|
| Dạng trả lời | 7 dạng | đo thử trần 600: cat-max-tokens 4/5, object 1/5 | người chẩn đoán (dòng in, tệp `--ghi-dang`), `ai_calls.loi` |
| Đường gọi | anthropic · gateway | cấu hình hiện tại: anthropic trước, gateway lùi | cả hai cùng trần, cùng phân loại |
| Chế độ | ghi · `--thu` | lượt áp: ghi; chẩn đoán: `--thu` | `--thu` không ghi `ai_calls` lẫn draft |
| Bảng `ai_calls` | có · thiếu | DB máy thu có 052 | `push-ops-facts` khối `aiCalls` (đếm theo `viec`) |
| Tầng của lát | 5 tầng | thiếu nháp 117 (op1-truc nặng nhất) | màn `/ops/labels` (người gắn) |
