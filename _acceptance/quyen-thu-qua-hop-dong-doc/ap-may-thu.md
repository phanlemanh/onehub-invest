# Áp lên máy thu — quyen-thu-qua-hop-dong-doc (BT12)

**Bản nháp:** mục 2 đã có số chạy thử 01/01/2027; lượt chấm chưa chạy.

Không migration, không ghi DB, không lịch launchd mới, không khởi động lại gateway, không cloud. Phanh `ops-apply.dung` giữ nguyên. Sau khi áp,
`ops-apply` mỗi phút phát thêm một tệp `~/.oneinvest/quyen-thu.json`; mười lối vào của khối thu đọc tệp ấy trước khi thu.

**Khác chữ hợp đồng:** hợp đồng ghi «phía đường ống gộp trước, phía khối thu gộp sau». Cả hai phía đi trong một PR; năm bước dưới giữ đúng ý ấy: tệp
quyền có mặt và đã kiểm khớp sổ rồi máy thu mới nhận mã hỏi quyền.

## 1. Lệnh áp

Làm đúng thứ tự, bước trước chưa đạt thì không sang bước sau. Tránh giờ có lượt thu sắp chạy.

**Giữ `main` của checkout chính từ lúc gộp tới khi bước 3 thoát 0:** không ai kéo, kể cả để lấy PR khác. Luật của đợt là gộp xong kéo ngay, nên giám
sát báo các dãy trước khi gộp. Kéo khi máy thu chưa có tệp quyền thì mọi lịch thu có hỏi quyền dừng: S01, S02, S05, S06, S08, S09, S10.

1. Giám sát gộp PR trên GitHub, **chưa kéo** `main` về checkout chính.
2. Từ một worktree đứng ở đúng commit gộp (có liên kết `pipeline/node_modules`), phát tệp quyền lần đầu:

   ```bash
   node pipeline/lib/quyen-thu/phat.mjs
   ```

   Mong đợi thoát 0, in số nguồn và số đơn vị như mục 2.
3. Cũng từ worktree ấy, kiểm máy thu đã có tệp quyền đúng:

   ```bash
   bash _acceptance/quyen-thu-qua-hop-dong-doc/ap-kiem-tep-quyen.sh
   ```

   Chỉ sang bước 4 khi thoát 0 và dòng cuối là «ĐẠT: … nguồn khớp sổ, kéo main được», đúng số nguồn của mục 2. Thoát khác 0 thì không kéo, báo giám
   sát. Quá 10 phút từ lúc phát thì tệp kiểm đỏ: phát lại (bước 2) rồi kiểm lại.
4. Giám sát kéo `main`:

   ```bash
   git -C ~/dev/onehub-invest pull --ff-only origin main
   ```

5. Dựng lại khối thu ở checkout chính, việc của làn thu theo lời giao triển khai:

   ```bash
   cd ~/dev/onehub-invest/collector && npm run build
   ```

Giữa bước 4 và bước 5 tệp chạy đã hỏi quyền còn bản dựng cũ thì chưa: phép đo E6 chứng rằng ở thế ấy nguồn tạm dừng vẫn không được thu.

## 2. Số chạy thử

Đo 21:37 ngày 01/01/2027 trên máy thu từ nhánh đã lấy main `2b1218f64`, chỉ đọc DB, tệp quyền ghi ở thư mục tạm rồi xoá. Đo lại nếu sổ nguồn
đổi trước khi áp.

Lượt đo này chạy khi **chưa giữ khoá `s4`** của máy thu, trái luật của đợt (luật không miễn cho câu chỉ đọc). Nó gồm ba lần phát và một lần chạy
tệp kiểm, bắt đầu 14:37:52Z. Lần đo lại thì nhờ giám sát đặt đơn trước.

| Số | Giá trị |
|---|---|
| Số nguồn, số đơn vị trong tệp | 17 nguồn, 8 đơn vị (S05 2, S06 6) |
| Nguồn được thu | 7: S01, S02, S03, S06, S08, S09, S10 |
| Nguồn không được thu | 10: S04, S05, S07, S11 đến S17 |
| Đơn vị được thu | S06 6 trên 6, S05 0 trên 2 |
| Số nguồn có quyết định khác `vong-doi.mjs` | 0 trên 17 (tệp kiểm ở bước 3 thoát 0) |
| Thời gian một lần phát | 0,07 đến 0,09 giây, ba lần |

## 3. Sao lưu trước

Không ghi DB nên không có gì để sao lưu ở DB. Giữ bản dựng cũ của khối thu để lùi nhanh:

```bash
cp -Rp ~/dev/onehub-invest/collector/dist ~/onehub-backups/collector-dist-truoc-bt12-$(date -u +%Y%m%dT%H%M%SZ)
```

## 4. Cách lùi

Hoàn lại PR bằng một PR revert, kéo `main`, dựng lại khối thu như bước 5. Các lối vào quay về hỏi sổ trong DB; `vong-doi.mjs` còn nguyên. Tệp
`quyen-thu.json` để lại cũng không ai đọc.

Khối thu báo không đọc được quyền mà DB vẫn sống thì phát tay lại (bước 2) trước khi nghĩ tới lùi.

## 5. Lệnh kiểm sau

a. Trước khi kéo `main`: tệp kiểm ở bước 3. Nó đòi tệp có thật, quyền 600, phát trong 10 phút, và quyết định của từng nguồn trùng `vong-doi.mjs`; bảy
nguồn của mười lối vào luôn được kiểm, kể cả khi tệp thiếu chúng (hôm soạn hợp đồng sổ có 17 nguồn).

b. Sau bước 4, chờ hai phút: tuổi của bản quyền dưới hai phút, tức `ops-apply` đang phát.

```bash
node ~/dev/onehub-invest/collector/contract/quyen-thu.mjs S06
```

c. Sau bước 5: đọc nhật ký lượt kế của từng lối vào. Nguồn đang bật thì thu như thường; nguồn tạm dừng thì có một dòng mã nguồn kèm lý do và không có
bản thu mới. Không lối nào được báo «không đọc được quyền».
