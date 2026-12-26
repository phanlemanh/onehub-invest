# HT85 bật lại đồng bộ tăng dần: kế hoạch thi công

> **Người thi công:** một phiên làm lần lượt bằng superpowers:executing-plans (các việc cùng sửa hai tệp nên không chia), một phiên mới đọc soát trọn nhánh ở cuối. Bước đánh dấu `- [ ]`.

**Mục tiêu:** sửa đường «chỉ gửi dòng đổi» của HT10 để bật lại được: tự chép trọn khi cần, hỏng thì biết phải làm gì, chặn xoá quá nửa ở mọi lượt, bật tắt bằng một lệnh.

**Cách làm:** giữ nguyên câu hoán đổi và sổ băm của HT10. Mọi luật mới quyết ở hai chỗ: `chonKieu` (đầu lượt) và ngay sau bước so băm (đổi sang trọn, chặn xoá). Trạng thái mới nằm ở bảng
`cloud_sync_ledger_meta` đã có, nên **không có migration, không đổi gì trên cloud**.

**Công cụ:** Node .mjs, `pg`, `node --test`, cụm PostGIS dùng một lần (`db/db-thu.sh --chay-trong`).

**Thiết kế:** `docs/superpowers/specs/2026-12-23-bat-lai-dong-bo-tang-dan-design.md` · **Hợp đồng:** `_acceptance/bat-lai-dong-bo-tang-dan/contract.md` (11 tiêu chí), `evals.yaml` (E1–E13).

## Ràng buộc chung

- Gộp mã **không bật** tăng dần. Bật thật là lời riêng của Mạnh. Từ lúc gộp chỉ AC-11 (chặn xoá) đổi hành vi thật.
- Không test, probe nào gọi cloud thật, đọc `~/.oneinvest/cloud.env` thật, hay nạp `sync-cloud.mjs` khi còn khoá cloud trong môi trường. Probe mở đầu bằng `unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL`, và đặt `HOME` tạm.
- Test chạm DB chỉ chạy qua khe M5, sau khi giám sát cấp. Trên Mac mini chỉ chạy test thuần gọi đích danh.
- Khuôn dòng `sync xong …; kieu <tron|tang-dan>` và `SYNC FAIL [pha] <ISO>: …` không đổi một chữ.
- Mặc định trong mã: trần tăng dần 100 giây, trần trọn 1.500 giây, N 200.000, 0,6 giây mỗi nghìn dòng, ba lượt thử lại, chặn khi mất quá 50 %, lệnh mở hết hạn sau 24 giờ.
- Trên máy thu khi bật: trần 240 giây.
- Không in giá trị khoá, tên nguồn thật. Không thêm biến nào cho phép đổi địa chỉ cloud: test thay `fetch` bằng tệp nạp trước (`node --import`).

## Số trước khi bật

Tám lượt chép trọn gần nhất, xong từ 06:12 tới 09:52 giờ VN ngày 24/12, đọc từ dòng `sync xong` của nhật ký máy thu: bước tráo bảng 174–186 giây, cả lượt 755–814 giây, gửi khoảng 2,27 triệu dòng. Bước tráo vượt ngưỡng cảnh báo
75 giây ở cả tám lượt. Đây là số để so ở lượt tăng dần đầu tiên; `ap.md` chép lại nó cạnh ô «sau khi bật». Ngưỡng cảnh báo 75 giây và ngưỡng lùi không đổi ở hàng này: đổi thì cần lời riêng của Mạnh.

## Dễ sai mà ít ai thử

Mỗi dòng là một ca thử phải viết ở việc ghi bên phải.

| Tình huống | Phải ra | Việc |
|---|---|---|
| Tệp cấu hình có hai dòng `CLOUD_SYNC_KIEU`, hay không có xuống dòng cuối | `bat` để lại đúng một dòng; `tat` không dính hai dòng làm một | 7 |
| Gõ `ep-tron` hai lần, lần hai giữa lượt trọn đang chạy | lượt kế vẫn trọn | 2, 7 |
| Hai bảng cùng bị chặn, mới mở một | vẫn chặn, chỉ còn nêu bảng chưa mở | 6 |
| Máy thu mất kết nối lúc đang ghi dấu hỏng | lượt vẫn báo đúng pha hỏng gốc, không che bằng lỗi ghi dấu | 5 |
| Bảng rỗng cả hai phía, sổ không có dòng nào | không coi là lệch, không kích chép trọn | 4 |

