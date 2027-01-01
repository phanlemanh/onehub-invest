# HT128 nâng kit 3.12.0 — thiết kế (01/01/2027)

## Vì sao

HT79 nâng kit 3.11.0 đã ký hai lần nhưng chưa nâng được máy thật: lượt 23/12 dừng rồi lùi, bản vá (PR 848) chờ lượt nâng lại. Ngày 31/12 kho kit phát hành 3.12.0, nên
điều kiện «kho kit còn ở 3.11.0» của HT79 không còn đạt. Mạnh 01/01: «Đồng ý nâng thẳng kit 3.12.0, hỏng thì lùi 3.10.0».

## Đổi gì

| Chỗ | Đổi | So với HT79 | Đo bằng |
|---|---|---|---|
| `.claude/settings.json` | `ref` v3.11.0 → v3.12.0 | đổi số | AC-1 |
| Lớp chép CI (34 tệp) | không đổi tệp nào, chỉ so với thẻ mới | đổi thẻ | AC-2 |
| Phán quyết của lưới | không đổi | giữ nguyên | AC-3 |
| `_acceptance/config.yaml`, workflow, hồ sơ khác | không chạm | giữ nguyên | AC-4 |
| Script ghi cứng số bản | ba tệp sang 3.12.0 | bắt cả 3.10.0 lẫn 3.11.0 | AC-5 |
| Gói trên hai máy | `may/kit-may.py`: sao lưu, nâng, kiểm, lùi | nâng được từ chợ đang ở 3.11.0; lùi dọn cả hai bản | AC-6 |
| Thứ tự làm trong khoảng ngừng | tài liệu bước | thêm tắt và bật lại tự gộp | AC-7 |
| Khởi lại bộ phát lịch của đợt | đường tránh lỗi vòng nạp của kit | mới | AC-8 |

## Quyết định chính

1. **Hồ sơ mới, không sửa HT79.** Năm tiêu chí đổi chữ thì đằng nào cũng phải duyệt và ký lại. HT79 giữ nguyên làm lịch sử, nhánh PR 848 giữ làm nguồn.
2. **Nâng theo thẻ, không theo đầu nhánh.** Công cụ cũ chỉ tự đưa chợ lên khi chợ ở 3.10.0, mà chợ Mac mini đang ở v3.11.0, nên đổi số không là nó nâng nhầm ra 3.11.0 rồi
   dừng. Công cụ mới luôn đưa chợ về đúng thẻ v3.12.0 trước khi cài, kể cả khi kho kit đã có bản cao hơn. So bằng commit, vì đầu nhánh kho kit có thể có mã mới mà chưa tăng số. Lượt diễn với `claude` thật còn cho thấy lệnh
   cài cứ 20–50 giây lại tự kéo chợ về thẻ cũ, nên công cụ đưa chợ về trước từng lần cài và làm lại khi bản ra thấp hơn.
3. **Để nguyên 3.11.0 trong bộ đệm khi nâng, dời nó khi lùi.** Bộ dò lấy bản cao nhất: nâng thì 3.12.0 thắng, lùi thì còn 3.11.0 là chưa lùi.
4. **Phép đo lấy gói từ thẻ của kho kit, không từ bộ đệm.** Đặt 3.12.0 vào bộ đệm trước khoảng ngừng là đổi bản mà bộ dò chọn cho lượt đang chạy.
5. **Tắt tự gộp trước khi dừng bộ phát lịch.** Nhịp đầu của nó nạp `gop.mjs`, tệp này lại chờ chính nó; có hàng đã ký chưa gộp, hay còn mục chờ bấm gộp, là tiến trình thoát mã 13.
   Tắt tự gộp chặn lối thứ nhất, cất mục chờ chặn lối thứ hai; cả hai được trả lại sau một nhịp. Không tự vá kit.
6. **E8 chạy lệnh rút nguyên văn từ tài liệu.** Người sửa tài liệu mà đảo thứ tự hay bỏ một cờ thì phép đo đỏ.
