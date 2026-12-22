-- lui/177_party_aliases.sql — lùi 177_party_aliases.sql (NG5 danh-ba-nguoi-len-cloud). Chạy được trên DB máy thu hay DB thử.
-- View không giữ dữ liệu: bỏ view không mất dòng nào; registry_aliases giữ nguyên.
-- Trước khi lùi trên máy thu: sync-cloud phải đã bỏ party_aliases khỏi FILL, hoặc chấp nhận lượt sync in dòng «bỏ qua … áp 177».
DROP VIEW IF EXISTS party_aliases;