## Tệp

| Tệp | Việc |
|---|---|
| `pipeline/lib/cot-cam-cloud.mjs` (mới) | mẫu tên cột cấm, một chỗ khai |
| `pipeline/lib/so-bam-cloud.mjs` | đọc, ghi trạng thái mới của sổ; chọn kiểu lượt |
| `pipeline/lib/chan-xoa-cloud.mjs` (mới) | luật chặn xoá thuần: vào là số, ra là danh sách bảng bị chặn |
| `pipeline/sync-cloud.mjs` | gọi các luật trên, đọc cấu hình, ghi pha hỏng |
| `scripts/cloud-sync-kieu.mjs` (mới) | `bat`, `tat`, `xem`, `ep-tron`, `mo-chan` |
| `scripts/do-nhip-cloud-sync.mjs`, `scripts/check-freshness.mjs` | ngưỡng ở dòng lệnh; đếm lượt tăng dần hỏng trong 24 giờ |
| `scripts/lib/canh-bao/{job,nhat-ky-luot,xet-job,soan}.mjs`, `bang-cloud.mjs` (mới) | issue riêng khi bị chặn |
| `pipeline/sync-cloud-bat-lai-pg.test.mjs` (mới) + `pipeline/tests-lib/cum-cloud.mjs` (mới) | ca DB của hàng; bộ dựng cặp DB tách từ test HT10 để hai tệp dùng chung |
| `_acceptance/bat-lai-dong-bo-tang-dan/{probes/*,ap.md}` | thước và hồ sơ áp |

Trạng thái mới ở `cloud_sync_ledger_meta` (khoá → chữ):

| Khoá | Nghĩa | Ai ghi | Ai xoá |
|---|---|---|---|
| `luot_nhan` | mã lượt gần nhất cloud đã nhận | `ghiSo`, cùng giao dịch với sổ | ghi đè |
| `thu_lai` | số lượt liền đã bắt đầu gửi mà chưa xong | trước khi gửi, cộng 1 | `ghiSo` |
| `ep_tron` | lệnh ép một lượt trọn (chữ ngẫu nhiên) | `ep-tron` | `ghiSo`, chỉ khi còn đúng chữ lượt ấy đã đọc |
| `chan` | JSON bảng đang bị chặn: `{bảng: {xoa, so, tu}}` | lượt bị chặn | lượt qua lớp chặn |
| `mo:<bảng>` | JSON `{xoa, ly_do, luc}` | `mo-chan` | `ghiSo`, chỉ đúng chữ đã đọc |
| `hong` (đã có) | pha đã hỏng, lượt kế chép trọn | lượt hỏng | `ghiSo` |

Ghi `thu_lai` **trước** khi gửi chứ không ở lúc bắt lỗi, để lượt bị giết giữa chừng cũng được đếm.

---

## Việc 1. Tách mẫu tên cột cấm (AC-8 · E8) — độc lập

- Tạo `pipeline/lib/cot-cam-cloud.mjs` xuất `NHANH_COT_CAM`, `MAU_COT_CAM`, `MAU_COT_CAM_RE`, chép nguyên từ `sync-cloud.mjs:1596-1600`. `sync-cloud.mjs` xuất lại ba tên. `do-danh-ba-nguoi-cloud.mjs:23` đổi sang nạp tệp mới.
- [ ] Viết `pipeline/lib/cot-cam-cloud.test.mjs`: `importTinh(tệp)` lần theo mọi câu `import … from` tĩnh, kể cả bắc cầu; `do-danh-ba-nguoi-cloud.mjs` không tới `sync-cloud.mjs`; `sync-cloud.mjs` không còn khai mẫu
  (đếm chữ `birth` trong khai báo = 0). Chiều đỏ: cây tạm có câu nạp cũ thì đỏ, nêu đường nạp.
- [ ] Chạy thấy đỏ, viết mã, chạy `node --test pipeline/lib/cot-cam-cloud.test.mjs pipeline/sync-cloud-danh-ba-nguoi.test.mjs`, commit.

