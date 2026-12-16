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

### S4 round 2 — wf_826c8048-708 (17 agent, 87,974 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 41 | 40,048 | 82 | 3,194,722 | 3952 |
| review:bugs | claude-opus-5-5 | 13 | 10,105 | 28 | 722,348 | 100 |
| review:measurement | claude-opus-5-5 | 6 | 7,321 | 12 | 282,642 | 68 |
| review:conventions | claude-opus-5-5 | 11 | 6,883 | 24 | 829,425 | 69 |
| synthesize:report | claude-sonnet-5-5 | 2 | 5,580 | 4 | 51,509 | 30 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,581 | 6 | 91,546 | 37 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,666 | 4 | 3,527 | 337 |
| machine:node --test pipeline/lib/anh-cong-khai.t | claude-haiku-5-5 | 2 | 2,264 | 4 | 41,941 | 11 |
| triage | claude-sonnet-5-5 | 2 | 2,163 | 4 | 41,136 | 16 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,043 | 4 | 3,527 | 574 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,183 | 4 | 41,500 | 26 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,133 | 4 | 41,540 | 45 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 760 | 4 | 41,498 | 5 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 694 | 4 | 41,502 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 569 | 4 | 3,527 | 575 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 563 | 4 | 41,497 | 228 |
| capture:provenance | claude-sonnet-5-5 | 2 | 418 | 4 | 36,693 | 5 |


wall: 5803s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 3,581 | 91,546 | 37 | 21:37:19 | 21:37:55 |
| machine | 10 | 51,923 | 3,454,781 | 5750 | 21:37:19 | 23:13:09 |
| review | 3 | 24,309 | 1,834,415 | 102 | 21:37:19 | 21:39:00 |
| triage | 1 | 2,163 | 41,136 | 16 | 23:13:09 | 23:13:25 |
| capture | 1 | 418 | 36,693 | 5 | 23:13:25 | 23:13:31 |
| synthesize | 1 | 5,580 | 51,509 | 30 | 23:13:31 | 23:14:02 |

- **claude-haiku-5-5**: 10 agent · 59 calls · out 51,923 · in 118 · cache_read 3,454,781 · cache_create 582,008
- **claude-opus-5-5**: 3 agent · 30 calls · out 24,309 · in 64 · cache_read 1,834,415 · cache_create 250,472
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 11,742 · in 18 · cache_read 220,884 · cache_create 203,357

