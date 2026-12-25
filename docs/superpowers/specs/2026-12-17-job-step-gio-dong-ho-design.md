# ZC29 giờ đồng hồ trong JOB STEP — thiết kế (job-step-gio-dong-ho)

Ngày: 2026-12-17 · Hạng: T2 · Hàng lộ trình: ZC29 · Người dựng hồ sơ: điều phối liên làn (LL), theo phán của giám sát 17/12.

## 1. Vì sao

Phép đo trễ từng bước của lượt nạp S03 (HỎI claudedp-0512-12 của ZV, 05/12) không tách được khúc «tệp snapshot → bảng
nạp»: log launchd của hai plist không có giờ đồng hồ, dòng ghim `JOB STEP` chỉ có số giây của bước. ZC29 là gốc của
chuỗi BT5 sổ lượt chạy S06 (`docs/plan/ra-sau-moc-msd-1712.md` §2), nên chặn cả MSD2 và MSD5.

ZV đã viết mã trên nhánh `zcode/zv-zc29-job-step-gio` (a7cdacbb, 05/12): một dòng ở `scripts/lib/job-step.sh` thêm trường
`luc` cuối dòng ghim, và nới regex ở hai tệp test. Vòng này dựng hồ sơ nghiệm thu cho nhánh ấy và sửa tích hợp những bộ
đọc mà dòng mới làm vỡ (giám sát phán 17/12: «sửa hai bộ đọc là sửa tích hợp, Claude được làm»).

## 2. Thiết kế

### 2.1 Dòng ghim mới

```
JOB STEP [<job>] bước <nhãn> mã <n> giây <s> nhanh <c> luc <YYYY-MM-DDTHH:MM:SSZ>
```

- `luc` là giờ UTC **lúc ghi dòng**, tức lúc bước kết thúc (`job_step_ghi` chạy sau lệnh). Giờ bắt đầu suy ra bằng
  `luc − giây`, sai số ±1 giây vì `giây` lấy từ `$SECONDS`. Không thêm trường giờ bắt đầu riêng: một trường đủ cho câu
  hỏi của 0512-12, và mỗi trường thêm là một chỗ bộ đọc có thể vỡ.
- Định dạng RFC 3339 / ISO 8601 UTC, độ phân giải giây, hậu tố `Z`: `date -u +%Y-%m-%dT%H:%M:%SZ` chạy được trên bash 3.2
  của macOS; mili-giây vẫn ngoài phạm vi như hồ sơ trước.
- Trường đặt ở **cuối** dòng: bộ đọc tiền tố (`startsWith("JOB STEP ")`) và bộ đọc regex không neo đáy đọc được cả
  dòng cũ lẫn dòng mới mà không sửa. Chỉ bộ đọc neo cột `nhanh` ở cuối dòng (`nhanh 0$`, `nhanh [01]$`) mới vỡ.

### 2.2 Bộ đọc trong kho — đếm bằng máy

Quét mọi tệp mã được git theo dõi (`.sh .mjs .cjs .js .ts .tsx .py .awk`) tìm chỗ neo cột `nhanh` ở cuối dòng:

| Bộ đọc | Kiểu | Sau ZC29 |
|---|---|---|
| `_acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.sh` dòng 19–20 | awk neo `nhanh 0$` | **vỡ** — bỏ qua mọi dòng có `luc`, chấm nhầm lượt cũ; test khứ hồi AC-9 của nó đỏ trên cây ZC29 (đo 17/12). Sửa thành `nhanh 0( luc [^ ]+)?$` |
| `scripts/job-step-thoi-luong.test.mjs` | regex neo `nhanh [01]$` | ZV đã nới sang `( luc \S+)?$` trên nhánh |
| `scripts/zalo-import-chia-tran-zcode.test.mjs` dòng 230, 247 | regex neo `nhanh 0$` | ZV đã nới trên nhánh |
| `_acceptance/dead-man-ngoai-may/probes/phat-lai.mjs`, `doc-gop-dong-ho-rieng-trong-luot-dem/ap-may-thu/kiem-sau.sh`, `tran-tong-luot-dem-va-tran-doc-gop/ap-may-thu/kiem-sau.sh`, `slt-dc-cham-va-giu-khoa-33033/probes/san-xuat.mjs`, `scripts/canh-bao-day/acceptance.mjs`, `scripts/lib/canh-bao/doc-nguon.mjs`, `scripts/job-exit.test.mjs` | tiền tố hoặc không neo đáy | đọc được, không sửa |

