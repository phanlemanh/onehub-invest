-- lui-192.sql — lùi luật ngừng rao của 085 và 192: không nguồn nào có ngưỡng, nên lượt trang-thai-chao.mjs kế rút mọi phát biểu của luật
-- và tin về trạng thái theo bằng chứng khác. Không đụng bảng hay dòng nào. Chạy tay, rồi chạy trang-thai-chao.mjs và xep-hang-gia.mjs.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE FUNCTION ngung_rao_sau_ngay(p_source text)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT NULL::integer
$$;

COMMIT;
