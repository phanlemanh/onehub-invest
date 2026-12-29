# Áp lên máy thu — quyen-thu-qua-hop-dong-doc (BT12)

**Bản nháp, chưa đủ để áp:** mục 2 còn chờ số chạy thử. Chữ ký Cổng Bằng chứng chỉ phủ việc áp khi mục 2 đã có số.

Không migration, không ghi DB, không lịch launchd mới, không khởi động lại gateway, không cloud. Phanh `ops-apply.dung` giữ nguyên. Sau khi áp,
`ops-apply` mỗi phút phát thêm một tệp `~/.oneinvest/quyen-thu.json`; mười lối vào của khối thu đọc tệp ấy trước khi thu.

**Khác chữ hợp đồng:** hợp đồng ghi «phía đường ống gộp trước, phía khối thu gộp sau». Cả hai phía đi trong một PR; năm bước dưới giữ đúng ý ấy: tệp
quyền có mặt và đã kiểm khớp sổ rồi máy thu mới nhận mã hỏi quyền.

## 1. Lệnh áp

Làm đúng thứ tự, bước trước chưa đạt thì không sang bước sau. Tránh giờ có lượt thu sắp chạy.

1. Giám sát gộp PR trên GitHub, **chưa kéo** `main` về checkout chính.
2. Từ một worktree đứng ở đúng commit gộp, phát tệp quyền lần đầu:

   ```bash
   node pipeline/lib/quyen-thu/phat.mjs
   ```

   Mong đợi thoát 0, in số nguồn và số đơn vị như mục 2.
3. Kiểm tệp ở mục 5a. Lệch một nguồn cũng dừng và báo giám sát.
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

CHƯA CÓ. Cần trước khi trình Cổng Bằng chứng, đo trên máy thu, chỉ đọc DB và ghi tệp ở thư mục tạm (`QUYEN_THU_TEP`):

| Số | Giá trị |
|---|---|
| Số nguồn, số đơn vị trong tệp | chưa đo |
| Nguồn được thu, nguồn không được thu | chưa đo |
| Số nguồn có quyết định khác `vong-doi.mjs` | chưa đo, phải là 0 |
| Thời gian một lần phát | chưa đo |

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

a. Sau bước 2: tệp chỉ chủ máy đọc được, và quyết định của từng nguồn trùng luật vòng đời.

```bash
stat -f '%Sp %Sm' ~/.oneinvest/quyen-thu.json
```

```bash
for s in $(jq -r '.nguon | keys[]' ~/.oneinvest/quyen-thu.json); do node collector/contract/quyen-thu.mjs $s >/dev/null 2>&1; a=$?; node pipeline/lib/vong-doi.mjs $s >/dev/null 2>&1; b=$?; [ $a = $b ] && echo "$s khớp ($a)" || echo "$s LỆCH: tệp $a, sổ $b"; done
```

Mong đợi `-rw-------`, giờ phát vừa xong, và mỗi nguồn trong sổ một dòng «khớp», đúng số nguồn của mục 2 (hôm soạn hợp đồng là 17).

b. Sau bước 4, chờ hai phút: tuổi của bản quyền dưới hai phút, tức `ops-apply` đang phát.

```bash
node ~/dev/onehub-invest/collector/contract/quyen-thu.mjs S06
```

c. Sau bước 5: đọc nhật ký lượt kế của từng lối vào. Nguồn đang bật thì thu như thường; nguồn tạm dừng thì có một dòng mã nguồn kèm lý do và không có
bản thu mới. Không lối nào được báo «không đọc được quyền».
