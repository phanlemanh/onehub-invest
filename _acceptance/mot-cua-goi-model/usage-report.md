### S4 round 2 — wf_93774a9a-8f3 (27 agent, 145,912 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 59 | 57,826 | 118 | 4,916,101 | 5813 |
| review:conventions | claude-opus-5-5 | 10 | 15,038 | 20 | 1,250,802 | 134 |
| review:measurement | claude-opus-5-5 | 5 | 10,837 | 10 | 384,784 | 87 |
| synthesize:report | claude-sonnet-5-5 | 4 | 10,316 | 8 | 221,192 | 59 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,138 | 6 | 116,954 | 103 |
| review:bugs | claude-opus-5-5 | 6 | 8,541 | 12 | 486,937 | 90 |
| triage | claude-sonnet-5-5 | 2 | 5,336 | 4 | 50,140 | 36 |
| machine:bash db/db-thu.sh oneinvest_suite_bt9 -- | claude-haiku-5-5 | 3 | 3,768 | 6 | 99,090 | 26 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,527 | 8 | 103,732 | 700 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 3,119 | 14 | 263,433 | 910 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,006 | 4 | 46,604 | 268 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,645 | 4 | 7,072 | 400 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,568 | 4 | 46,607 | 31 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,343 | 4 | 46,605 | 12 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 1,260 | 4 | 46,559 | 14 |
| machine:bash db/db-thu.sh oneinvest_suite_bt9 -- | claude-haiku-5-5 | 2 | 1,039 | 4 | 46,627 | 21 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 847 | 4 | 46,609 | 12 |
| refute:so-truoc-sau.mjs | claude-sonnet-5-5 | 3 | 807 | 6 | 91,321 | 9 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 805 | 4 | 46,540 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 799 | 4 | 46,644 | 70 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 783 | 4 | 46,540 | 10 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 742 | 4 | 46,532 | 10 |
| machine:cd pipeline && node --test scripts/label | claude-haiku-5-5 | 2 | 658 | 4 | 46,558 | 13 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 647 | 4 | 46,532 | 13 |
| machine:node _acceptance/mot-cua-goi-model/probe | claude-haiku-5-5 | 2 | 569 | 4 | 46,522 | 21 |
| machine:node _acceptance/mot-cua-goi-model/probe | claude-haiku-5-5 | 2 | 533 | 4 | 46,546 | 9 |
| capture:provenance | claude-sonnet-5-5 | 2 | 415 | 4 | 41,723 | 6 |


wall: 8373s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 19 | 85,484 | 6,041,453 | 8263 | 02:38:34 | 04:56:17 |
| baseline | 1 | 9,138 | 116,954 | 103 | 02:38:34 | 02:40:17 |
| review | 3 | 34,416 | 2,122,523 | 134 | 02:38:45 | 02:40:59 |
| triage | 1 | 5,336 | 50,140 | 36 | 04:56:17 | 04:56:53 |
| refute | 1 | 807 | 91,321 | 9 | 04:56:53 | 04:57:02 |
| capture | 1 | 415 | 41,723 | 6 | 04:57:02 | 04:57:08 |
| synthesize | 1 | 10,316 | 221,192 | 59 | 04:57:08 | 04:58:07 |

- **claude-haiku-5-5**: 19 agent · 103 calls · out 85,484 · in 206 · cache_read 6,041,453 · cache_create 1,063,608
- **claude-opus-5-5**: 3 agent · 21 calls · out 34,416 · in 42 · cache_read 2,122,523 · cache_create 507,550
- **claude-sonnet-5-5**: 5 agent · 14 calls · out 26,012 · in 28 · cache_read 521,330 · cache_create 300,511

