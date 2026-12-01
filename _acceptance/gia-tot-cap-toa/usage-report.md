### S4 round 1 — wf_568aafc2-e99 (21 agent, 95,762 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| ui:E10 | claude-sonnet-5-5 | 39 | 24,625 | 78 | 4,245,617 | 836 |
| review:bugs | claude-opus-5-5 | 15 | 10,109 | 34 | 1,057,457 | 104 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,801 | 4 | 51,982 | 47 |
| review:measurement | claude-opus-5-5 | 10 | 7,022 | 22 | 620,228 | 73 |
| review:conventions | claude-opus-5-5 | 13 | 6,639 | 26 | 872,652 | 69 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 17 | 6,339 | 34 | 638,620 | 1848 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 5,010 | 6 | 88,290 | 33 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 3,628 | 10 | 125,448 | 717 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,269 | 12 | 166,466 | 646 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,955 | 4 | 38,934 | 180 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,578 | 4 | 6,762 | 388 |
| machine:cd pipeline && bash ../db/db-thu.sh onei | claude-haiku-5-5 | 2 | 2,570 | 4 | 38,657 | 186 |
| triage | claude-sonnet-5-5 | 2 | 2,422 | 4 | 38,587 | 18 |
| machine:node pipeline/scripts/gia-tot-toa-ranh-g | claude-haiku-5-5 | 2 | 2,096 | 4 | 38,801 | 220 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,999 | 4 | 38,935 | 9 |
| machine:bash pipeline/scripts/gia-tot-toa-db.sh | claude-haiku-5-5 | 2 | 1,538 | 4 | 6,762 | 516 |
| refute:gia-tot-toa-doc.test.tsx | claude-sonnet-5-5 | 5 | 1,374 | 10 | 160,847 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,198 | 4 | 38,629 | 38 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 659 | 4 | 38,939 | 5 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 605 | 4 | 38,646 | 79 |
| capture:provenance | claude-sonnet-5-5 | 2 | 326 | 4 | 34,277 | 5 |


wall: 3914s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 5,010 | 88,290 | 33 | 20:20:55 | 20:21:27 |
| ui | 1 | 24,625 | 4,245,617 | 836 | 20:20:55 | 20:34:51 |
| machine | 12 | 29,434 | 1,215,599 | 3831 | 20:20:55 | 21:24:46 |
| review | 3 | 23,770 | 2,550,337 | 105 | 20:20:55 | 20:22:40 |
| triage | 1 | 2,422 | 38,587 | 18 | 21:24:46 | 21:25:04 |
| refute | 1 | 1,374 | 160,847 | 14 | 21:25:04 | 21:25:17 |
| capture | 1 | 326 | 34,277 | 5 | 21:25:17 | 21:25:22 |
| synthesize | 1 | 8,801 | 51,982 | 47 | 21:25:22 | 21:26:09 |

- **claude-sonnet-5-5**: 6 agent · 53 calls · out 42,558 · in 106 · cache_read 4,619,600 · cache_create 389,599
- **claude-opus-5-5**: 3 agent · 38 calls · out 23,770 · in 82 · cache_read 2,550,337 · cache_create 304,360
- **claude-haiku-5-5**: 12 agent · 46 calls · out 29,434 · in 92 · cache_read 1,215,599 · cache_create 609,218

