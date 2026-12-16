### S4 vòng 1 (M5, chấm lại sau sửa sharp) — wf_6229ff30-f55 (17 agent, 93,909 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 41 | 40,519 | 82 | 2,693,089 | 3976 |
| review:bugs | claude-opus-5-5 | 14 | 10,608 | 30 | 869,897 | 106 |
| review:measurement | claude-opus-5-5 | 8 | 9,796 | 18 | 521,285 | 92 |
| review:conventions | claude-opus-5-5 | 16 | 8,807 | 32 | 1,037,272 | 92 |
| synthesize:report | claude-sonnet-5-5 | 2 | 4,855 | 4 | 49,747 | 28 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,717 | 8 | 90,584 | 659 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,586 | 6 | 91,564 | 206 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,782 | 4 | 3,527 | 340 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,022 | 4 | 3,527 | 592 |
| triage | claude-sonnet-5-5 | 2 | 1,733 | 4 | 40,332 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,182 | 4 | 41,898 | 19 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 984 | 4 | 41,796 | 52 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 888 | 4 | 41,754 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 787 | 4 | 41,758 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 678 | 4 | 41,753 | 241 |
| machine:node --test pipeline/lib/anh-cong-khai.t | claude-haiku-5-5 | 2 | 539 | 4 | 41,948 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 426 | 4 | 36,948 | 5 |


wall: 5939s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 3,586 | 91,564 | 206 | 13:01:32 | 13:04:58 |
| machine | 10 | 54,098 | 3,041,634 | 5891 | 13:01:32 | 14:39:43 |
| review | 3 | 29,211 | 2,428,454 | 107 | 13:01:32 | 13:03:19 |
| triage | 1 | 1,733 | 40,332 | 14 | 14:39:43 | 14:39:57 |
| capture | 1 | 426 | 36,948 | 5 | 14:39:57 | 14:40:03 |
| synthesize | 1 | 4,855 | 49,747 | 28 | 14:40:03 | 14:40:31 |

- **claude-haiku-5-5**: 10 agent · 61 calls · out 54,098 · in 122 · cache_read 3,041,634 · cache_create 572,995
- **claude-opus-5-5**: 3 agent · 38 calls · out 29,211 · in 80 · cache_read 2,428,454 · cache_create 274,444
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 10,600 · in 18 · cache_read 218,591 · cache_create 200,467

