### S4 vòng 3 — M5.chấm-1, 2026-12-11 — wf_c9dc836a-ae4 (20 agent, 103,536 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 33 | 35,454 | 66 | 2,019,307 | 3066 |
| review:measurement | claude-opus-5-5 | 7 | 11,000 | 14 | 396,541 | 106 |
| review:conventions | claude-opus-5-5 | 15 | 10,478 | 30 | 1,066,720 | 103 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 8 | 8,901 | 16 | 326,091 | 556 |
| review:bugs | claude-opus-5-5 | 13 | 8,190 | 28 | 980,968 | 83 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,908 | 4 | 51,146 | 39 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,483 | 6 | 98,074 | 59 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 4,114 | 8 | 132,225 | 143 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,637 | 4 | 41,193 | 306 |
| triage | claude-sonnet-5-5 | 2 | 2,403 | 4 | 40,871 | 19 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,104 | 4 | 41,205 | 25 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 883 | 4 | 41,207 | 7 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 848 | 4 | 41,245 | 40 |
| machine:bash db/db-thu.sh oneinvest_suite_vng -- | claude-haiku-5-5 | 2 | 778 | 4 | 41,494 | 14 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 702 | 4 | 41,203 | 6 |
| machine:node pipeline/scripts/label-nhap-ghep-ch | claude-haiku-5-5 | 2 | 596 | 4 | 41,495 | 5 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 596 | 4 | 3,494 | 488 |
| machine:bash pipeline/scripts/label-nhap-ghep-ho | claude-haiku-5-5 | 2 | 548 | 4 | 41,462 | 7 |
| machine:node --test pipeline/scripts/label-nhap- | claude-haiku-5-5 | 2 | 497 | 4 | 41,457 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 416 | 4 | 36,432 | 5 |


wall: 4700s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,483 | 98,074 | 59 | 12:29:00 | 12:29:59 |
| machine | 13 | 57,658 | 2,853,078 | 4637 | 12:29:00 | 13:46:17 |
| review | 3 | 29,668 | 2,444,229 | 107 | 12:29:00 | 12:30:48 |
| triage | 1 | 2,403 | 40,871 | 19 | 13:46:17 | 13:46:36 |
| capture | 1 | 416 | 36,432 | 5 | 13:46:36 | 13:46:41 |
| synthesize | 1 | 6,908 | 51,146 | 39 | 13:46:41 | 13:47:20 |

- **claude-haiku-5-5**: 13 agent · 65 calls · out 57,658 · in 130 · cache_read 2,853,078 · cache_create 602,289
- **claude-opus-5-5**: 3 agent · 35 calls · out 29,668 · in 72 · cache_read 2,444,229 · cache_create 279,085
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 16,210 · in 18 · cache_read 226,523 · cache_create 203,217

