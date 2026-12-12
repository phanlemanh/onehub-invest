### S4 vòng 4 — M5.chấm-1 (wf_14cbe511-e18) — wf_14cbe511-e18 (23 agent, 127,656 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 37 | 39,608 | 74 | 2,325,521 | 3431 |
| review:bugs | claude-opus-5-5 | 23 | 18,904 | 46 | 1,997,331 | 184 |
| review:measurement | claude-opus-5-5 | 7 | 11,708 | 14 | 409,150 | 109 |
| review:conventions | claude-opus-5-5 | 14 | 9,521 | 28 | 987,554 | 94 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 9 | 9,417 | 18 | 377,660 | 658 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,653 | 6 | 103,867 | 74 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,548 | 4 | 54,031 | 40 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 5,372 | 8 | 132,554 | 144 |
| triage | claude-sonnet-5-5 | 2 | 3,207 | 4 | 42,287 | 23 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,465 | 4 | 6,988 | 512 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,279 | 4 | 41,589 | 23 |
| machine:node --test scripts/chuoi-ket-noi-gia.te | claude-haiku-5-5 | 2 | 1,142 | 4 | 41,485 | 8 |
| machine:bash db/db-thu.sh oneinvest_suite_ht50 - | claude-haiku-5-5 | 2 | 1,066 | 4 | 6,988 | 321 |
| machine:node _acceptance/chuoi-ket-noi-gia-khong | claude-haiku-5-5 | 2 | 1,037 | 4 | 41,512 | 8 |
| machine:node _acceptance/chuoi-ket-noi-gia-khong | claude-haiku-5-5 | 2 | 958 | 4 | 41,512 | 75 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 908 | 4 | 41,629 | 41 |
| machine:node _acceptance/chuoi-ket-noi-gia-khong | claude-haiku-5-5 | 2 | 843 | 4 | 41,508 | 19 |
| machine:bash db/db-thu.sh oneinvest_suite_ht50b | claude-haiku-5-5 | 2 | 796 | 4 | 41,540 | 16 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 788 | 4 | 41,587 | 6 |
| machine:node _acceptance/chuoi-ket-noi-gia-khong | claude-haiku-5-5 | 2 | 712 | 4 | 41,512 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 703 | 4 | 41,591 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 690 | 4 | 41,577 | 300 |
| capture:provenance | claude-sonnet-5-5 | 2 | 331 | 4 | 36,816 | 4 |


wall: 5186s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,653 | 103,867 | 74 | 14:13:22 | 14:14:36 |
| machine | 16 | 67,784 | 3,306,753 | 5119 | 14:13:22 | 15:38:41 |
| review | 3 | 40,133 | 3,394,035 | 185 | 14:13:22 | 14:16:27 |
| triage | 1 | 3,207 | 42,287 | 23 | 15:38:41 | 15:39:04 |
| capture | 1 | 331 | 36,816 | 4 | 15:39:04 | 15:39:08 |
| synthesize | 1 | 7,548 | 54,031 | 40 | 15:39:08 | 15:39:48 |

- **claude-haiku-5-5**: 16 agent · 76 calls · out 67,784 · in 152 · cache_read 3,306,753 · cache_create 758,354
- **claude-opus-5-5**: 3 agent · 44 calls · out 40,133 · in 88 · cache_read 3,394,035 · cache_create 324,661
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 19,739 · in 18 · cache_read 237,001 · cache_create 213,629

