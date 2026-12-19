# Qwen4-35B-A3B trên M5 Max: tốc độ trả token và phiên đồng thời (10/12/2026)

Chỉ đo tốc độ, bộ nhớ và nhiệt; chưa chấm chất lượng câu trả lời. Đo trên máy M5, 10/12/2026.

Bối cảnh: từ MH1 (21/11) agent làn Claude chạy Haiku cloud, backend `qwen` đã gỡ (ROADMAP mục 6). Số đo này là dữ liệu cho lần cân nhắc model local sau; nó không đổi quyết định MH1. Bản gốc, script đo và kết quả thô nằm ở kho riêng `~/dev/model` trên M5 (`bench/QWEN4.md`, commit `53d9aa4`).

**Tóm tắt.** Một phiên: decode 60–80 tok/s (MTP n=2), giữ được **60 tok/s ở 245k context**; prefill ~1000–1600 tok/s.
Đồng thời: tổng throughput bão hoà ở **~120–130 tok/s** (chat) dù tăng phiên; **8 phiên chat còn ~22 tok/s mỗi phiên khi
máy mát, ~16 tok/s sau khi hạ xung**. Với tải agent (prompt ~20k), prefill là nút thắt: **4 phiên đã chờ token đầu ~1 phút**.
MTP có lợi khi ≤2 phiên, **có hại từ 8 phiên**. RAM không bao giờ là giới hạn (đỉnh 71 GB / 128 GB, không swap).

## Cấu hình đo

- Máy: MacBook Pro Mac17,7, M5 Max (GPU 40 core, CPU 6S+12P), 128 GB, cắm sạc, **powermode 2 (High Power)**.
- Model: `unsloth/Qwen4-35B-A3B-GGUF` UD-Q6_K (47,4 GiB) + mmproj-BF16, ở `~/models/qwen4-35b-a3b`.
- Runtime: **llama.cpp b13129 (commit 79fb307) tự build** ở `~/dev/llama.cpp/build/bin`, vì Homebrew mới có b12977
  (bản này bỏ đầu MTP mà không báo). Server: `-c 262144 -kvu -fa on --lazy-mode off --reasoning off --jinja`, thêm
  `--spec-type draft-mtp --spec-draft-n-max N` khi đo MTP; `-np 1` cho nhóm B, `-np 16` cho nhóm C/D.
- **Colima (Docker VM 96 GiB) được tạm dừng** suốt lúc đo. Để nó chạy, nạp model đã đẩy swap lên 26 GB và tiến trình canh
  bộ nhớ phải kill `llama-bench`. Muốn đo lại thì dừng Colima trước.
- Prompt: văn bản `*.md` của mã nguồn llama.cpp (`BENCH_CORPUS=~/dev/llama.cpp`), muối ngẫu nhiên ở đầu để không trúng cache.
  Thinking tắt. Số token là số server báo (`usage`).

## A. Trần phần cứng (`llama-bench`, `llama-batched-bench`, không qua HTTP)

| test | tok/s |
|---|---:|
| prefill 512 | 2459 ± 10 |
| prefill 4096 | 2040 ± 94 |
| prefill 32768 | 1486 ± 137 |
| decode 128 | 68,5 ± 5,8 |
| decode 512 | 61,9 ± 2,6 |

Batched (mỗi phiên prompt 2048 + sinh 256, không MTP):

| số phiên | decode tổng | decode mỗi phiên | prefill tổng |
|---:|---:|---:|---:|
| 1 | 60 | 60 | 2044 |
| 2 | 84 | 42 | 1169 |
| 4 | 129 | 32 | 1230 |
| 8 | 177 | 22 | 1272 |
| 16 | 204 | 12,7 | 1248 |

Decode tổng tăng chậm dần: gấp 16 lần số phiên chỉ được 3,4 lần throughput. Prefill nhiều chuỗi cùng lúc không nhanh hơn
một chuỗi (~1250 tok/s).

## B. Một phiên, theo độ dài context (`bench.py`, 400 token ra)

Ở mức ≤8k là trung bình 2 lần đo.

