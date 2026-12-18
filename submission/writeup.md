# PawRelay | A week of food, one relay at a time

Milo needs RM17.80 for food. Two RM10 gifts leave him 40 sen short after fees. Can two friends finish?

Let the friend capped at RM10 go first. The other can then give their full RM10.41. PawRelay also surfaces pets likely to wait longer for adoption. All payments are simulated.

## Try a new case

In Demo studio, create Fig, a one-month-old male cat with a golden coat and medium adult size. Change only his age to 42 months. His blended rank rises from fourth to first. His views-only rank stays first.

At fictional Harbor Paws, six receipts contribute RM52.20 toward Milo’s RM70 target. Fees are RM1 plus 3% per transaction, rounded to the nearest sen. The first RM10 adds RM8.70. The friend’s RM10.41 adds exactly RM9.10. Pending funds reduce the quote. Once funded, the invitation becomes an update. Reversing the last order reopens the same link.

These fees are RM1.03 less than finishing with three gifts capped at RM10. The planner compares both orders using RM5, RM10 and exact-finish buttons. Of 105,421 synthetic cases beyond either individual budget, fixed order could finish 32,645, flexible order 42,970 and hypothetical unrestricted amounts 50,237. These counts measure feasibility only.

Photos stay local until shared. A future provider would pay verified shelters directly. PawRelay would never hold donations.

A shelter exercise tests reconciliation, fee errors and workload. A pooled fund cannot promise Milo alone benefits. Pause if the purpose changes. No shelter has validated this proposal.

## Who should get more visibility?

We used the supplied Adoption Prediction table. Of 14,993 labeled listings, 11,565 involved a single cat or dog. Our target is a listing still unadopted after 100 days. Only species, age, sex and adult size reach the predictor. Descriptions, photos, adoption fees, funding, identities and coat color are excluded.

We split by rescuer and froze 646 unseen rescuers with 1,734 listings. Development used 9,831 listings from 3,659 disjoint rescuers. Within five outer folds we fitted sigmoid calibration on four inner group folds. LightGBM beat logistic regression on average precision in four outer folds. Two fold differences were smaller than 0.001. Pooled average precision rose from 0.407 to 0.419 and Brier loss fell from 0.183 to 0.181. We froze the selected model, calibration and ranking policy before the independent evaluation.

On the held-out rescuers, ROC-AUC was 0.688, average precision was 0.372 versus 0.242 for the constant baseline, and Brier loss was 0.170 versus 0.184. Performance varied by species. AUC was 0.729 for cats and 0.660 for dogs. The mean predicted rate for dogs exceeded the observed rate by 3.8 percentage points. The top calibration bin averaged 51.9% predicted versus 37.9% observed across 66 listings. Missing fields and out-of-range ages add uncertainty. An adoption delay is a noisy historical signal, with no claim about health, intrinsic value or willingness to donate.

## A choice the judges can inspect

Within a match group, the candidate score weights calibrated long-wait probability at 60%, low seven-day exposure at 25% and net gap as a fraction of target at 15%. Every fifth position goes to the least viewed remaining candidate in that group. A missing prediction switches the whole list to low exposure. Inference runs locally. Twenty synthetic profiles test the exported model against Python, including age boundaries and unknown fields.

We replayed 346 slots among 1,734 held-out profiles, using real adoption labels with synthetic view counts and budget gaps. The long-wait counts were 124 (35.8%) for PawRelay versus 86 (24.9%) for low exposure alone. With the same exposure, gap and fifth-place rules but no prediction, the count fell to 94. The model added 30 long waits in this replay (8.7 percentage points, paired 95% interval 3.7 to 12.9). The 11.0-point difference versus exposure alone had a 95% interval of 5.9 to 15.3 points. Both intervals use 1,000 rescuer resamples conditional on the allocation.

Risk alone found more long waits, 144 (41.6%). It covered 28.3% of long-wait cats and 39.5% of long-wait dogs. The blended policy covered 28.8% and 30.3% respectively. Without the fifth-place rule, the count reached 134 (38.7%). We keep that turn for underexposed pets and disclose its measured opportunity cost. The development replay also flagged a 6.2 percentage point shortfall for cats relative to dogs under the blended policy. The held-out cat-minus-dog coverage gap was −1.5 points (95% interval −11.5 to +8.9). Equal reach remains unproven. In development, the blend reached 766 versus 548 long waits for the same policy without predictions. At 71.55% of baseline support per long-wait slot, the blend matches their funding. Equal yields leave totals unchanged.

