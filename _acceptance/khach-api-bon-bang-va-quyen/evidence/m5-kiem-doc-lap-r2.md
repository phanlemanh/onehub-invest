# PB13 vòng 2 — kiểm độc lập của chấm-1 trên M5 (30/11)

Đỉnh chấm: 05d7a054cc084c9cd15b6537c1112f716675ca84.

## 1. Ba lệnh đo chạy đồng thời, ngoài vòng, hai lượt (đúng tình huống làm vòng 1 đỏ)

Ba khoá `pb13`, `pb13_mau`, `pb13_pha` rút từ `_acceptance/config.yaml`, khởi cùng lúc, `DATABASE_URL` rỗng; đếm role
`onehub_data_api` trên cụm dùng chung `one-invest-db` (chỉ đọc) trước và sau mỗi lượt:

```
role truoc: 0
lan1 pb13_mau rc=0 giay=10
lan1 pb13 rc=0 giay=83
lan1 pb13_pha rc=0 giay=162
lan1 tong=162s role_sau=0 tai={ 7.56 7.52 7.88 }
lan2 pb13 rc=0 giay=8
lan2 pb13_mau rc=0 giay=18
lan2 pb13_pha rc=0 giay=164
lan2 tong=164s role_sau=0 tai={ 6.75 7.10 7.62 }
```

Cả hai lượt ba lệnh thoát 0; role trước 0, sau mỗi lượt 0. Lượt 2 có một lần `db-thu: đã có 2 cụm dùng một lần đang chạy — chờ chỗ`
(trần hai cụm có tác dụng, chờ không làm đỏ).

## 2. Finding «db/migrations/lui/ làm gãy scripts/ci-test-module.test.mjs» — tái hiện được

Chạy đúng vòng lặp ở `scripts/ci-test-module.test.mjs` dòng 148 và 179 (`for (const f of readdirSync("db/migrations")) copyFileSync(...)`)
trên cây chấm:

```
LOI ENOTSUP ENOTSUP: operation not supported on socket, copyfile 'db/migrations/lui' -> …
```

## 3. Role trên cụm dùng chung sau vòng

Sau khi vòng 2 xong (E8 `pipeline_that` thoát 0, 37/37, 2985 s; suite app cũng chạy trong vòng), cụm `one-invest-db` có lại
`onehub_data_api` (count = 1), trong khi trước vòng là 0. Khớp finding «141 now runs on every migrated test DB on the shared :5433
cluster…»: đường dựng DB thử trên :5433 của các test app áp cả 141 mà không dọn role. Chấm-1 không xoá role này.