| ctx thật | TTFT | prefill t/s | decode không MTP | decode MTP n=2 | decode MTP n=3 |
|---:|---:|---:|---:|---:|---:|
| ~0,7k | 0,3–0,7 s | 1300–1750 | 66,6 | 74,6 | 66,0 |
| ~5–7k | 4–6,5 s | 1100–1300 | 62,3 | 76,9 | 68,3 |
| ~17k | 13–16 s | 1140–1230 | 61,6 | **81,1** | 70,9 |
| ~34k | 29–30 s | 1100–1190 | 60,2 | 76,1 | 67,7 |
| ~66–79k | 59–70 s | 1070–1130 | 57,9 | 69,6 | 60,7 |
| ~132–146k | 127–135 s | 1010–1080 | 52,9 | 63,9 | 59,3 |
| **~245–249k** | **248–250 s** | **~990** | **48,7** | **59,7** | — |

- **MTP n=2 nhanh hơn không MTP 20–25%** ở mọi độ dài. n=3 kém n=2 (đầu MTP đoán trúng ~0,6 ở n=2).
- Decode chỉ giảm ~25% từ 1k tới 245k. Prefill gần như phẳng ~1000–1200 tok/s.
- Bộ nhớ toàn máy 49–58 GB ở mọi mức, kể cả 245k (KV cấp sẵn cho 262k ngay lúc khởi động).
- So với Qwen3.8-27B qua MTPLX (đo 18–19/10 trên cùng máy): ở ~105–167k, 27B có TTFT 517–856 s và decode 11–12 tok/s; Qwen4 ở 245k là
  TTFT 248 s và decode 60 tok/s.

## C. Phiên đồng thời qua HTTP (`concurrency.py`, server `-np 16`)

N request bắn cùng lúc, mỗi request prompt riêng. "Tổng" = token ra / thời gian từ request đầu tới request cuối (gồm cả
thời gian prefill). Trung bình 2 vòng (chat) hoặc 1 vòng (agent).

**Chat** (vào ~2k, ra 500):

| N | tổng t/s (MTP2 / không) | mỗi phiên tb (MTP2 / không) | phiên chậm nhất | TTFT p95 (MTP2 / không) |
|---:|---:|---:|---:|---:|
| 1 | 61 / 53 | **80 / 65** | — | 2,0 / 2,0 s |
| 2 | 84 / 73 | **57 / 47** | 55 / 47 | 2,9 / 3,1 s |
| 4 | 90 / 96 | 36 / 35 | 31 / 32 | 8,8 / 6,8 s |
| 8 | 91 / **122** | 15,6 / **22,2** | 13 / 18 | 14 / 12,7 s |
| 16 | 116 / **131** | 11 / 11,8 | 8,4 / 9,1 | 31 / 27 s |

**Agent** (vào ~17–33k, ra tới 1000):

| N | tổng t/s (MTP2 / không) | mỗi phiên tb (MTP2 / không) | phiên chậm nhất | TTFT p50 / p95 (không MTP) |
|---:|---:|---:|---:|---:|
| 1 | 24 / 27 | 75 / 63 | — | 17 / 17 s |
| 2 | 24 / 30 | 37 / 37 | 22 / 29 | 20 / 31 s |
| 4 | 33 / 33 | 21 / 20 | 12 / 11 | 52 / 67 s |
| 8 | 31 / 33 | 8,7 / 10,7 | 4,5 / 4,2 | 102 / 152 s |

- **MTP lợi ở 1–2 phiên, hoà ở 4, lỗ từ 8** (chat N=8: 91 so với 122 tok/s tổng). Batch lớn thì draft bị từ chối tốn
  compute của mọi phiên.
- Tổng qua HTTP thấp hơn `llama-batched-bench` (122 so với 177 ở N=8), vì prefill của phiên mới chen vào decode của phiên cũ.
- **Agent bị prefill chặn:** 8 phiên × ~20k = ~160k token prefill ở ~1250 tok/s ≈ 2 phút trước khi phiên cuối có token đầu.
  Phiên nào decode trùng lúc phiên khác prefill thì tụt còn 4 tok/s.
- Bộ nhớ toàn máy đỉnh 71 GB (chat N=16, MTP2). Không swap.

## E. Ổn định khi nhiều phiên

