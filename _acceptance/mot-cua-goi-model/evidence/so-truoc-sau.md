# So trước và sau — mot-cua-goi-model (AC-10)

Tệp sinh bằng `probes/so-truoc-sau.mjs --kiem`; số đọc từ hai tệp thô cùng thư mục.

## Nháp PL35 (label-nhap-ghep)

Lát `hai-khu-ghep`, 10 bài đầu (`--lam-lai`, câu ghi nháp bị chặn). Trước = `af3d7627c` · sau = `d3a01ede5` · lúc 2026-12-20T19:21:50.150Z.

| | Trước (gọi thẳng) | Sau (qua cửa) |
|---|---|---|
| Lời gọi | 10 | 10 |
| Dạng trả lời | {"object":10} | {"object":10} |
| Dòng ai_calls | 10 (câu ghi của đường ống, bị chặn) | 10 (cửa ghi; ok 10) |
| Model ghi sổ | anthropic/claude-haiku-5.5 | anthropic:claude-haiku-5-5 |
| Đã chi | — | 0.0061 USD |

Ô nháp cùng giá trị trên bài đọc được ở cả hai bản: 28/30 (ngưỡng 80%).

## Bench trích xuất (bench-extraction)

Snapshot `hanoi`. Trước = `af3d7627c` · sau = `d3a01ede5` · lúc 2026-12-20T19:23:24.795Z.

- regex trước: `regex  F1: kind=1.00 priceVnd=0.99 pricePerm2Vnd=1.00 areaM2=0.98 bedrooms=1.00 phuong=0.00 — avg 0.829`
- regex sau: `regex  F1: kind=1.00 priceVnd=0.99 pricePerm2Vnd=1.00 areaM2=0.98 bedrooms=1.00 phuong=0.00 — avg 0.829`
- llm trước: không chạy được (nhánh Ollama, model máy đã gỡ từ MH1)
- llm: qua cửa agent — model anthropic/claude-haiku-5.5, trần 0.05 USD
- llm    F1: kind=1.00 priceVnd=1.00 pricePerm2Vnd=1.00 areaM2=0.82 bedrooms=1.00 phuong=0.00 — avg 0.804
- llm lỗi gọi: 0/10 · cửa đã chi 0.0013 USD
- dòng ai_calls của lượt llm: 10