Cách lấy cột `nhanh` của bảy bộ đọc dòng cuối bảng: tiền tố cộng regex không neo đáy (`mã (\d+) giây (\d+)`,
`mã 0\b`), hoặc chỉ lọc tiền tố rồi chép nguyên dòng; không bộ nào lấy token cuối (`$NF`, `.at(-1)`).

Lưới quét thành ca test (JSG-AC-4), hai họ mẫu: neo cột `nhanh` ở cuối dòng, và lấy token CUỐI của dòng ghim làm cột
(`$NF`, `.at(-1)`, `.pop()`, `.endsWith(`). Bộ đọc kiểu ấy thêm vào kho sau này thì đỏ gọi tên tệp và dòng.

Phía ghi chỉ có một chỗ: `job_step_ghi` (dòng `echo` duy nhất in dòng ghim). `job_step`, `buoc_nhanh` của tệp bọc
lượt nạp (cả nhánh đụng khoá), bước `truoc-lan-claude` và `doc-gop-hang-ngay` đều gọi nó. Ca JSG-AC-1 «một bộ ghi»
giữ điều đó: thêm một echo dòng ghim viết tay ở đâu khác thì đỏ.

Bộ test mới nhắc tên job lượt nạp nên được kê vào sổ TEP_NHAC (PL34-AC-4 của `scripts/zalo-import-job.test.mjs`), số
đếm 17 → 18, theo lệ: tiêu đề ca ấy liệt từng hồ sơ trước đã «thêm một».

### 2.3 Hồ sơ đã ký bị chạm

1. **`job-step-ghi-thoi-luong`** (đã ký 17/11). AC-5 của nó đòi mỗi dòng ghim «khớp NGUYÊN khuôn
   `JOB STEP [<job>] bước <nhãn> mã <n> giây <s> nhanh <c>`». ZC29 đổi chính khuôn ấy. Lời giải theo luật «eval bị một hồ
   sơ đã ký khác thay» của kit (GUIDE, kit 2.24): sau khi hồ sơ này ký Cổng Bằng chứng, ô E5 của hồ sơ cũ khai
   `status: not-run` + `superseded_by: job-step-gio-dong-ho#AC-1`. Bảng eval cũ → AC mới:

   | Eval cũ | AC mới | Ghi chú |
   |---|---|---|
   | job-step-ghi-thoi-luong/E5 | job-step-gio-dong-ho#AC-1 | khuôn dòng đầy đủ đổi; luật cột `nhanh` (chỉ chuỗi `1`) giữ nguyên và vẫn chạy trong `jst_unit` |

   E1, E3, E7 của hồ sơ cũ có regex ví dụ `nhanh [01]$` trong phần mô tả kỳ vọng, nhưng tiêu chí AC-1, AC-3, AC-7 của
   hợp đồng cũ không neo cuối dòng, và test của chúng (cùng lệnh `jst_unit`) đã nhận trường `luc`. Ba ô này giữ nguyên,
   vẫn chạy và vẫn xanh. Phần mô tả của chúng đọc theo khuôn mới ở AC-1 của hồ sơ này.

   Mạnh duyệt phần đổi eval đã ký này ở Cổng Bằng chứng của ZC29 (giám sát phán 17/12).

2. **`s03-tran-thoi-gian-luot-nap`** (đã ký). Vòng sửa đúng hai dòng awk 19–20 của `ap-may-thu/do-luot-dem.sh`, chỉ phần
   đuôi neo. Hợp đồng, evals và log mẫu của hồ sơ ấy không đổi. Năm log mẫu viết trước (không có `luc`) vẫn cho đúng
   năm kết luận cũ; test khứ hồi AC-9 chạy trên đầu ra thật của tệp bọc nên giờ đọc dòng có `luc`. Hồ sơ ấy cần ghim
   lại vì một tệp trong `paths` của nó đổi.

### 2.4 Không đổi

`scripts/zalo-import-daily.sh`, mọi plist, mã thoát, thứ tự bước, dòng `JOB FAIL` và `BỎ LƯỢT`. Không ghi tệp mới, không
DB. Phạm vi diff thành ca test (JSG-AC-6).

## 3. Đường đo và áp lên máy thu

Câu hỏi ngưỡng của ô cơ hội: «Log lượt nạp nhanh S03 có giờ bắt đầu, kết thúc của từng bước; bộ đọc thời lượng cũ vẫn
chạy».

