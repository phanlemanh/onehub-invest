### S4 round 1 — wf_677ad0f9-83e (33 agent, 144,271 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 35 | 37,452 | 70 | 2,422,022 | 3294 |
| review:bugs | claude-opus-5-6 | 5 | 15,989 | 12 | 404,142 | 219 |
| synthesize:report | claude-sonnet-5-6 | 4 | 14,572 | 8 | 222,138 | 78 |
| review:conventions | claude-opus-5-6 | 7 | 12,164 | 14 | 736,442 | 128 |
| review:measurement | claude-opus-5-6 | 5 | 9,284 | 10 | 345,499 | 81 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 7,633 | 6 | 113,289 | 55 |
| triage | claude-sonnet-5-6 | 2 | 4,091 | 4 | 50,202 | 25 |
| refute:chay-that.mjs | claude-sonnet-5-6 | 4 | 3,515 | 8 | 162,078 | 32 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 3 | 3,436 | 6 | 97,122 | 128 |
| refute:chay-that.mjs | claude-sonnet-5-6 | 4 | 3,260 | 8 | 166,775 | 35 |
| refute:e9.mjs | claude-sonnet-5-6 | 4 | 2,879 | 8 | 159,553 | 23 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,679 | 4 | 7,072 | 395 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 2,555 | 10 | 155,850 | 874 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,171 | 4 | 46,898 | 13 |
| refute:e9.mjs | claude-sonnet-5-6 | 4 | 2,117 | 8 | 159,425 | 22 |
| refute:pipeline-that-chia.test.mjs | claude-sonnet-5-6 | 4 | 2,053 | 8 | 149,010 | 18 |
| refute:pipeline-that-chia.test.mjs | claude-sonnet-5-6 | 4 | 1,996 | 8 | 153,766 | 17 |
| refute:e9.mjs | claude-sonnet-5-6 | 3 | 1,803 | 6 | 99,338 | 16 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,769 | 4 | 46,902 | 14 |
| refute:e9.mjs | claude-sonnet-5-6 | 2 | 1,585 | 4 | 42,509 | 13 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 1,368 | 6 | 55,635 | 631 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,133 | 4 | 46,937 | 80 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,127 | 4 | 46,813 | 30 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,066 | 4 | 46,882 | 246 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 994 | 4 | 46,897 | 241 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 980 | 4 | 46,813 | 26 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 953 | 4 | 46,813 | 20 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 938 | 4 | 46,813 | 34 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 636 | 4 | 46,813 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 574 | 4 | 46,900 | 27 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 563 | 4 | 46,813 | 6 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 554 | 4 | 46,813 | 7 |
| capture:provenance | claude-sonnet-5-6 | 2 | 382 | 4 | 42,016 | 4 |


wall: 6125s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 60,948 | 3,346,808 | 5981 | 01:26:27 | 03:06:08 |
| review | 3 | 37,437 | 1,486,083 | 221 | 01:26:27 | 01:30:07 |
| baseline | 1 | 7,633 | 113,289 | 55 | 01:26:27 | 01:27:22 |
| triage | 1 | 4,091 | 50,202 | 25 | 03:06:08 | 03:06:33 |
| refute | 8 | 19,208 | 1,092,454 | 36 | 03:06:33 | 03:07:09 |
| capture | 1 | 382 | 42,016 | 4 | 03:07:09 | 03:07:14 |
| synthesize | 1 | 14,572 | 222,138 | 78 | 03:07:14 | 03:08:32 |

- **claude-haiku-5-5**: 18 agent · 74 calls · out 60,948 · in 148 · cache_read 3,346,808 · cache_create 988,618
- **claude-opus-5-6**: 3 agent · 17 calls · out 37,437 · in 36 · cache_read 1,486,083 · cache_create 456,987
- **claude-sonnet-5-6**: 12 agent · 40 calls · out 45,886 · in 80 · cache_read 1,520,099 · cache_create 770,855

### S4 round 2 — wf_845e3df9-0c6 (26 agent, 131,413 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 31 | 33,834 | 62 | 2,076,910 | 2948 |
| review:bugs | claude-opus-5-6 | 7 | 16,826 | 16 | 723,843 | 155 |
| review:conventions | claude-opus-5-6 | 9 | 16,018 | 18 | 1,078,290 | 151 |
| synthesize:report | claude-sonnet-5-6 | 4 | 13,830 | 8 | 239,042 | 78 |
| review:measurement | claude-opus-5-6 | 6 | 8,299 | 14 | 551,954 | 69 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 7,633 | 6 | 113,367 | 55 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 6 | 3,969 | 12 | 214,053 | 863 |
| refute:chay-that.mjs | claude-sonnet-5-6 | 5 | 3,484 | 10 | 237,665 | 31 |
| triage | claude-sonnet-5-6 | 2 | 3,421 | 4 | 48,450 | 21 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 3,298 | 4 | 46,921 | 319 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 2,749 | 4 | 46,921 | 93 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,715 | 4 | 7,072 | 399 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,045 | 10 | 154,967 | 742 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,774 | 4 | 46,937 | 12 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,750 | 4 | 46,941 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,659 | 4 | 46,939 | 30 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,251 | 4 | 46,852 | 78 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,157 | 4 | 46,976 | 68 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,156 | 4 | 46,852 | 29 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 907 | 4 | 46,852 | 19 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 848 | 4 | 46,852 | 35 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 660 | 4 | 46,852 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 644 | 4 | 46,936 | 245 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 559 | 4 | 46,852 | 5 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 552 | 4 | 46,852 | 7 |
| capture:provenance | claude-sonnet-5-6 | 2 | 375 | 4 | 42,055 | 4 |