## Việc 2. Sổ băm: trạng thái mới và chọn kiểu lượt (AC-3, AC-4, AC-5)

Hàm ở `pipeline/lib/so-bam-cloud.mjs`:

```js
docSo(c, { doc })            // thêm: luotNhan, thuLai (số), epTron, mo: Map(bảng → {xoa, ly_do, luc, tho}), chan, demBang: Map(bảng → số dòng)
chonKieu({ so, tuDien, now, env, co, dauCloud, lechSo })   // dauCloud: chữ | null ; lechSo: [{bang, cloud, so}]
tangThuLai(c)                // +1, trả số mới
ghiHong(c, pha)              // = danhDauHong với chữ «pha <pha>»
ghiSo(c, { …, daDoc })       // tron: chỉ xoá sổ của bảng có trong `bang`; boBam=true thì đặt h rỗng ở bảng không gửi
                             // daDoc = { epTron, mo } để xoá đúng chữ đã đọc; ghi luot_nhan, xoá thu_lai, chan, hong
```

Thứ tự lý do chép trọn trong `chonKieu` (dừng ở cái đầu tiên đúng), chữ in ra trong ngoặc:

1. chưa bật (`CLOUD_SYNC_KIEU=…`) · 2. `--tron` · 3. `ép một lượt trọn` · 4. sổ vắng, rỗng, hay `lượt trước hỏng ở pha <pha>` · 5. `sổ chưa có mã lượt` · 6. `mã lượt trên cloud khác sổ` hay `không đọc được mã lượt trên cloud`
· 7. `ba lượt liền gửi hỏng` (thu_lai ≥ 3) · 8. `cloud khác sổ: <bảng> <a> so <b>` · 9. `từ điển che đổi` · 10. `đối soát ngày …`

- [ ] Thêm vào `pipeline/lib/so-bam-cloud.test.mjs`: một ca cho mỗi lý do 3–8 và ca đủ mọi thứ tốt → `tang-dan`; hai lý do cùng đúng → in lý do đứng trước; `thu_lai` 2 → vẫn tăng dần, 3 → trọn.
- [ ] Ca `ghiSo` với `c` giả ghi lại câu SQL: lượt trọn có hai bảng trong `bang` thì câu xoá chỉ nhắm hai bảng ấy; `epTron` xoá kèm điều kiện `v = $1`.
- [ ] Chạy đỏ → viết mã → `node --test pipeline/lib/so-bam-cloud.test.mjs` xanh → commit.

## Việc 3. Đổi quá nhiều thì chính lượt ấy chép trọn; đọc cấu hình từ tệp (AC-1, AC-6 · E1, E6)

- `docCauHinhTep(chu)` trong `so-bam-cloud.mjs`: trả `{CLOUD_SYNC_KIEU, CLOUD_SYNC_TRAN_GIAY, CLOUD_SYNC_DOI_TOI_DA}` có trong tệp, giữ nguyên chữ sau dấu bằng (kể cả rỗng) để `bienSo` bắt lỗi. `main()` ghép: môi trường thắng tệp.
- Trong `syncOnce`: `bien.doiToiDa = bienSo(env, "CLOUD_SYNC_DOI_TOI_DA", 200000)`, `bien.giayNghin = bienSo(env, "CLOUD_SYNC_GIAY_NGHIN_DONG", 0.6)`.
- Sau `keoCon`, **trước** khi thay `data` bằng phần gửi: `quaNhieu({ dong, daChay, tran, doiToiDa, giayNghin })` → `null` hay lý do. Có lý do thì `kieu = "tron"`, `tran = bien.tranTron`, giữ nguyên `data`, in
  `  đổi kiểu: tron (đổi <n> dòng, quá <N>); trần <t> s` hay `  đổi kiểu: tron (không đủ thời gian: đã <a> s, ước thêm <b> s, trần <t> s)`.
