### S4 round 1 — wf_11bfb1fd-100 (23 agent, 112,107 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 27 | 30,012 | 54 | 1,712,445 | 2600 |
| review:measurement | claude-opus-5-6 | 6 | 12,803 | 12 | 421,276 | 114 |
| review:bugs | claude-opus-5-6 | 10 | 12,621 | 20 | 1,013,777 | 153 |
| synthesize:report | claude-sonnet-5-6 | 4 | 9,522 | 8 | 204,152 | 53 |
| review:conventions | claude-opus-5-6 | 8 | 8,134 | 16 | 732,186 | 465 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,131 | 6 | 108,884 | 54 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 4,383 | 18 | 355,368 | 1108 |
| triage | claude-sonnet-5-6 | 2 | 4,144 | 4 | 46,991 | 26 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 4 | 3,603 | 8 | 151,738 | 139 |
| refute:do.mjs | claude-sonnet-5-6 | 4 | 3,316 | 8 | 185,402 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,671 | 10 | 151,564 | 731 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 3 | 2,532 | 6 | 99,567 | 18 |
| machine:bash db/db-thu.sh oneinvest_suite_ht97 - | claude-haiku-5-5 | 3 | 2,499 | 6 | 99,612 | 43 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,675 | 4 | 46,782 | 41 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 1,308 | 4 | 46,704 | 10 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,175 | 4 | 46,784 | 13 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,119 | 4 | 46,780 | 12 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,110 | 4 | 46,819 | 78 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 786 | 4 | 46,779 | 274 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 731 | 4 | 46,704 | 7 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 720 | 4 | 43,168 | 7 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 719 | 4 | 3,536 | 567 |
| capture:provenance | claude-sonnet-5-6 | 2 | 393 | 4 | 41,904 | 4 |


wall: 5744s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 15 | 55,043 | 2,944,350 | 5636 | 03:46:39 | 05:20:35 |
| review | 3 | 33,558 | 2,167,239 | 465 | 03:46:39 | 03:54:24 |
| baseline | 1 | 6,131 | 108,884 | 54 | 03:46:39 | 03:47:33 |
| triage | 1 | 4,144 | 46,991 | 26 | 05:20:36 | 05:21:02 |
| refute | 1 | 3,316 | 185,402 | 24 | 05:21:02 | 05:21:26 |
| capture | 1 | 393 | 41,904 | 4 | 05:21:26 | 05:21:30 |
| synthesize | 1 | 9,522 | 204,152 | 53 | 05:21:30 | 05:22:23 |

- **claude-haiku-5-5**: 15 agent · 69 calls · out 55,043 · in 138 · cache_read 2,944,350 · cache_create 870,445
- **claude-opus-5-6**: 3 agent · 24 calls · out 33,558 · in 48 · cache_read 2,167,239 · cache_create 436,990
- **claude-sonnet-5-6**: 5 agent · 15 calls · out 23,506 · in 30 · cache_read 587,333 · cache_create 320,392

### S4 round 2 — wf_658693d5-f80 (23 agent, 119,709 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 29 | 31,815 | 58 | 1,909,584 | 5423 |
| review:measurement | claude-opus-5-6 | 7 | 12,506 | 14 | 625,941 | 442 |
| review:bugs | claude-opus-5-6 | 8 | 12,028 | 16 | 773,786 | 446 |
| synthesize:report | claude-sonnet-5-6 | 3 | 9,671 | 6 | 132,333 | 5839 |
| review:conventions | claude-opus-5-6 | 7 | 9,298 | 14 | 567,539 | 526 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,591 | 6 | 112,996 | 386 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 4,752 | 18 | 378,460 | 1733 |
| refute:do.mjs | claude-sonnet-5-6 | 4 | 4,399 | 8 | 167,261 | 5777 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 3,823 | 10 | 163,471 | 2458 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 5 | 3,376 | 10 | 210,377 | 5583 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 4 | 3,317 | 8 | 154,523 | 5723 |
| triage | claude-sonnet-5-6 | 2 | 2,876 | 4 | 48,704 | 5742 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,746 | 4 | 7,072 | 588 |
| machine:bash db/db-thu.sh oneinvest_suite_ht97 - | claude-haiku-5-5 | 3 | 2,592 | 6 | 101,797 | 5562 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 1,919 | 4 | 48,529 | 348 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,687 | 4 | 47,820 | 618 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,197 | 4 | 47,857 | 5523 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,128 | 4 | 47,818 | 5445 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,005 | 4 | 47,822 | 5435 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 942 | 4 | 47,817 | 2737 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 769 | 4 | 48,529 | 341 |
| machine:bash _acceptance/phep-do-cu-theo-so-tien | claude-haiku-5-5 | 2 | 757 | 4 | 48,529 | 340 |
| capture:provenance | claude-sonnet-5-6 | 2 | 515 | 4 | 42,942 | 5783 |


wall: 6183s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 15 | 61,825 | 3,310,005 | 6068 | 12:18:45 | 13:59:53 |
| review | 3 | 33,832 | 1,967,266 | 526 | 12:18:45 | 12:27:31 |
| synthesize | 1 | 9,671 | 132,333 | 6183 | 12:18:45 | 14:01:48 |
| baseline | 1 | 6,591 | 112,996 | 386 | 12:18:45 | 12:25:11 |
| refute | 1 | 4,399 | 167,261 | 6122 | 12:18:45 | 14:00:47 |
| triage | 1 | 2,876 | 48,704 | 6087 | 12:18:45 | 14:00:12 |
| capture | 1 | 515 | 42,942 | 6127 | 12:18:45 | 14:00:52 |

- **claude-haiku-5-5**: 15 agent · 73 calls · out 61,825 · in 146 · cache_read 3,310,005 · cache_create 899,877
- **claude-opus-5-6**: 3 agent · 22 calls · out 33,832 · in 44 · cache_read 1,967,266 · cache_create 449,344
- **claude-sonnet-5-6**: 5 agent · 14 calls · out 24,052 · in 28 · cache_read 504,236 · cache_create 349,876

