---
slug: s06-duoi-toi-invest-trong-nhip
at: 2026-12-02T23:08:05Z
verdict: findings
p0: 1
p1: 4
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | so | Dòng sổ «tin hiện trước, ảnh có sau» ghi máy quyết trong khi bước ảnh thu hẹp được | Mạnh ký mà không biết tin mới thiếu ảnh tới lượt sau | Thành câu hỏi của người | human-gate1: thành Hỏi-2, dòng sổ mới thay dòng cũ |
| P1 | contract | Lệnh đo ra 0 cả khi lượt nhỏ chưa chạy | Đo ngay sau lượt đầy đủ ra 0, hàng bị tính xong | Đòi mẫu tin đuôi, khung giờ, p90 | fixed: AC-10, E10, E11 đòi 20 tin, cách lượt đầy đủ 1 giờ, p90 ≤ 10 phút, thiếu mẫu thì thoát khác 0 |
| P1 | contract | Tin không mã tài khoản mà có số riêng bị bộ lọc tài khoản bỏ sót | Lượt nhỏ để trống số, lượt đầy đủ ghi số | Ca thứ 11 và chiều đỏ | fixed: design §2, AC-2, E2; đếm máy thu 0 tin loại này, nên là ca cấy |
| P1 | design | Tin cũ đổi giá nhưng hạng giá chưa tính lại | Giá mới cạnh nhãn «Giá tốt» cũ | Không lấy tin đổi giá | fixed: bỏ khỏi phạm vi, AC-1 giữ nguyên tin đã có |
| P1 | design | Vế «đổi ngày» không xảy ra vì bộ nạp không cập nhật list_time và bộ thu đuôi bỏ tin đã có | Mạnh chọn điều không có tác dụng | Bỏ vế ấy | fixed: bỏ câu hỏi cũ, dòng sổ mới thay |
