### S4 vòng 1 — wf_e6fe689f-e94 (20 agent, 61,813 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:conventions | claude-opus-5-5 | 13 | 9,047 | 28 | 844,983 | 87 |
| review:bugs | claude-opus-5-5 | 6 | 8,550 | 12 | 305,745 | 79 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,121 | 4 | 52,246 | 40 |
| review:measurement | claude-opus-5-5 | 7 | 6,549 | 18 | 434,376 | 61 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 17 | 6,389 | 34 | 696,874 | 1816 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 14 | 6,224 | 28 | 553,531 | 1789 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,323 | 6 | 93,272 | 28 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,439 | 4 | 3,527 | 571 |
| triage | claude-sonnet-5-5 | 2 | 2,120 | 4 | 41,322 | 16 |
| refute:cong-anh.ts | claude-sonnet-5-5 | 2 | 1,578 | 4 | 37,338 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,273 | 4 | 41,497 | 27 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 999 | 4 | 41,495 | 7 |
| machine:node --test pipeline/lib/anh-cong-khai.t | claude-haiku-5-5 | 2 | 902 | 4 | 41,790 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 892 | 4 | 41,499 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 866 | 4 | 41,537 | 43 |
| machine:git diff --exit-code --stat 91de1e894864 | claude-haiku-5-5 | 2 | 595 | 4 | 41,814 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 591 | 4 | 41,494 | 224 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 550 | 4 | 3,527 | 566 |
| machine:cd agent && node --import tsx --test tes | claude-haiku-5-5 | 2 | 495 | 4 | 41,719 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 310 | 4 | 36,687 | 5 |


wall: 5125s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,323 | 93,272 | 28 | 03:46:00 | 03:46:28 |
| machine | 12 | 22,215 | 1,590,304 | 5051 | 03:46:00 | 05:10:11 |
| review | 3 | 24,146 | 1,585,104 | 87 | 03:46:00 | 03:47:26 |
| triage | 1 | 2,120 | 41,322 | 16 | 05:10:11 | 05:10:27 |
| refute | 1 | 1,578 | 37,338 | 13 | 05:10:27 | 05:10:40 |
| capture | 1 | 310 | 36,687 | 5 | 05:10:40 | 05:10:44 |
| synthesize | 1 | 7,121 | 52,246 | 40 | 05:10:45 | 05:11:25 |

- **claude-opus-5-5**: 3 agent · 26 calls · out 24,146 · in 58 · cache_read 1,585,104 · cache_create 262,789
- **claude-sonnet-5-5**: 5 agent · 11 calls · out 15,452 · in 22 · cache_read 260,865 · cache_create 250,053
- **claude-haiku-5-5**: 12 agent · 51 calls · out 22,215 · in 102 · cache_read 1,590,304 · cache_create 644,368

