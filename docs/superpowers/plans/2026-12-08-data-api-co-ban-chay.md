# Kế hoạch: data-api-co-ban-chay (AH2)

Hàng T2, làm tuần tự (một tệp cấu hình, hai lệnh kiểm). Mã đã viết cùng lúc chẩn đoán ở S1 (đo trước khi chọn).

| Task | Files | Verify | Phục vụ | independent |
|---|---|---|---|---|
| 1. vercel.json bỏ khối `functions`, ghim `framework: "hono"` | `data-api/vercel.json` | `cd data-api && node scripts/kiem-vercel-build.mjs` ô goc | E1 | false |
| 2. Lệnh kiểm bản chạy (`/health` + phiên bản kỳ vọng, 401) | `data-api/scripts/kiem-ban-chay.sh` | ô goc-phuc-vu, do-phien-ban, do-cau-hinh, do-mo | E2, E3, E4 | false |
| 3. Dựng thử tại máy + sáu ô đỏ đối chứng | `data-api/scripts/kiem-vercel-build.mjs` | đủ 8 ô | E1–E4 | false |
| 4. README mục Vercel: dựng thử, kiểm, `vercel rollback`, `vercel promote` | `data-api/README.md` | `node _acceptance/data-api-co-ban-chay/probes/pham-vi.mjs` | E5 | false |
| 5. Đầu dò phạm vi + khoá executor | `_acceptance/data-api-co-ban-chay/probes/pham-vi.mjs`, `_acceptance/config.yaml` | đủ 9 ô | E5 | false |

Sau gộp (không thuộc vòng): GS đẩy data-api sang kho công khai, chạy AC-6 theo `reason` của E6; AC-7 chờ lời Mạnh.