154 request ở nhóm C và 224 request ở nhóm D: **0 lỗi**, **0 lần lẫn nội dung giữa các phiên** (mỗi phiên có một mã riêng
trong system message, phải ghi ở dòng đầu; không phiên nào chứa mã của phiên khác), **0 lần lọt phần thinking** khi đã tắt.
Lưu ý: model bỏ qua yêu cầu ghi mã nếu nó nằm cuối prompt người dùng; đặt trong system message thì tuân thủ 100%.

## D. Tải bền 15 phút (chat, 8 phiên liên tục, không MTP, macmon mỗi giây)

| phút | tổng t/s | decode mỗi phiên | xung GPU | GPU W | hệ thống W | nhiệt GPU |
|---|---:|---:|---:|---:|---:|---:|
| 0–2 | 138–157 | 22–26 | 1466 → 1241 MHz | 39 → 26 | 100 → 79 | 76 → 86°C |
| 3–4 | 116–119 | 18–20 | 1098 → 1005 | 21 → 17 | 63 → 55 | 77 → 72 |
| 5–14 | 106–123 | 15,6–17,1 | 970–1034 | 16–18 | 52–56 | ~68 |

- 224 request, 0 lỗi; trung bình cả 15 phút **122 tok/s tổng**.
- **Vẫn bị hạ xung dù ở High Power:** sau ~3 phút, xung GPU giảm ~30% (1466 → ~1000 MHz), công suất GPU còn ~17 W. Tổng
  throughput ổn định thấp hơn đỉnh ~25%, decode mỗi phiên từ ~25 xuống ~16 tok/s. Quạt đã ở ~7535/7826 rpm (96%) suốt.
- Hệ thống tiêu tới ~100 W lúc đầu. Pin không được đo lần này (máy đang giữ 80%, "not charging").

## Khuyến nghị

- **Dùng một mình (1–2 phiên): bật MTP n=2.** 75–80 tok/s ở context ngắn, ~60 tok/s ở 245k.
- **Phục vụ nhiều phiên: tắt MTP** và đặt `-np` theo tải:
  - chat: tới **8 phiên** vẫn ≥16 tok/s mỗi phiên kể cả khi máy nóng, TTFT ~5–13 s;
  - agent prompt ~20k: **2 phiên** là thực tế (TTFT ~30 s); 4 phiên đã chờ ~1 phút cho token đầu.
- Không cần dè RAM cho Qwen4: 16 slot chung 262k KV vẫn dưới 71 GB. Giới hạn là compute và nhiệt, không phải bộ nhớ.
- Muốn đo lại cho sạch thì **dừng Colima** (VM 96 GiB) trước.

## Tái tạo

```bash
export BENCH_CORPUS=~/dev/llama.cpp
# B: server -np 1 o :8081 roi
python3 bench/bench.py B-np1-mtp2 --base http://127.0.0.1:8081 --proc 'llama-server.*8081' --ctx 1000,8000,32000,64000,128000,250000
# C/E: server -np 16
python3 bench/concurrency.py C-chat --shape chat --n 1,2,4,8,16 --rounds 2 --label np16-mtp2
python3 bench/concurrency.py C-agent --shape agent --n 1,2,4,8 --rounds 1 --label np16-mtp2
# D: kem `macmon pipe -i 1000 > bench/results/D-macmon.jsonl`
python3 bench/concurrency.py D-sustained --shape chat --n 8 --duration 900 --label np16-none
```

Chạy trong `~/dev/model`. Kết quả thô nằm ở `~/dev/model/bench/results/` (gitignore): `A-*.md`, `B-np1-*.jsonl`, `C-chat.jsonl`, `C-agent.jsonl`,
`D-sustained.jsonl`, `D-macmon.jsonl`, `server-*.log`.

**Lỗi đã biết của `bench.py`:** nó ước lượng ký tự/token từ một prompt khởi động 4k ký tự. Với văn bản llama.cpp, ước lượng
lệch ~2 lần (1,84 so với ~3,3 thật), nên mức đặt "128000" ra ~70–80k token thật. Số liệu vẫn đúng vì ghi số token server
báo. `concurrency.py` dùng prompt khởi động 60k ký tự nên không bị lỗi này.
