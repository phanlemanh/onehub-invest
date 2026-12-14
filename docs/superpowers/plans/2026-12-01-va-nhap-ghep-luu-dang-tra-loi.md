# Kế hoạch — va-nhap-ghep-luu-dang-tra-loi

Hồ sơ `_acceptance/va-nhap-ghep-luu-dang-tra-loi/` (T2, làn V 01/12). Design:
`docs/superpowers/specs/2026-12-01-va-nhap-ghep-luu-dang-tra-loi-design.md`. Mọi task phụ thuộc nhau (cùng tệp mã, bằng chứng đòi
mã đã commit) → chạy tuần tự, `independent: false`.

| # | Task | Tệp | Kiểm từng task | Phục vụ |
|---|---|---|---|---|
| 1 | Trần `MAX_TOKEN_RA` hai đường, `dangTraLoi` bảy dạng, `LoiDang`, siêu dữ liệu `META`, sổ `ai_calls` (`ghiAiCall`), `dongDang`, cờ `--ghi-dang` + dòng đầu xuất xứ | `pipeline/label-nhap-ghep.mjs` | `node --test pipeline/scripts/label-nhap-ghep-dang.test.mjs` | E1–E5 |
| 2 | Test hàm + chiều đỏ (phá thử: `--thu` ghi sổ, đảo ưu tiên dạng, trần 600, chữ ở dòng object) | `pipeline/scripts/label-nhap-ghep-dang.test.mjs` | lệnh của task 1, bốn lần phá đều đỏ | E1–E6 |
| 3 | Thước chẩn đoán `--tom` / `--dem` / `--kiem` | `pipeline/scripts/label-nhap-ghep-chan-doan.mjs` | ca VNG-AC-6 trong task 2 | E6 |
| 4 | Itest bảng `ai_calls` thật (052 trên lược đồ tạm) + đối chứng bảng thiếu | `pipeline/scripts/label-nhap-ghep-ai-calls.itest.mjs` | DB thử trống: xanh; phá tên cột: đỏ 42703 | E4b |
| 5 | Test cũ ghim trần: đổi đúng một dòng `max_tokens, 600` → `MAX_TOKEN_RA` | `pipeline/scripts/goi-thang-anthropic.test.mjs` | `node --test` tệp xanh; E8 | E8 |
| 6 | Khoá lệnh hồ sơ + tệp test mới vào nửa nhẹ | `_acceptance/config.yaml`, `pipeline/test-nua.json` | `scripts/chia-nua.test.mjs` | E1–E8 |
| 7 | Bằng chứng: lệnh đã vá `--thu --ghi-dang` trên DB máy thu (chỉ đọc), tóm không chữ, bảng trước/sau | `_acceptance/…/evidence/` | `label-nhap-ghep-chan-doan.mjs --kiem` | E6 |
| 8 | Điền số chạy thử + chi phí vào lời áp | `_acceptance/…/ap.md` | E7 | E7 |

Task 5, 6 chạm tệp ngoài vùng ghi danh — chờ GS cho khai vùng (đã hỏi 01/12).
