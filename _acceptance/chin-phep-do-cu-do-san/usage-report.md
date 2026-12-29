### S4 round 1 — wf_75f0b19a-68a (30 agent, 118,827 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-6 | 8 | 22,382 | 16 | 940,893 | 175 |
| review:bugs | claude-opus-5-6 | 8 | 17,104 | 16 | 874,343 | 290 |
| synthesize:report | claude-sonnet-5-6 | 3 | 14,858 | 6 | 148,351 | 78 |
| review:conventions | claude-opus-5-6 | 7 | 11,676 | 14 | 647,469 | 100 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 11,152 | 6 | 123,554 | 102 |
| triage | claude-sonnet-5-6 | 2 | 7,045 | 4 | 51,053 | 42 |
| machine:env -u S06_DUOI_DO bash db/db-thu.sh one | claude-haiku-5-5 | 5 | 5,764 | 10 | 211,031 | 59 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 7 | 3,124 | 14 | 256,178 | 807 |
| machine:bash db/db-thu.sh oneinvest_suite_ht99 - | claude-haiku-5-5 | 3 | 3,004 | 6 | 100,055 | 109 |
| machine:env -u S06_DUOI_DO bash db/db-thu.sh one | claude-haiku-5-5 | 3 | 2,484 | 6 | 99,792 | 49 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,324 | 6 | 99,644 | 11 |
| machine:bash db/db-thu.sh oneinvest_suite_ht46 - | claude-haiku-5-5 | 3 | 2,216 | 6 | 99,734 | 25 |
| machine:bash db/db-thu.sh oneinvest_suite_ht99b | claude-haiku-5-5 | 3 | 2,034 | 6 | 99,784 | 38 |
| machine:node _acceptance/thu-duoi-nhuong-luot-kh | claude-haiku-5-5 | 2 | 1,493 | 4 | 46,893 | 10 |
| machine:bash _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 1,015 | 4 | 43,349 | 90 |
| machine:bash _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 971 | 4 | 46,890 | 44 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 867 | 4 | 46,887 | 116 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 859 | 4 | 46,894 | 6 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 859 | 4 | 46,887 | 24 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 831 | 4 | 46,896 | 6 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 824 | 4 | 46,890 | 31 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 770 | 4 | 46,891 | 270 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 765 | 4 | 46,891 | 39 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 747 | 4 | 46,882 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 741 | 4 | 46,892 | 6 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 723 | 4 | 46,883 | 7 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 654 | 4 | 46,889 | 8 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 585 | 4 | 3,536 | 427 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 562 | 4 | 46,890 | 94 |
| capture:provenance | claude-sonnet-5-6 | 2 | 394 | 4 | 42,088 | 4 |


wall: 2076s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 11,152 | 123,554 | 102 | 08:55:45 | 08:57:27 |
| machine | 23 | 34,216 | 1,669,558 | 1950 | 08:55:45 | 09:28:16 |
| review | 3 | 51,162 | 2,462,705 | 291 | 08:55:55 | 09:00:46 |
| triage | 1 | 7,045 | 51,053 | 42 | 09:28:16 | 09:28:59 |
| capture | 1 | 394 | 42,088 | 4 | 09:28:59 | 09:29:03 |
| synthesize | 1 | 14,858 | 148,351 | 78 | 09:29:03 | 09:30:21 |

- **claude-opus-5-6**: 3 agent · 23 calls · out 51,162 · in 46 · cache_read 2,462,705 · cache_create 608,008
- **claude-sonnet-5-6**: 4 agent · 10 calls · out 33,449 · in 20 · cache_read 365,046 · cache_create 265,219
- **claude-haiku-5-5**: 23 agent · 59 calls · out 34,216 · in 118 · cache_read 1,669,558 · cache_create 1,169,203

### S4 round 2 — wf_6c2c62c4-ebe (16 agent, 32,330 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 3 | 8,065 | 6 | 131,379 | 47 |
| review:conventions | claude-opus-5-6 | 5 | 3,580 | 10 | 273,082 | 37 |
| review:bugs | claude-opus-5-6 | 5 | 3,080 | 10 | 272,151 | 41 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 3,072 | 6 | 100,745 | 33 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,735 | 6 | 99,899 | 16 |
| review:measurement | claude-opus-5-6 | 3 | 2,127 | 6 | 118,991 | 22 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 1,488 | 8 | 102,209 | 706 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,263 | 4 | 46,992 | 11 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,135 | 4 | 47,027 | 72 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,127 | 4 | 46,988 | 10 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 961 | 4 | 46,979 | 10 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 936 | 4 | 46,990 | 9 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 902 | 4 | 46,978 | 13 |
| machine:node _acceptance/chin-phep-do-cu-do-san/ | claude-haiku-5-5 | 2 | 761 | 4 | 43,377 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 706 | 4 | 46,987 | 267 |
| capture:provenance | claude-sonnet-5-6 | 2 | 392 | 4 | 42,112 | 4 |


wall: 1173s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 8,787 | 664,224 | 42 | 09:36:48 | 09:37:30 |
| baseline | 1 | 3,072 | 100,745 | 33 | 09:36:48 | 09:37:20 |
| machine | 10 | 12,014 | 574,426 | 1122 | 09:36:48 | 09:55:29 |
| capture | 1 | 392 | 42,112 | 4 | 09:55:30 | 09:55:34 |
| synthesize | 1 | 8,065 | 131,379 | 47 | 09:55:34 | 09:56:21 |

- **claude-sonnet-5-6**: 3 agent · 8 calls · out 11,529 · in 16 · cache_read 274,236 · cache_create 210,850
- **claude-opus-5-6**: 3 agent · 13 calls · out 8,787 · in 26 · cache_read 664,224 · cache_create 249,791
- **claude-haiku-5-5**: 10 agent · 23 calls · out 12,014 · in 46 · cache_read 574,426 · cache_create 509,303

