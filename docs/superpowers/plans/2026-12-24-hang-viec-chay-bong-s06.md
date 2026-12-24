# BT7 hàng việc chạy bóng cho S06 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi 15 phút, máy ghi vào DB «đợt snapshot S06 này sẽ chạy bước nào, theo thứ tự nào», rồi tự so với việc lệnh hằng ngày đã làm; không chạy bước nào.

**Architecture:** Luật là hàm thuần trong `pipeline/hang-viec/` (gom đợt, quyết, đối chiếu, báo cáo); một tệp lệnh `bong.mjs` đọc đĩa và DB rồi gọi chúng. Hai bảng của
migration 185 giữ quyết định, trigger chặn sửa. `chay.sh` của BT5 gọi một nhịp sau bước nạp sổ, trần 20 giây đặt ngoài tiến trình.

**Tech Stack:** Node 24 `.mjs`, `pg`, PostgreSQL 17, bash 3.2, `/usr/bin/perl` (đặt trần), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-24-hang-viec-chay-bong-s06-design.md` · hợp đồng và phép đo ở `_acceptance/hang-viec-chay-bong-s06/`.

## Global Constraints

- Số migration là **185** (giám sát cấp). Migration đã commit không sửa. 183 (HT87) và 184 (PB44) có thể vào main sau: 185 không nhắc, không cần tới hai số ấy.
- Viết mã trên main đã có ZC36 in giờ từng bước. Đã đọc nhánh ấy 24/12: lệnh S06 hằng ngày, năm bước chế biến và khuôn log không đổi.
- Lệnh trong `evals.yaml` và `config.yaml` gọi script từ gốc kho, không dùng `cd … &&`.
- Không đổi tệp nào trong `scripts/`, `collector/`, `pipeline/cron/`; không đổi bốn tệp thử của BT5, BT6. Không thêm, gỡ hay khởi động lại lịch nào.
- Bóng không khởi tiến trình nào, không nhập mã của bước nạp hay chế biến; chỉ nhập `node:*` (trừ `child_process`), `pg`, `pipeline/lib/{vong-doi,db-thu-chot}.mjs`,
  `pipeline/so-luot-chay/{job,lich}.mjs`. Chỉ ghi `work_batches`, `work_items`. Snapshot và log chỉ mở để đọc.
- Không dòng thêm nào chứa tên thật của nguồn, kể cả trong test, chú thích, câu in: loại snapshot ghi băm `sha256:cc116ab87e8d8f223b812c1619e8d2d28ebbf7d0b94f0e5d123e20c8192c3047`,
  năm bước chế biến lấy từ `JOBS`, test rút tên lúc chạy như `so-luot-chay-tep-boc.mjs`.
- `quyet.mjs` không nhận log hay sổ làm đầu vào.
- Ngưỡng: im 5 phút, im 60 phút, vùng «thường có dữ liệu» xét 7 ngày, đóng lượt sau 3 giờ, muộn quá 45 phút, trần 20 giây, đủ là 7 × 24 giờ và 14 lượt.
- Mã thoát của lịch: mã bước nạp nếu khác 0; nếu không thì 20 bóng hỏng, 21 quá trần. Mã của `--bao-cao`: 0, 1, 2, 4 như bảng §3 của thiết kế.
- Test DB chạy bằng `db/db-thu.sh oneinvest_suite_hvb --chay-trong`; không bao giờ vào DB :5433 của máy thu khi không giữ khoá `s4`.
- Tệp test trong `pipeline/` không nêu đường nào dưới `_acceptance/` (phép quét `S4V-AC-5`).
- Mỗi ca chiều đỏ phá một BẢN SAO trong thư mục tạm và ghim thông điệp ghi ở `evals.yaml`.

## Ba chỗ kế hoạch làm rõ hơn thiết kế (duyệt cùng kế hoạch)

Không tiêu chí nào đổi chữ. Thử lại trên lịch sử thật ngày 24/12 (756 snapshot, 118 lượt): vẫn 117 khớp và 1 nạp hỏng ở cả ba pha nhịp.

1. **Vùng mới bật giữa danh sách.** Thiết kế so dãy vùng của đợt với đoạn đầu danh sách. Vùng vừa bật giữa lượt thu, hay vùng bật mà thiếu mã nên bộ thu bỏ qua, sẽ làm cả
   lượt hằng ngày bị bỏ. Sửa: trước khi so, bỏ khỏi danh sách những vùng không có trong đợt và không có snapshot nào trong 7 ngày trước.
2. **Đợt thu số người bán ở vùng đầu.** Ghi chú của nó không mở đầu bằng tên vùng. Bỏ «vùng không còn chạy» thì chữ lạ ấy cũng bị bỏ và đợt trông như lượt hằng ngày. Sửa:
   ghi chú mở đầu bằng chữ không có trong `source_groups` ở bất kỳ trạng thái nào thì cả đợt là «không phải lượt hằng ngày».
3. **Hai lượt chồng nhau.** Đoạn log của lượt đầu bị lượt sau cắt ngang nên trông như «nạp hỏng». Sửa: snapshot của đợt xuất hiện ở hơn một đoạn log thì kết quả là «không rõ».

## Vì sao không làm chậm, không làm hỏng lượt S06 thật

| Câu hỏi | Chứng minh bằng | Ở đâu |
|---|---|---|
| Lệnh S06 có gọi hay chờ bóng không? | Không. Bóng nằm ở lịch nạp sổ, lệnh S06 không đổi một dòng; phép đo đỏ khi tệp bọc đổi | E7 |
| Bóng có giữ khoá mà S06 cần không? | Soi `pg_locks` giữa một nhịp: ngoài hai bảng của bóng chỉ có khoá đọc trên ba bảng; `lock_timeout` 2 giây nên gặp khoá thì bóng bỏ nhịp, S06 không phải chờ | E8, Task 3 |
| Bóng có đổi dữ liệu S06 không? | Vai DB chỉ được ghi hai bảng vẫn chạy trọn; nạp cùng một snapshot hai lần, có và không có bóng gọi liên tục, bảng đích giống từng ô | E8, Task 3 |
| Bóng có chiếm máy không? | Đọc đủ 756 manifest và log mất 0,25 giây (đo 24/12), trần 20 giây; 15 phút một lần | E9 |
| Trên máy thu thật thì sao? | Mốc nền trước khi bật: 14 lượt gần nhất chế biến 619 tới 1.135 giây, trung vị 684. Sau 14 lượt có bóng, đo lại từ sổ; trung vị vượt 20% thì tắt công tắc và báo | Task 6, hồ sơ áp |

## Công tắc và hạn giữ dữ liệu

- **Mặc định TẮT.** Chỉ chạy khi có tệp `~/.config/onehub/hang-viec-bong.on`; gộp mã hay áp 185 không tự bật. Bỏ tệp là tắt ngay ở nhịp sau. Thay cho tệp `.tat` ở thiết kế §5.
- Hai bảng thêm vài chục dòng mỗi ngày. **Không tự xoá sau 7 ngày:** AC-9 cấm xoá quyết định, và báo cáo cần đủ 7 ngày ấy. Trong 7 ngày sau khi đọc kết luận, chọn một: giao hai bảng cho BT8, hoặc bỏ bằng
  `lui-185.sql`. Bỏ bảng là xoá dữ liệu nên cần lời riêng của Mạnh lúc ấy.

## Review Focus

1. Đọc manifest đúng lúc bộ thu đang ghi dở: JSON hỏng tạm thời không được thành quyết định «bỏ qua» vĩnh viễn; tệp sửa chưa quá 5 phút coi như chưa có → Task 2.
2. Lệnh cũ xong sau 15 phút mà bóng còn chờ 60 phút vì thiếu vùng cuối: báo cáo lúc ấy không được đếm bỏ sót → Task 4.
3. Bóng bỏ qua một đợt mà lệnh cũ lại chế biến nó: phải thành bỏ sót, không được biến mất → Task 4.
4. Hai nhịp chạy cùng lúc (lịch và người gõ tay): một đợt chỉ có một quyết định, nhịp thua thoát 0 → Task 3.
5. Máy ngủ rồi thức: nhịp đầu sau khi thức quyết bù nhiều đợt, mỗi đợt mang cờ muộn đúng, không vượt trần 20 giây → Task 3.

---

### Task 1: Migration 185 và tệp lùi

Phục vụ E11, E12 · `independent: false`

**Files:** Create `db/migrations/185_hang_viec.sql`, `db/migrations/lui/lui-185.sql`; Test `pipeline/scripts/hang-viec-bong.test.mjs`; Modify `pipeline/test-nua.json`.

**Interfaces — Produces:**
- `work_batches`: `id` bigint identity · `chain`, `source_code`, `batch_key` text · `started_at` · `snapshots`, `regions`, `missing_regions` text[] · `decision` ∈ `run | skip | marker` ·
  `reason` · `rule_version` integer · `eligible_at`, `decided_at` timestamptz · `result` ∈ `match | mismatch` · `mismatch_reason` ∈ `nap-hong | nap-lai-ban-cu | vung-moi | ngoai-lich | khong-ro` ·
  `trace` jsonb · `compared_at`. Khoá `(chain, batch_key)`. `result = 'mismatch'` khi và chỉ khi có `mismatch_reason`.
- `work_items`: `id`, `batch_id` (khoá ngoại), `step_no`, `step`, `snapshot_id` (trống ở bước chế biến), `mode` chỉ nhận `shadow`. Khoá `(batch_id, step_no)`.
- Trigger: `work_batches` chỉ cho điền bốn ô đối chiếu, một lần, ở dòng `run`; mọi UPDATE khác, DELETE, TRUNCATE ở cả hai bảng ném `185: quyết định đã ghi, không sửa không xoá`.

- [ ] Viết ca `HVB-AC-9`: chụp lược đồ mọi bảng ở DB tới 182, áp 185 hai lần, so lược đồ bảng cũ bằng ảnh chụp; bốn phép sửa cấm bị từ chối đúng câu trên; điền đối chiếu lần đầu được, lần hai bị
  từ chối; áp `lui-185.sql` thì lược đồ bằng ảnh chụp; danh sách bảng xuất từ `sync-cloud.mjs` không có hai bảng này.
- [ ] Chiều đỏ: bản sao 185 bỏ trigger thì ca sửa quyết định đỏ «sửa được quyết định».
- [ ] Chạy `bash db/db-thu.sh oneinvest_suite_hvb --chay-trong node --test --test-concurrency=1 pipeline/scripts/hang-viec-bong.test.mjs`, thấy đỏ vì thiếu tệp; viết hai tệp SQL, mỗi tệp một giao dịch; xanh. Commit `feat(db): …`.

### Task 2: Gom đợt và luật quyết

Phục vụ E2, phần luật của E1, E3 · `independent: false`

**Files:** Create `pipeline/hang-viec/{chuoi,dot,quyet}.mjs`; Test `pipeline/scripts/hang-viec-bong-thuan.test.mjs`; Modify `pipeline/test-nua.json`, tài liệu thiết kế §3 (ba chỗ ở trên).

**Interfaces — Produces:**
- `CHUOI = { chain: "s06-ngay", source: "S06", kind: "sha256:…", steps: string[], ruleVersion: 1 }`; `steps` là `JOBS.find((j) => j.schedule === "s06-ngay").steps`.
- `docDot(snapRoot, chuoi, now) → { dot: Dot[], hong: { id, at: Date }[] }`, `Dot = { key, startedAt: Date, snap: { id, vung, finishedAt: Date }[], ghiChu: string[] }`. `key` là
  `startedAt` nguyên văn của manifest; `snap` xếp theo `finishedAt`; `ghiChu` là chữ đầu của từng dòng `coverage.notes` ở snapshot cuối, không lặp. Đọc trọn thư mục mỗi nhịp, không cắt theo ngày.
- `vungGanDay(dot: Dot[], truoc: Date) → Set<string>`: vùng có snapshot trong 7 ngày trước `truoc`.
- `quyetDot(d: Dot, { dsVung, vungBiet, ganDay, now }) → { decision: "wait" } | { decision: "skip", reason, eligibleAt } | { decision: "run", snap, regions, missing, steps, eligibleAt }`;
  `steps: { step: string, snapshotId: string | null }[]`, bước nạp tên `nap`. `reason` ∈ `khong-phai-luot-hang-ngay | manifest-hong`.
- `eligibleAt`: vùng cuối đã có thì là giờ xong của nó; các vùng còn lại không vùng nào «gần đây» thì giờ xong snapshot cuối + 5 phút; còn lại + 60 phút.

- [ ] Viết ca `HVB-AC-2`, một dòng bảng cho mỗi ô trục A không phải lượt hằng ngày, manifest ghi ra thư mục tạm: thu thử, lọc vùng, thu số ở vùng đầu, thu số ở vùng khác, thiếu `finishedAt`, JSON hỏng cũ hơn 5 phút
  đều ra `skip` đúng `reason`; JSON hỏng mới 1 phút và thư mục chưa có manifest không ra dòng nào, ghi đủ manifest rồi thì được xét.
- [ ] Viết ca luật: vùng cuối xong → `run` ngay; vùng cuối luôn rỗng → chờ ở phút 4, `run` ở phút 6; thiếu vùng cuối thường có dữ liệu → chờ ở phút 59, `run` ở phút 61 kèm `missing`; vùng tắt giữa lượt; vùng
  mới bật ở giữa danh sách; bước nạp xếp theo danh sách vùng chứ không theo giờ hay chữ cái.
- [ ] Chiều đỏ trên bản sao: bỏ luật đoạn đầu → «đợt thử thành chạy»; bỏ phép kiểm chữ lạ → «đợt thu số thành chạy».
- [ ] Chạy `node --test pipeline/scripts/hang-viec-bong-thuan.test.mjs`, đỏ; viết mã; xanh. Commit.

### Task 3: Một nhịp bóng

Phục vụ E1, E3, E8 · `independent: false`

**Files:** Create `pipeline/hang-viec/bong.mjs`; Test `pipeline/scripts/hang-viec-bong.test.mjs`.

**Interfaces:** Consumes `docDot`, `quyetDot`, `vungGanDay`, `isRunnable`, `docLich`, `logCua`. Produces lệnh
`node pipeline/hang-viec/bong.mjs [--thu | --phat-lai | --bao-cao | --dat-moc "<lý do>"] [--snap <thư mục>] [--log <tệp>] [--luc <ISO>]`; `--luc` chỉ nhận khi `lyDoTuChoi(DATABASE_URL)` trả `null`.

Thứ tự một nhịp: chưa có bảng thì in `chưa áp 185`, thoát 0 → khoá `pg_try_advisory_xact_lock`, không được thì in `nhịp khác đang chạy`, thoát 0 → chưa có mốc thì ghi `marker` rồi thôi → **đối chiếu các quyết định cũ
trước, quyết đợt mới sau**, nên không nhịp nào so chính quyết định của nó → COMMIT. Danh sách vùng đọc bằng câu SQL của tệp bọc cộng `isRunnable`; `vungBiet` là mọi `group_key` của S06. Kết nối tối đa 5 giây, mỗi câu tối đa 10 giây, `lock_timeout` 2 giây.
`--thu` làm trọn rồi ROLLBACK; chưa có mốc thì in quyết định dự kiến của đợt gần nhất. Mọi câu in chỉ có mã S0x, tên vùng, giờ và số đếm.

- [ ] Viết ca `HVB-AC-1` gọi `bong.mjs` như tiến trình thật với `--luc`: đủ kịch bản và ba chiều đỏ của E1; thêm hai nhịp chạy song song ra một quyết định; thêm nhịp bù sau ba ngày nghỉ ra đủ đợt, đúng thứ tự `started_at`, dưới 5 giây trên 1.000 manifest.
- [ ] Viết ca `HVB-AC-3`: chạy bộ thu thật của S06 bằng ba biến môi trường sẵn có của nó: địa chỉ nguồn trỏ máy chủ giả cục bộ, gốc snapshot trỏ thư mục tạm, tắt trễ; tên biến và đường tệp rút lúc chạy từ chính bộ thu và tệp bọc. Lỗi 500 ở vùng giữa, ở vùng cuối, 429 giữa
  lượt; hai chiều đỏ của E3.
- [ ] Viết ca `HVB-AC-7`: đi cây import từ `bong.mjs`; chạy đủ năm chế độ dưới một vai DB chỉ được đọc và chỉ được ghi hai bảng; đếm dòng mọi bảng khác trước và sau; soi `pg_locks` giữa nhịp; nạp một snapshot giả lập bằng bước nạp S06 thật, có và không có bóng gọi liên tục, so từng ô.
  Chiều đỏ «bóng chạy việc»; bản sao giữ khoá ghi trên bảng nạp thì đỏ «bóng giữ khoá».
- [ ] Đỏ; viết mã; xanh. Commit.

### Task 4: Đối chiếu và báo cáo

Phục vụ E5, E6 · `independent: false`

**Files:** Create `pipeline/hang-viec/{doi-chieu,bao-cao}.mjs`; Modify `bong.mjs`; Test cả hai tệp thử.

**Interfaces — Produces:**
- `tachDoan(buf: Buffer) → Doan[]`, `Doan = { no, regions: string[], snap: string[], ok: string[], stepHashes: string[] }`; đoạn mở ở dòng `regions (source_groups): `; `stepHashes` là sha256 từng dòng `JOB STEP`, cùng cách băm với `doc.mjs`.
- `dongLuot(doan, { cuoiCung: boolean, snapCuoi: Date, buocCuoi: string, so, now }) → boolean`: có bước chế biến cuối, hoặc có đoạn kế, hoặc quá 3 giờ từ snapshot cuối.
- `doiChieu(q, doan: Doan[], so: Map<string, { step, exitCode }>, { now, ganDay }) → null | { result, reason, trace }`; `so` đọc từ `job_step_runs` theo `line_hash`. Dấu vết từng lý do theo bảng §3 của thiết kế; dòng `JOB STEP` có trong
  log mà chưa có trong sổ thì trả `null`, chờ nhịp sau.
- `baoCao({ moc, batches, doan, so, now }) → { ma: 0 | 1 | 4, dong: string[] }`, hàm thuần. Bỏ sót là lượt đã đóng, có snapshot, không có dòng `run`, và đã quá `eligibleAt` + 45 phút. Quyết định chưa so in ở dòng «chờ so», không tính vào 14.

- [ ] Viết ca `HVB-AC-5`: bảng viết trước, mỗi ô trục B một lượt; log sinh bằng `job_step` thật, nạp vào sổ bằng `nap.mjs`; số khẳng định bằng số ô. Thêm lượt dừng ở ba chỗ, hai lượt chồng nhau ra `khong-ro`, hai chiều đỏ của E5.
- [ ] Viết ca `HVB-AC-6`: mười ba dòng của E6, mỗi dòng một khẳng định mã thoát và một khẳng định con số; thêm hai dòng từ Review Focus: lệnh cũ xong mà bóng còn trong 60 phút chờ → bỏ sót 0; đợt bị bỏ qua mà lệnh cũ đã chế biến → bỏ sót 1, mã 1. Chiều đỏ đếm từ bảng của bóng.
- [ ] Đỏ; viết mã; xanh. Commit.

### Task 5: Móc vào lịch 15 phút

Phục vụ E9, E10, E13 · `independent: false`

**Files:** Modify `pipeline/so-luot-chay/chay.sh`, `pipeline/CLAUDE.md`, `docs/ops/canh-bao-day.md` (dòng `so-luot-chay`: thêm nghĩa mã 20, 21); Test `pipeline/scripts/hang-viec-bong.test.mjs`.

`chay.sh`: dòng `job_step …` giữ nguyên, cất mã vào `rc`; có đối số thì thoát `rc`; không có tệp `~/.config/onehub/hang-viec-bong.on` thì in một dòng «đang tắt» và thoát `rc`; còn lại chạy `perl -e 'alarm shift; exec @ARGV' 20 node …/hang-viec/bong.mjs`. Mã 142 thành 21, mã khác 0 thành 20,
mỗi mã một dòng gọi tên «hàng việc bóng». Đã thử 24/12: Node kẹt vòng lặp vẫn dừng đúng hạn với mã 142, không để lại tiến trình con.

Lịch này đang được bộ cảnh báo theo dõi: đỏ hai lượt liền là có báo. Vì vậy bóng hỏng cũng tới người, không nằm im 7 ngày. Ba điều kiện của giám sát, mỗi điều một ca có chiều đỏ:

| Điều kiện | Ca thử | Chiều đỏ trên bản sao |
|---|---|---|
| Mã bước nạp luôn thắng, 20 và 21 không che nó | nạp thoát 1, 2, 3 cùng lúc bóng hỏng và bóng treo: mã lịch là 1, 2, 3 | trả mã bóng trước thì đỏ «mã bóng che mã nạp» |
| Người trực biết là bóng, không phải lượt nạp hỏng | log có dòng «hàng việc bóng hỏng, sổ lượt chạy đã nạp xong»; dòng `so-luot-chay` ở `docs/ops/canh-bao-day.md` nói mã 20, 21 chỉ là bóng | bỏ chữ ấy ở log hay ở tài liệu thì đỏ «không gọi tên bóng» |
| Tắt công tắc là hết cảnh báo ở lượt sau | bóng hỏng hai lượt, bỏ tệp công tắc, lượt kế thoát 0 | bản sao vẫn gọi bóng khi đã tắt thì đỏ «tắt mà còn báo» |

**Giới hạn:** thân cảnh báo chỉ mang tên lịch, mã thoát và đường tới tài liệu trên; câu ấy sinh ở `scripts/lib/canh-bao/`, AC-7 cấm vòng này sửa. Vì vậy chữ «bóng» nằm ở tài liệu và log, không nằm trong thân cảnh báo.

- [ ] Viết ca `HVB-AC-8` gọi `chay.sh` của một bản chép cây, `HOME` riêng: năm ca cấy, nạp thoát 3, gọi kèm đối số, chiều đỏ gọi bóng trước bước nạp. Các ca chạy song song, mỗi ca một schema, để cả nhóm dưới một phút.
- [ ] Đỏ; sửa `chay.sh`; xanh. Chạy trọn bộ thử BT5 và BT6 (`slc_db`, `slm_db`), không sửa dòng nào. Commit.

### Task 6: Phát lại lịch sử, phép đo của hồ sơ, hồ sơ áp

Phục vụ E4, E7, E12 · `independent: false`

**Files:** Modify `bong.mjs` (`--phat-lai`, in JSON số đếm), `_acceptance/config.yaml` (năm khoá `hvb_*`); Create `_acceptance/hang-viec-chay-bong-s06/probes/{chep.mjs,lich-su.sh,dem-rieng.py,diff-vong.mjs,ho-so-ap.sh,ho-so-ap.mjs}`,
`_acceptance/hang-viec-chay-bong-s06/ap-may-thu.md`.

- [ ] `chep.mjs`: chép tới `~/.local/share/onehub/log-bt7/` chỉ `manifest.json` và bốn loại dòng log bóng đọc, cắt ở snapshot thứ 746; thư mục 700, tệp 600. Bản chép là tầng A và **chỉ ở Mac mini**, không sang M5.
  Cỡ khoảng **0,003 GB** (manifest 1,4 MB, log 1,6 MB, đo 24/12); không chép bảng nào của DB. Chạy khi giữ khoá `s4`. Xoá ngay sau khi PR gộp; `chep.mjs` dựng lại được từ bản gốc, bản gốc không bị chạm.
- [ ] `dem-rieng.py`: đếm lại từ đầu, không nhập mã Node nào. `lich-su.sh`: ba pha nhịp, đủ số và ba chiều đỏ của E4; thiếu bản chép thì thoát 3. Không cần DB; dưới một phút.
- [ ] `diff-vong.mjs` theo khuôn BT6, đủ E7. `ap-may-thu.md` đủ năm phần (lệnh áp, số chạy thử, sao lưu, cách lùi, lệnh kiểm), khối AP, BAT, LUI, KIEM giữa hai mốc, câu đo thời gian chế biến trước và sau, hạn giữ dữ liệu ở trên; `ho-so-ap.sh` chạy nguyên văn trên cụm dùng một lần, chiều đỏ thiếu một khối.
- [ ] Thêm vào Notes của hợp đồng: danh sách vùng từng lúc trong phát lại lấy từ log, vì DB không giữ lịch sử.
- [ ] Commit.

### Task 7: Chấm

- [ ] `/verify` cho pipeline; bốn bộ quét chỉ CI chạy, kèm `CI=true`; chạy khô đủ 13 phép đo.
- [ ] Lấy main khi giám sát gọi, ghi hai sha vào `diff-vong.json`, xin khoá `s4`, chấm trên Mac mini.

## Thứ tự và cách làm

Task 1 → 2 → 3 → 4 → 5 → 6 → 7, nối tiếp vì dùng chung giao diện. Làm trong một phiên, soát độc lập một lần ở cuối: các phần nhỏ, buộc vào nhau, chia thợ chỉ thêm bàn giao.
Sau gộp: áp 185 dưới khoá máy thu theo `ap-may-thu.md`, chạy `--thu`, rồi mới bật công tắc; xem `--bao-cao` sau một ngày, đọc kết luận từ ngày thứ 8.