- Số từ đâu: `pipeline/logs/s03-nap-15phut.log` (lượt nhanh) và `pipeline/logs/zalo-import.log` (lượt 00:00), log
  launchd của hai plist.
- AC bảo đảm: AC-1 (dòng có `luc`, giờ bắt đầu suy được), AC-3 (bộ đo lượt đêm đọc log lẫn), AC-5 (bộ đọc cũ xanh).
- Năm thứ để áp:
  1. **Lệnh áp:** không có lượt riêng. launchd chạy mã từ checkout chính; sau khi PR gộp và điều phối làn merge chạy
     `git -C ~/dev/onehub-invest pull --ff-only origin main`, lượt nạp kế tiếp dùng `job-step.sh` mới. Không khởi động
     lại dịch vụ, không đổi plist.
  2. **Số chạy thử:** chấm máy trên worktree: dòng ghim của bộ ghi thật có `luc` ISO UTC; bộ đo lượt đêm cho 3 bước trên
     log lẫn (JSG-AC-3).
  3. **Sao lưu trước:** không cần. Vòng chỉ thêm chữ vào cuối dòng log, không đổi dữ liệu nào.
  4. **Cách lùi:** `git revert` commit gộp; lượt nạp kế quay về dòng không `luc`. Bộ đo lượt đêm đã sửa đọc cả hai dạng.
  5. **Lệnh kiểm sau** (chỉ đọc, chạy sau lượt nhanh đầu tiên sau kéo main):
     `grep 'JOB STEP' pipeline/logs/s03-nap-15phut.log | tail -5` — năm dòng cuối kết thúc bằng ` luc <ISO>Z`, và `luc`
     của dòng cuối muộn hơn giờ kéo main; sau lượt 00:00 đầu tiên:
     `grep 'bước truoc-lan-claude' pipeline/logs/zalo-import.log | tail -1` có `luc` muộn hơn giờ kéo main, và
     `bash _acceptance/s03-tran-thoi-gian-luot-nap/ap-may-thu/do-luot-dem.sh pipeline/logs/zalo-import.log` in số bước
     BẰNG số dòng `JOB STEP [zalo-import-daily] … nhanh 0 luc …` đứng sau dòng ấy (đếm bằng `awk`): bộ đo chấm đúng lượt
     mới, không phải lượt cũ.

## 4. Coverage (quét hình thái, preset test-matrix)

Chân sản phẩm: `[SUY-TỪ-REPO: scripts/lib/job-step.sh]`, `[SUY-TỪ-REPO: _acceptance/job-step-ghi-thoi-luong/contract.md]`.
Chân ngành: `[NGÀNH: RFC 3339]` cho dấu giờ UTC; lối «thêm trường ở cuối dòng để bộ đọc cũ không vỡ» là thực hành của
log dạng khoá-giá trị (logfmt).

- Trục A — dạng dòng trong log: cũ (không `luc`) | mới (có `luc`) | lẫn trong một tệp
  [thước CE: log launchd đã có trước ZC29 cộng các lượt sau khi áp]
- Trục B — kiểu bộ đọc: tiền tố hay không neo đáy | neo cột `nhanh` cuối dòng | tách cột theo token
  [thước CE: bảng bộ đọc §2.2, đếm bằng máy]
- Trục C — chế độ lượt: lượt nhanh | lượt 00:00 | job khác nạp `job-step.sh`
  [thước CE: `NHAN_DU` / `NHAN_NHANH` của `scripts/s03-nap-nhanh.test.mjs`]
- Trục D — kết cục bước: mã 0 | mã ≠ 0 | đụng khoá
  [thước CE: hai nhánh của `job_step`, ba nhánh của `buoc_nhanh`]

81 ô, cắt theo lát trục B. Core:
1. Bộ ghi × dòng mới × mã 0 và mã ≠ 0 → AC-1.
2. Tiền tố/không neo × dòng cũ và mới → AC-2.
3. Neo cuối × log lẫn × lượt 00:00 có dòng lượt nhanh lẫn vào → AC-3.
4. Neo cuối × mọi bộ đọc trong kho → AC-4 (lưới quét).
5. Hồi quy mọi bộ đọc ở trục B × trục C, D → AC-5.
6. Phạm vi → AC-6.

Later: bộ đọc tách cột ở cổng Ops hay bảng cảnh báo dùng `luc` để vẽ giờ (chưa có ai đọc). Never: đổi thứ tự cột hay
chèn `luc` giữa dòng (làm vỡ bộ đọc tiền tố); thêm trường giờ bắt đầu riêng (suy được từ `luc − giây`).