- [ ] Tách bộ dựng cặp DB của `sync-cloud-tang-dan-pg.test.mjs:1-280` (từ `lastRows` tới `dotBien`, `t`) sang `pipeline/tests-lib/cum-cloud.mjs`, không đổi thân hàm; test HT10 nạp lại từ đó.
- [ ] Ca `HT85-AC-1` trong `sync-cloud-bat-lai-pg.test.mjs` theo E1: N, N+1, N−1 kèm hai dòng con, khoá xoá tính vào N, mở chậm, mặc định 200000; đếm câu đọc bảng lớn không tăng; chiều đỏ bỏ phép đếm sau `keoCon`.
- [ ] Ca `HT85-AC-6` theo E6: chạy `node --import <tệp thay fetch> pipeline/sync-cloud.mjs` với `HOME` tạm; máy chủ giả chạy câu SQL trên DB đóng vai cloud.
- [ ] Đỏ → viết mã → xanh → commit.

## Việc 4. Cloud khác sổ thì chép trọn; lượt trọn chỉ thay sổ của bảng nó gửi (AC-3 · E3)

- Sau khi đếm dòng ở pha catalog, chỉ khi công tắc là `tang-dan`: đọc `demBang` của sổ. `lechSo` = bảng có khoá, đang trong lượt, `cloudCounts[t] !== (demBang.get(t) ?? 0)`. Không thêm lời gọi cloud. Lượt khô: `lechSo = []`.
- `ghiSo` với `boBam` = sổ đang hỏng hay từ điển đã đổi.
- [ ] Ca `HT85-AC-3` theo E3, gồm bảng rỗng hai phía không kích, bảng NG5 bật–tắt–bật, từ điển đổi ở giữa; chiều đỏ như E3. Đỏ → mã → xanh → commit.

## Việc 5. Lượt hỏng thì lượt kế làm gì (AC-4 · E4)

- Đọc dấu cloud, chỉ khi công tắc là `tang-dan`, trong `try` riêng: `SELECT run_id FROM sync_stage.swaps ORDER BY read_at DESC LIMIT 1`; lỗi hay không có dòng → `null`.
- `buildDeltaSwapSql({ …, dauTruoc })`: ngay sau phép kiểm «cũ hơn lượt đã tráo», trong cùng khối `DO`, thêm
  `IF (SELECT run_id FROM sync_stage.swaps ORDER BY read_at DESC LIMIT 1) IS DISTINCT FROM <dauTruoc> THEN RAISE EXCEPTION 'mã lượt trên cloud đổi từ lúc bắt đầu — bỏ'; END IF;`. `buildSwapSql` không đổi (test nguyên văn giữ xanh).
- `tangThuLai(local)` ngay trước bước gửi, ở cả hai kiểu.
- Bọc thân `syncOnce`: lỗi có pha thì `ghiHong(local, pha)`, trừ `env`, `stage`, `shrink`, và `swap` khi `!daLuiChac(code)`. Ghi dấu mà lỗi thì chỉ cảnh báo, ném lại lỗi gốc. Bỏ câu đánh dấu hỏng cũ ở nhánh «không rõ đã COMMIT».
- Máy thu chưa có bảng sổ: `tangThuLai`, `ghiHong` không làm gì và không ném; lượt vẫn chép trọn xong.
- [ ] Sửa bốn ca HT10 đã nêu tên trong `decisions.jsonl` (dòng ghi cùng kế hoạch này), không sửa ca nào khác:
  - `HT10-AC-4/so`: băm sổ vẫn không đổi, thêm cờ hỏng khi hoán đổi có mã lỗi; đứt sau COMMIT thì lý do là mã lượt khác sổ.
  - `HT10-AC-6/tran`, `HT10-AC-6/doc`: băm sổ không đổi, thêm cờ hỏng.
  - `HT10-AC-7/chan` (sửa ở Việc 6): chữ báo chặn theo khuôn mới; các lượt sau một lượt bị chặn tên nguồn là lượt trọn.
- [ ] Ca `HT85-AC-4` theo E4, mỗi ca kết bằng `lechHaiPhia(cap) = []`; hai chiều đỏ của E4. Đỏ → mã → xanh → commit.

## Việc 6. Chặn xoá quá nửa ở mọi kiểu lượt (AC-11 · E12)

`pipeline/lib/chan-xoa-cloud.mjs`, thuần:

