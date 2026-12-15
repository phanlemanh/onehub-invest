# Đo chiều đỏ ba ca ACT-AC-1 trên cây phá — vòng 2 (1ad935cd), M5, 2026-12-11 07:47Z

GS giao (việc 3 của lời gọi vòng 2). Mỗi biến thể: phá một tệp ở cây tạm cùng sha, chạy `bash db/db-thu.sh oneinvest_suite_ac2pha --chay node --test --test-concurrency=1 --test-name-pattern='^ACT-AC-1 (163|tệp lùi|áp hai lần)' pipeline/scripts/anh-cong-khai.itest.mjs` trên DB lượt (chép bản máy thu). Dấu oneinvest_may_thu đọc chỉ-đọc trước và sau.

```
may_thu truoc: 93203c719e0ec9f88b753a17abf422d6 ref=6 fk=1
goc rc=1 8s  | ℹ pass 2 ℹ fail 1  | ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  
phaA_lui_bo_xoa_ref rc=1 8s  1 file changed, 1 deletion(-) | ℹ pass 1 ℹ fail 2  | ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  ✖ ACT-AC-1 tệp lùi về đúng schema trước 157  
phaB_lui_bo_drop_media_public rc=1 8s  1 file changed, 1 deletion(-) | ℹ pass 2 ℹ fail 1  | ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  
phaC_163_bo_drop_khoa rc=1 8s  1 file changed, 1 deletion(-) | ℹ pass 1 ℹ fail 2  | ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  ✖ ACT-AC-1 163: bỏ khoá ngoại sổ kiểm → media, áp hai lần không đổi gì, tệp lùi về đúng 157  
phaD_157_bo_ref rc=1 8s  1 file changed, 1 insertion(+), 9 deletions(-) | ℹ pass 1 ℹ fail 2  | ✖ ACT-AC-1 áp hai lần: media_public bảy cột + created_at, media_anh_kiem, băm định nghĩa bằng nhau  ✖ ACT-AC-1 tệp lùi về đúng schema trước 157  
may_thu sau: 93203c719e0ec9f88b753a17abf422d6 ref=6 fk=1
```

Đọc: ca «163» đỏ khi phá 163 (phaC); ca «tệp lùi» đỏ khi phá tệp lùi bỏ xoá ref (phaA) và khi phá 157 bỏ chèn ref (phaD); **ca «tệp lùi» VẪN XANH khi tệp lùi bỏ `DROP TABLE IF EXISTS media_public` (phaB)** — vì điều kiện đầu mới dựng trạng thái «trước 157» bằng chính tệp lùi, mốc so lệch theo tệp lùi hỏng. Ca «áp hai lần» đỏ ở mọi biến thể kể cả gốc (chưa có bước lùi). DB nguồn nguyên trạng: dấu trước = sau.
