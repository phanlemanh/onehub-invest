# AC-8 sau vòng 3 — bảng vế × phép đo cho bản sửa P1 (DA14b)

Phát hiện P1 của soát vòng 3 (M5.CG12, commit bằng chứng e0673b9f3): từ lúc mã DA14b vào main tới lúc áp 146, và sau khi lùi, DO1 chạy
mỗi giờ với cờ `core.area_id` theo luật phường trong khi DB còn thân 056, nên ngày áp các dòng B1→B0 mang lý do «khac».

Cách sửa: **đổi mã, không đổi thứ tự áp trong hồ sơ áp.** CORE_SQL (`pipeline/do-hang-ngay.mjs`) đọc độ biến động của
`offer_core_complete(text,text,numeric,numeric,text)` trong DB: `STABLE` (146) → luật phường; `IMMUTABLE` (thân 056 — chưa áp, hay
đã lùi bằng `146-lui.sql`) → luật cũ. Lời tiêu chí AC-8 không đổi. README hồ sơ áp ghi thêm hai khoảng «từ lúc gộp tới lúc áp» và
«lùi trọn».

| Vế | Tình huống | Phép đo | Cấy thì | Sửa thì |
|---|---|---|---|---|
| Mã mới, DB còn thân 056 (chưa áp 146) | lượt DO1 mỗi giờ giữa gộp và áp | ca `DA14B-AC-8 CORE_SQL của DO1 theo luật đang có trong DB` — trong giao dịch nạp `146-lui.sql` rồi `donViHienTai` | đột biến `core-luat-moi-co-dinh` (luật phường bất kể DB): `b1-tinh` ra false → ca đỏ | `b1-tinh` true, `b1-phuong` true (luật cũ, khớp bậc thân 056) |
| Mã mới, DB đã lùi về thân 056 | sau bước 4 của README | cùng ca trên (tệp lùi chính là trạng thái sau lùi) | như trên | như trên |
| Mã mới, DB đã áp 146 | sau áp | cùng ca, nửa sau ngoài giao dịch; và ca `DA14B-AC-4 CORE_SQL của DO1` | đột biến `core-luat-cu`: `b1-tinh` true → ca AC-4 đỏ | `b1-tinh` false, `b1-phuong` true |
| DB máy thu thật | lượt E6 dưới s4 | `probes/may-thu.mjs --chay-thu` đo câu DO1 thật ở cả hai thân | — | số ghi ở `ap-may-thu/so-chay-thu.md` |

Tự soát bằng tác tử ngữ cảnh mới: xem dòng sổ `decisions.jsonl` sau mốc 16:08Z ngày 04/12.
