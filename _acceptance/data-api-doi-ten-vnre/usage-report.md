
### S4 vòng 1 — tại f35c141c (M5 chấm-1) — wf_4297fe12-c5f (28 agent, 79,632 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 25 | 13,072 | 52 | 2,263,668 | 137 |
| review:measurement | claude-opus-5-5 | 8 | 10,091 | 18 | 481,641 | 98 |
| review:conventions | claude-opus-5-5 | 18 | 10,062 | 36 | 1,503,363 | 105 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,226 | 4 | 54,573 | 48 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,256 | 6 | 98,754 | 47 |
| triage | claude-sonnet-5-5 | 2 | 3,135 | 4 | 42,165 | 23 |
| machine:bash db/db-thu.sh oneinvest_suite_pb14 - | claude-haiku-5-5 | 3 | 2,691 | 6 | 88,339 | 67 |
| ui:E12 | claude-sonnet-5-5 | 7 | 2,689 | 14 | 467,279 | 120 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,674 | 4 | 3,494 | 320 |
| machine:node _acceptance/ops-khach-api/probes/ba | claude-haiku-5-5 | 3 | 2,393 | 6 | 88,202 | 17 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,992 | 4 | 41,695 | 10 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,781 | 4 | 41,699 | 10 |
| refute:khoa-khach.test.ts | claude-sonnet-5-5 | 6 | 1,682 | 12 | 223,938 | 19 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,111 | 4 | 41,694 | 7 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,089 | 4 | 41,697 | 23 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,027 | 4 | 3,494 | 542 |
| refute:dem-khoa-cu.mjs | claude-sonnet-5-5 | 4 | 1,010 | 8 | 126,821 | 11 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 971 | 4 | 3,494 | 540 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 892 | 4 | 41,737 | 40 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 767 | 4 | 41,663 | 7 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 761 | 4 | 41,670 | 6 |
| refute:pham-vi.mjs | claude-sonnet-5-5 | 2 | 737 | 4 | 37,122 | 7 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 717 | 4 | 41,664 | 6 |
| refute:docs-tham-chieu.test.ts | claude-sonnet-5-5 | 3 | 705 | 6 | 82,351 | 8 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 608 | 4 | 41,664 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 588 | 4 | 41,694 | 134 |
| machine:cd data-api && npm run typecheck | claude-haiku-5-5 | 2 | 586 | 4 | 41,635 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 319 | 4 | 36,924 | 5 |


wall: 1723s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,256 | 98,754 | 47 | 20:35:04 | 20:35:51 |
| machine | 16 | 20,648 | 645,535 | 1626 | 20:35:04 | 21:02:10 |
| ui | 1 | 2,689 | 467,279 | 120 | 20:35:04 | 20:37:05 |
| review | 3 | 33,225 | 4,248,672 | 138 | 20:35:04 | 20:37:22 |
| triage | 1 | 3,135 | 42,165 | 23 | 21:02:10 | 21:02:34 |
| refute | 4 | 4,134 | 470,232 | 21 | 21:02:34 | 21:02:55 |
| capture | 1 | 319 | 36,924 | 5 | 21:02:55 | 21:02:59 |
| synthesize | 1 | 9,226 | 54,573 | 48 | 21:02:59 | 21:03:47 |

- **claude-opus-5-5**: 3 agent · 51 calls · out 33,225 · in 106 · cache_read 4,248,672 · cache_create 350,981
- **claude-sonnet-5-5**: 9 agent · 31 calls · out 25,759 · in 62 · cache_read 1,169,927 · cache_create 468,073
- **claude-haiku-5-5**: 16 agent · 34 calls · out 20,648 · in 68 · cache_read 645,535 · cache_create 757,659

### S4 round 3 (M5) — wf_d6b7b330-687 (29 agent, 80,041 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 22 | 13,943 | 46 | 1,939,908 | 184 |
| review:measurement | claude-opus-5-5 | 9 | 9,984 | 20 | 597,206 | 118 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,443 | 4 | 55,976 | 48 |
| review:conventions | claude-opus-5-5 | 15 | 7,922 | 32 | 1,191,436 | 107 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,655 | 12 | 181,735 | 741 |
| ui:E12 | claude-sonnet-5-5 | 9 | 3,594 | 18 | 648,586 | 127 |
| triage | claude-sonnet-5-5 | 2 | 3,586 | 4 | 43,458 | 25 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 3,049 | 8 | 93,298 | 727 |
| machine:bash db/db-thu.sh oneinvest_suite_pb14 - | claude-haiku-5-5 | 3 | 2,786 | 6 | 88,836 | 65 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,651 | 4 | 7,054 | 422 |
| machine:node _acceptance/ops-khach-api/probes/ba | claude-haiku-5-5 | 3 | 2,590 | 6 | 88,794 | 20 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,121 | 4 | 41,943 | 10 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,727 | 4 | 41,947 | 9 |
| refute:dem-khoa-cu.mjs | claude-sonnet-5-5 | 3 | 1,512 | 6 | 83,076 | 17 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,254 | 4 | 41,945 | 27 |
| refute:dem-khoa-cu.mjs | claude-sonnet-5-5 | 2 | 1,172 | 4 | 40,658 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,115 | 4 | 41,942 | 7 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 896 | 4 | 41,985 | 43 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 845 | 4 | 41,870 | 7 |
| refute:pham-vi.mjs | claude-sonnet-5-5 | 2 | 784 | 4 | 40,766 | 12 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 764 | 4 | 41,866 | 6 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 713 | 4 | 41,866 | 7 |
| refute:pham-vi.mjs | claude-sonnet-5-5 | 2 | 705 | 4 | 40,594 | 10 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 703 | 4 | 41,865 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 609 | 4 | 41,942 | 154 |
| machine:node _acceptance/data-api-doi-ten-vnre/p | claude-haiku-5-5 | 2 | 589 | 4 | 41,865 | 6 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 540 | 4 | 41,872 | 7 |
| machine:cd data-api && npm run typecheck | claude-haiku-5-5 | 2 | 464 | 4 | 41,837 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 325 | 4 | 37,141 | 5 |


wall: 2237s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 31,849 | 3,728,550 | 186 | 09:41:11 | 09:44:17 |
| machine | 18 | 27,071 | 1,004,462 | 2141 | 09:41:11 | 10:16:52 |
| ui | 1 | 3,594 | 648,586 | 127 | 09:41:11 | 09:43:19 |
| triage | 1 | 3,586 | 43,458 | 25 | 10:16:52 | 10:17:17 |
| refute | 4 | 4,173 | 205,094 | 17 | 10:17:17 | 10:17:34 |
| capture | 1 | 325 | 37,141 | 5 | 10:17:34 | 10:17:39 |
| synthesize | 1 | 9,443 | 55,976 | 48 | 10:17:40 | 10:18:28 |

- **claude-opus-5-5**: 3 agent · 46 calls · out 31,849 · in 98 · cache_read 3,728,550 · cache_create 343,491
- **claude-sonnet-5-5**: 8 agent · 24 calls · out 21,121 · in 48 · cache_read 990,255 · cache_create 424,304
- **claude-haiku-5-5**: 18 agent · 44 calls · out 27,071 · in 88 · cache_read 1,004,462 · cache_create 833,014