```js
xetChan({ bang, mo, now })
// bang: [{ ten, soSo, xoa, cloud, local, mien }]   mien = soGiaiThich(...).ok
// trả { chan: [{ten, xoa, tren}], quaNhoMo: [ten], mien: [ten] }
// chặn khi soSo > 0 && xoa > soSo/2, hay cloud > 0 && local < cloud/2 ; xoa của vế hai = max(xoa, cloud − local)
// mo[ten] hợp lệ khi now − luc ≤ 24 giờ và xoa ≤ mo.xoa
dongChan({ten, xoa, tren})   // "  CHẶN XOÁ <bảng>: <n> khoá trên <m>; mở: node scripts/cloud-sync-kieu.mjs mo-chan --bang <bảng> --xoa <n> --ly-do \"<vì sao>\""
```

- Số khoá xoá ở lượt trọn: `demXoaTheoSo(local, bangSo)` đọc `cloud_sync_ledger` bằng con trỏ, mỗi khúc 20.000 dòng, đếm khoá không có trong `moi`. Lượt tăng dần dùng `xoa` đã tính.
- Đứng **trước** `shrinkVerdict`, thay `chanXoaTangDan` ở thân lượt; hàm cũ giữ lại vì hồ sơ HT64 đo nó. Mọi bảng bị chặn được nêu trong một lượt. Bị chặn: in từng dòng chặn, ghi `chan`, ném pha `shrink`, chưa gửi dòng nào.
- [ ] `pipeline/lib/chan-xoa-cloud.test.mjs`: đúng nửa thì qua, hơn nửa một khoá thì chặn; mở đủ số, thiếu một, quá 24 giờ; hai bảng mở một.
- [ ] Ca `HT85-AC-11` theo E12: hai kiểu mất × bảy lượt; không câu gửi nào; ba lớp soát cũ vẫn dừng; chiều đỏ của E12. Đỏ → mã → xanh → commit.

## Việc 7. Một lệnh cho người trực (AC-5, AC-11 · E5)

`scripts/cloud-sync-kieu.mjs`, thoát 0 xong · 2 gõ sai hay không ghi được:

| Lệnh | Làm |
|---|---|
| `bat` | đặt `CLOUD_SYNC_KIEU=tang-dan` và `CLOUD_SYNC_TRAN_GIAY=240`, mỗi thứ đúng một dòng |
| `tat` | gỡ mọi dòng của hai biến ấy |
| `xem` | kiểu đặt, trần, N, trạng thái sổ, bảng bị chặn, lượt gần nhất, số lượt tăng dần hỏng 24 giờ |
| `ep-tron` | ghi `ep_tron` bằng chữ ngẫu nhiên mới |
| `mo-chan --bang --xoa --ly-do` | chỉ nhận bảng đang có trong `chan`; ghi `mo:<bảng>` và một dòng `ops_audit` hành động `cloud-sync:mo-chan`, cùng giao dịch |

- Ghi tệp: sao lưu `cloud.env.truoc-<giờ>` quyền 600, viết tệp tạm quyền 600 cùng thư mục, rồi đổi tên. Tệp vắng hay quyền khác 600: thoát 2, không ghi.
- [ ] `scripts/cloud-sync-kieu.test.mjs` (phần tệp, thuần) và ca `HT85-AC-5` (phần sổ, DB) theo E5; quét mọi đầu ra không có khoá giả. Đỏ → mã → xanh → commit.

## Việc 8. Thước đọc nhật ký (AC-9 · E9) — độc lập

- `do-nhip-cloud-sync.mjs`: thêm `--khoang-giay`, `--tran-giay`; không phải số dương thì thoát 2; ghi đè `NGUONG` khi gọi `tomTat`.
- `check-freshness.mjs`: `dungLuot` nhớ thêm `kieu` (dòng `kiểu lượt:`, rồi `đổi kiểu:` nếu có) và `pha` (dòng `SYNC FAIL [..]`). `demTangDanHong(luot, now)` đếm lượt `tang-dan` có `ma ≠ 0`, `pha ≠ stage`, kết thúc trong 24 giờ.
  Từ 2 → `hong`, dòng in thêm `<n> lượt tăng dần hỏng trong 24 giờ`. Dòng vẫn mở bằng «⚠️ Đồng bộ cloud: hỏng» để kho cảnh báo đọc được.
