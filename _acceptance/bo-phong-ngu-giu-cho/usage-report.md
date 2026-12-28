<!-- hao phí từng lượt chấm, máy sinh bằng wf-usage.mjs -->

### S4 vòng 2 — wf_d3ba83a7-33c (26 agent, 224,624 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 86 | 94,248 | 172 | 8,899,603 | 8760 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 20 | 19,280 | 40 | 1,216,447 | 1596 |
| review:bugs | claude-opus-5-6 | 12 | 19,194 | 24 | 2,066,346 | 166 |
| review:measurement | claude-opus-5-6 | 9 | 17,722 | 18 | 1,167,611 | 155 |
| review:conventions | claude-opus-5-6 | 10 | 15,560 | 20 | 1,339,051 | 135 |
| synthesize:report | claude-sonnet-5-6 | 4 | 11,170 | 8 | 233,454 | 60 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 8,427 | 6 | 119,092 | 66 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 12 | 5,657 | 24 | 546,951 | 1340 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 9 | 5,417 | 18 | 388,535 | 1016 |
| triage | claude-sonnet-5-6 | 2 | 3,335 | 4 | 48,185 | 21 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,943 | 4 | 7,072 | 321 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 2,357 | 4 | 46,832 | 25 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 2,278 | 4 | 46,840 | 28 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,101 | 4 | 46,839 | 16 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 2,025 | 4 | 46,840 | 32 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,900 | 4 | 46,840 | 31 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,859 | 4 | 46,761 | 11 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,839 | 4 | 46,843 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,678 | 4 | 46,841 | 27 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,187 | 4 | 46,840 | 24 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 899 | 4 | 46,878 | 79 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 875 | 4 | 46,840 | 51 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 858 | 4 | 46,767 | 7 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 660 | 4 | 3,536 | 421 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 643 | 4 | 46,771 | 5 |
| capture:provenance | claude-sonnet-5-6 | 2 | 512 | 4 | 41,966 | 5 |


wall: 13883s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,427 | 119,092 | 66 | 23:37:53 | 23:38:59 |
| machine | 19 | 148,704 | 11,670,876 | 13797 | 23:37:53 | 03:27:51 |
| review | 3 | 52,476 | 4,573,008 | 168 | 23:37:53 | 23:40:42 |
| triage | 1 | 3,335 | 48,185 | 21 | 03:27:51 | 03:28:12 |
| capture | 1 | 512 | 41,966 | 5 | 03:28:12 | 03:28:17 |
| synthesize | 1 | 11,170 | 233,454 | 60 | 03:28:17 | 03:29:16 |

- **claude-haiku-5-5**: 19 agent · 157 calls · out 148,704 · in 314 · cache_read 11,670,876 · cache_create 1,201,216
- **claude-opus-5-6**: 3 agent · 31 calls · out 52,476 · in 62 · cache_read 4,573,008 · cache_create 764,631
- **claude-sonnet-5-6**: 4 agent · 11 calls · out 23,444 · in 22 · cache_read 442,697 · cache_create 260,592


### S4 vòng 3 — wf_2e4afc54-2b9 (26 agent, 155,558 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 43 | 45,957 | 86 | 3,278,703 | 4308 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 19 | 18,299 | 38 | 1,063,773 | 1488 |
| review:conventions | claude-opus-5-6 | 11 | 15,639 | 22 | 1,705,340 | 142 |
| review:measurement | claude-opus-5-6 | 10 | 14,089 | 20 | 1,193,085 | 118 |
| review:bugs | claude-opus-5-6 | 8 | 13,237 | 16 | 1,194,210 | 120 |
| synthesize:report | claude-sonnet-5-6 | 3 | 10,257 | 6 | 131,332 | 56 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 8,426 | 6 | 115,562 | 62 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 5,428 | 20 | 414,816 | 1235 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 2,941 | 12 | 211,795 | 850 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,712 | 4 | 7,072 | 538 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 2,324 | 4 | 46,897 | 33 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,955 | 4 | 46,889 | 22 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,845 | 4 | 46,821 | 9 |
| triage | claude-sonnet-5-6 | 2 | 1,610 | 4 | 45,811 | 11 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,486 | 4 | 46,897 | 27 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,275 | 4 | 46,897 | 22 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,223 | 4 | 46,938 | 108 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 1,075 | 4 | 46,897 | 36 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,001 | 4 | 46,898 | 307 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 848 | 4 | 46,831 | 7 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 822 | 4 | 46,827 | 7 |
| machine:bash _acceptance/bo-phong-ngu-giu-cho/pr | claude-haiku-5-5 | 2 | 808 | 4 | 46,897 | 55 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 699 | 4 | 46,903 | 12 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 621 | 4 | 46,899 | 10 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 588 | 4 | 46,901 | 29 |
| capture:provenance | claude-sonnet-5-6 | 2 | 393 | 4 | 42,023 | 4 |


wall: 9163s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 19 | 91,907 | 5,632,551 | 9091 | 04:18:13 | 06:49:44 |
| review | 3 | 42,965 | 4,092,635 | 142 | 04:18:13 | 04:20:35 |
| baseline | 1 | 8,426 | 115,562 | 62 | 04:18:13 | 04:19:15 |
| triage | 1 | 1,610 | 45,811 | 11 | 06:49:44 | 06:49:56 |
| capture | 1 | 393 | 42,023 | 4 | 06:49:56 | 06:50:00 |
| synthesize | 1 | 10,257 | 131,332 | 56 | 06:50:00 | 06:50:57 |

- **claude-haiku-5-5**: 19 agent · 108 calls · out 91,907 · in 216 · cache_read 5,632,551 · cache_create 1,085,095
- **claude-opus-5-6**: 3 agent · 29 calls · out 42,965 · in 58 · cache_read 4,092,635 · cache_create 678,780
- **claude-sonnet-5-6**: 4 agent · 10 calls · out 20,686 · in 20 · cache_read 334,728 · cache_create 276,841