wall: 5948s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 61,527 | 3,109,537 | 5814 | 04:16:21 | 05:53:16 |
| review | 3 | 41,143 | 2,354,087 | 156 | 04:16:21 | 04:18:58 |
| baseline | 1 | 7,633 | 113,367 | 55 | 04:16:21 | 04:17:17 |
| triage | 1 | 3,421 | 48,450 | 21 | 05:53:16 | 05:53:36 |
| refute | 1 | 3,484 | 237,665 | 31 | 05:53:36 | 05:54:07 |
| capture | 1 | 375 | 42,055 | 4 | 05:54:07 | 05:54:11 |
| synthesize | 1 | 13,830 | 239,042 | 78 | 05:54:11 | 05:55:30 |

- **claude-haiku-5-5**: 18 agent · 72 calls · out 61,527 · in 144 · cache_read 3,109,537 · cache_create 992,501
- **claude-opus-5-6**: 3 agent · 22 calls · out 41,143 · in 48 · cache_read 2,354,087 · cache_create 511,009
- **claude-sonnet-5-6**: 5 agent · 16 calls · out 28,743 · in 32 · cache_read 680,579 · cache_create 345,585

### S4 round 3 — wf_568b3790-096 (25 agent, 137,743 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 35 | 35,146 | 70 | 2,391,955 | 3389 |
| review:bugs | claude-opus-5-6 | 10 | 17,419 | 22 | 1,337,443 | 328 |
| synthesize:report | claude-sonnet-5-6 | 6 | 16,475 | 12 | 502,535 | 93 |
| review:conventions | claude-opus-5-6 | 9 | 14,948 | 20 | 1,171,066 | 129 |
| review:measurement | claude-opus-5-6 | 5 | 12,366 | 10 | 381,798 | 106 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 7,631 | 6 | 113,295 | 54 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 8 | 6,144 | 16 | 378,478 | 417 |
| triage | claude-sonnet-5-6 | 2 | 4,995 | 4 | 50,172 | 30 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 3,830 | 14 | 271,458 | 1010 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,643 | 4 | 7,072 | 397 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 2,423 | 8 | 105,521 | 636 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,824 | 4 | 46,908 | 43 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,766 | 4 | 46,910 | 13 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,251 | 4 | 46,945 | 64 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,140 | 4 | 46,821 | 30 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 1,068 | 4 | 46,821 | 38 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 990 | 4 | 46,905 | 246 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 989 | 4 | 46,821 | 23 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 853 | 4 | 46,906 | 8 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 780 | 4 | 46,890 | 86 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 763 | 4 | 46,821 | 10 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 733 | 4 | 46,821 | 132 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 633 | 4 | 46,821 | 6 |
| machine:bash _acceptance/pipeline-that-chia-phan | claude-haiku-5-5 | 2 | 551 | 4 | 46,821 | 8 |
| capture:provenance | claude-sonnet-5-6 | 2 | 382 | 4 | 42,024 | 4 |


wall: 6578s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 63,527 | 3,763,695 | 6450 | 10:27:59 | 12:15:30 |
| review | 3 | 44,733 | 2,890,307 | 329 | 10:27:59 | 10:33:29 |
| baseline | 1 | 7,631 | 113,295 | 54 | 10:27:59 | 10:28:53 |
| triage | 1 | 4,995 | 50,172 | 30 | 12:15:31 | 12:16:00 |
| capture | 1 | 382 | 42,024 | 4 | 12:16:00 | 12:16:04 |
| synthesize | 1 | 16,475 | 502,535 | 93 | 12:16:04 | 12:17:37 |

- **claude-haiku-5-5**: 18 agent · 82 calls · out 63,527 · in 164 · cache_read 3,763,695 · cache_create 1,008,479
- **claude-opus-5-6**: 3 agent · 24 calls · out 44,733 · in 52 · cache_read 2,890,307 · cache_create 587,307
- **claude-sonnet-5-6**: 4 agent · 13 calls · out 29,483 · in 26 · cache_read 708,026 · cache_create 301,969

