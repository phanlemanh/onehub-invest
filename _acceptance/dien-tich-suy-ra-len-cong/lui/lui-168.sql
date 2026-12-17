-- lui-168.sql — GC3: bỏ chỉ mục theo bài của silver_labels. View offer_area_band vẫn đúng, chỉ chậm lại như trước 168.
DROP INDEX IF EXISTS silver_labels_post_intent_idx;