Across 20 development simulations the blend reached 198–246 more low-view long waits than risk alone, but 15–84 fewer than views alone. We included ties at the lowest quintile. Giving remains unobserved.

## Can a relay be trusted?

An opaque link identifies the shared project. The server uses integer sen, reserves net amounts for ten minutes and rejects stale prices. Replays cannot double credit a gift. Competing payments cannot reserve the same funds. Refunds reverse the net contribution.

The planner offers an invitation with a no-gift option. Organizers can leave one thank-you on a funded relay. Friends can return for care notes without signing up.

For each pet, the planner counts distinct browser sessions that opened a link, started checkout or still have a paid gift. Attribution requires a valid matching open before reservation. Previews, self-opens and duplicates add no reach. Returns require another accepted open at least 24 hours later. Six checkouts per session and project are allowed per ten minutes across links. Clearing cookies can bypass this limit.

## How we would test the relay

Randomize organizers to an ordinary appeal or the relay with the same budget and invitation opportunity. Compare seven-day simulated net across both routes per assigned organizer, including zeros, refunds and extra work. Track displaced support, failed checkouts and species exposure. Retain the ordinary route if gains are unclear. Test the photo card separately.

## Monthly scenarios per 1,000 active visitors

Assume one gift per donor. Browser inference adds no API charge. At 1% giving RM15, modeled net proceeds are RM135.50. At 3% giving RM20, RM600 gross yields RM552. At 5% giving RM25, the estimate is RM1,162.50. At US$5 monthly hosting (Lightsail Linux with public IPv4) and RM4.50 per dollar, the middle scenario leaves RM529.50 after hosting. Hosting costs RM0.75 per gift at 30 donors and RM2.25 at ten. Two retained RM20 gifts exceed hosting if none are refunded. With 30 initial gifts and unrecovered fees on every refund, at least four must remain to cover hosting and lost fees combined.

With three refunds the shelter keeps RM496.80. Operator costs reach RM27.30 including RM4.80 in lost fees and RM22.50 hosting. The difference is RM469.50 before labor, currency charges and overages. Conversion and costs are assumptions.

## Would the relay add funds?

Suppose all 30 gifts would arrive anyway. Replacing ten RM20 gifts with twenty RM10 gifts costs RM10 extra. Allow RM33.75 for a US$7 server and 10 GB-months of snapshots at US$0.05, plus RM20 for 80 staff-minutes at RM15 per hour. Four additional RM20 gifts leave RM9.85 more than the ordinary route after costs. Refund one and we lose RM10.15 instead. Operators need a separate budget.

## What we measured locally

On Apple Silicon with Node 24, we opened 1,000 synthetic sessions in groups of four. Each loaded a demo and one pet. The script assigned 30 sessions a simulated RM10 checkout. All 2,060 local API requests succeeded, with a median of 10.1 ms and a 95th percentile of 48.6 ms. SQLite occupied 47.45 MiB after a checkpoint, including the seeded history for each session. The compact model is 32,430 bytes. In a separate warm Node benchmark, scoring eight profiles took 0.045 ms at the 95th percentile. Local Docker through Caddy (one CPU, 256 MiB) completed all 2,060 synthetic requests at 111.99 ms p95. A repeat completed all requests at 49.00 ms p95. Peak memory including cache reached 186.3 MiB across the two runs. These API tests exclude static assets.

Caching versioned assets cut median response bytes on reopening a relay by 72.0% in Chromium and 71.8% in WebKit (five runs per setting, local HTTP via Caddy). Balances stayed live. In a separate 3,000-session synthetic ledger (138.91 MiB), an online backup restored all 90 referrals. Copying the database without its pending log lost one despite passing integrity checks. Neither donor demand nor cloud costs were measured.

## Reproduction and assistance

The notebook covers training, validation, ranking and export. Profiles and transactions are fictional. OpenAI Codex and Antigravity (Claude and Gemini) assisted development, source review, analysis, tests and writing. The edited demo uses local Kokoro narration and two scripted Chromium sessions. The hero illustration is AI-generated. Portrait credits are included. No individual competition record is included in the application.