- [ ] Ca `HT85-AC-9` ở `scripts/do-nhip-cloud-sync.test.mjs`, `scripts/cloud-sync-hong.test.mjs` theo E9, dùng đoạn nhật ký thật ngày 05/12 đã cắt; `scripts/thuoc-dang-den-invest.test.mjs` và đuôi nhật ký của trang vận hành (`last-log-line`) nhận thêm ba dòng mới, số lượt không đổi. Đỏ → mã → xanh → commit.

## Việc 9. Issue riêng khi bị chặn (AC-11 · E13) — cần dòng `CHẶN XOÁ` đúng khuôn ở Việc 6

- Khoá issue `job-fail:cloud-sync-chan-xoa`; tên thêm vào `TEN_JOB`, tín hiệu `CHAN-XOA`. `bang-cloud.mjs` giữ danh sách đóng tên bảng trên cloud; một ca so nó với `FILL.map(RENAME)`.
- `xetChu` trả thêm `chanXoa: [{bang, xoa}]` và `coSyncXong`. `xetJob` giữ `trangThaiMoi.chanXoa`: có dòng chặn → mở ngay; lượt xong tốt → hết; lượt đỏ vì lỗi khác → giữ nguyên trạng thái.
- `soan` in `Bảng bị chặn: <tên>, <n> khoá` và `Lệnh mở: …`; `KHUON_DONG` thêm đúng hai khuôn. Tên ngoài danh sách in «bảng khác», không có lệnh mở.
- [ ] Ca ở `scripts/canh-bao-job.test.mjs` theo E13, gồm issue `cloud-sync` khác đang mở. Đỏ → mã → xanh → commit.

## Việc 10. Hai phía bằng nhau sau mọi kiểu đổi (AC-2 · E2)

- [ ] Ca `HT85-AC-2` theo E2; ca từng cột sinh từ danh sách cột thật của mỗi bảng, không viết tay. Bảng không có dòng thử thì ca nêu tên và đỏ, không bỏ qua. Lỗi lộ ra thì sửa ở `so-bam-cloud.mjs`. Commit.

## Việc 11. Thước trên bản chép thật, hồ sơ áp (AC-7, AC-10 · E7, E10, E11)

- `probes/db.sh <tên ca>`: bỏ khoá khỏi môi trường, chạy `db/db-thu.sh oneinvest_suite_ht85 --chay-trong node --test --test-name-pattern="^<tên ca>"`; 0 ca khớp thì thoát 3.
- `probes/may-thu.sh` chỉ chạy trên M5: hai DB chép từ `oneinvest_may_thu`, một đóng vai cloud; năm lượt của E7; so bộ nhớ với mã `origin/main` lấy bằng `git archive` ra thư mục tạm; `trap` xoá hai DB và thư mục.
- `ap.md`: năm mục bắt buộc; bước bật ghi «cần lời riêng của Mạnh»; đo từng pha ở lượt bật đầu; xem ba lượt đầu; hai điều kiện lùi; cách mở khi bị chặn. `probes/tai-lieu.sh` theo E10.
- [ ] Cập nhật `pipeline/CLAUDE.md`, `docs/ops/canh-bao-day.md` §Job hỏng, `docs/ops/runtime-map.md`. Chạy trọn `ht10_test`. Commit.

## Thứ tự và nơi chạy

1 → 2 → 3 → 4 → 5 → 6 → 7 → 10 → 9 → 11; việc 8 xen lúc chờ khe. Việc 9 làm sau khi HT87 trần chung tiền model vào `main` và nhánh này đã lấy `main`, vì HT87 đang sửa `scripts/lib/canh-bao/**` và gộp trước (giám sát phán 24/12). Việc 2, 3, 4, 5, 6 cùng sửa hai tệp nên không chia cho nhiều thợ.
Mỗi việc 3–7 và 10 cần một khe M5 ngắn cho ca DB của riêng nó; ca thuần chạy tại chỗ. Xong việc 11 thì lấy `main`, một phiên mới đọc soát trọn nhánh, rồi mới chấm.

## Phủ tiêu chí

AC-1 việc 3 · AC-2 việc 10 · AC-3 việc 2, 4 · AC-4 việc 2, 5 · AC-5 việc 7 · AC-6 việc 3 · AC-7 việc 11 · AC-8 việc 1 · AC-9 việc 8 · AC-10 việc 11 · AC-11 việc 6, 7, 9.
