# PawRelay | A week of food, one relay at a time

Milo’s shelter needs another RM17.80 to cover his food for the week. One visitor can spare RM10. What should a friend give to finish the week, once both fees are counted?

PawRelay turns that question into a shareable link. It also tackles a decision that comes before checkout. When more pets need help than a visitor will see, which ones should appear first? We use historical adoption delays to prioritize visibility. Visitors choose whom to support.

## Try a new case

In a fresh Demo studio session, create Fig, a one-month-old male cat with a golden coat and medium adult size. Change only his age to 42 months. His blended rank moves from fourth to first while his views-only rank stays first. In the offline guide, select High score to compare a fresh estimate with outcomes in its historical score band. Discover filters by species and brings matching coats forward. Both preferences are optional.

At fictional Harbor Paws, six simulated receipts contribute RM52.20 toward Milo’s RM70 target. A visitor offers RM10. We assume RM1 plus 3% per transaction, rounded to the nearest sen. The new order contributes RM8.70. A second visitor sees a shortfall of RM9.10 and a gross quote of RM10.41. That order covers RM9.10 after fees. The project closes at exactly RM70. If another payment is pending, the friend can cover only the unreserved amount. Once funded, the invitation becomes an update. Reversing the last order reopens the same link.

What if each person can give at most RM10? The shelter planner finds the fewest gifts using the checkout buttons, then minimizes fees. RM10, RM5 and RM6.44 cover the gap. If one person can stretch to RM10.41, two gifts cover the same RM17.80 with RM1.03 less in fees. The planner excludes pending amounts and checks the link before copying. These are simulated choices. We have no evidence that people will give more.

An optional pet photo stays on the device until shared. The card omits the changing balance. Its link shows the latest budget and care notes. A future live service would require verified beneficiaries, processor onboarding, reconciliation and documented use of funds. A licensed payment partner would route proceeds to the eligible shelter or rescuer. No real funds have moved.

## Who should get more visibility?

We used the Adoption Prediction table supplied for AI Fur Good. Of 14,993 labeled listings, 11,565 involved a single cat or dog. Our target is a listing still unadopted after 100 days. Only species, age, sex and adult size reach the predictor. Descriptions, photos, adoption fees, funding, identities and coat color are excluded.

We split by rescuer and froze 646 unseen rescuers with 1,734 listings. The remaining 9,831 listings from 3,659 rescuers were used for development. There was no rescuer overlap. Within five outer folds we fitted sigmoid calibration on four inner group folds. LightGBM beat logistic regression on average precision in four outer folds. Two fold differences were smaller than 0.001. Pooled average precision rose from 0.407 to 0.419 and Brier loss fell from 0.183 to 0.181. We froze the selected model, calibration and ranking policy before the independent evaluation.

On the held-out rescuers, ROC-AUC was 0.688, average precision was 0.372 versus 0.242 for the constant baseline, and Brier loss was 0.170 versus 0.184. Performance varied by species. AUC was 0.729 for cats and 0.660 for dogs. The mean predicted rate for dogs exceeded the observed rate by 3.8 percentage points. The top calibration bin averaged 51.9% predicted versus 37.9% observed across 66 listings. A separate top-decile analysis found 106 faster outcomes in 183 listings. Missing profile fields and ages beyond the observed range add uncertainty. An adoption delay is a noisy historical signal, with no claim about health, intrinsic value or willingness to donate.

## A choice the judges can inspect

Within a match group, the candidate score weights calibrated long-wait probability at 60%, low seven-day exposure at 25% and net gap as a fraction of target at 15%. Every fifth position goes to the least viewed remaining candidate in that group. A missing prediction switches the whole list to low exposure. Inference runs locally. Twenty synthetic profiles test the exported model against Python, including age boundaries and unknown fields.

We replayed 346 slots among 1,734 held-out profiles, using real adoption labels with synthetic view counts and budget gaps. The long-wait counts were 124 (35.8%) for PawRelay versus 86 (24.9%) for low exposure alone. With the same exposure, gap and fifth-place rules but no prediction, the count fell to 94. The model added 30 long waits in this replay (8.7 percentage points, paired 95% interval 3.7 to 12.9). The 11.0-point difference versus exposure alone had a 95% interval of 5.9 to 15.3 points. Both intervals use 1,000 rescuer resamples conditional on the allocation.

Risk alone found more long waits, 144 (41.6%). It covered 28.3% of long-wait cats and 39.5% of long-wait dogs. The blended policy covered 28.8% and 30.3% respectively. Without the fifth-place rule, the count reached 134 (38.7%). We keep that turn for underexposed pets and disclose its measured opportunity cost. The development replay also flagged a 6.2 percentage point shortfall for cats relative to dogs under the blended policy. We will track exposure by species in a pilot. Historical replay cannot demonstrate incremental donations.

## Can a relay be trusted?

An opaque link identifies the shared project. The server computes amounts in integer sen, reserves the net contribution for ten minutes and rejects stale prices. Duplicate confirmations cannot increase the balance. Competing final payments cannot both reserve the same funds. A refund adds a reversal and removes the original net contribution.

Referral credit requires a matching, valid visit before the reservation. Self-opens, friend previews and repeat visits do not inflate the unique audience. The numerator counts distinct referred sessions with an active paid order. The denominator counts distinct accepted visitors. We also count distinct sessions that started an attributed checkout, including failed attempts. A session can create six orders per project per rolling ten minutes across links. Replaying the same request does not use another slot. The ledger subtracts simulated fees and refunded net amounts from historical gross. Sessions can still be manipulated. We will need real-user testing and stronger abuse detection before relying on these figures.

## How we would test the relay

After usability testing, we would randomize new demo organizers to a plain project link or the two-pet card with the same link and quote. We would compare seven-day, refund-adjusted simulated referral net per assigned organizer, including zeros. We would also track failed checkouts and exposure by species. We would keep the simpler link if the card showed no clear benefit. This is a proposed experiment.

## Monthly scenarios per 1,000 active visitors

We assume one gift per donor, no paid inference API, and the fee above. At 1% giving RM15, modeled net proceeds are RM135.50. At 3% giving RM20, RM600 gross yields RM552. At 5% giving RM25, the estimate is RM1,162.50. Suppose the operator pays US$5 for hosting at RM4.50 per dollar. The shelter would receive RM552 in the middle scenario, exceeding operator costs by RM529.50. Two retained RM20 gifts would cover that hosting cost in aggregate.

With three full refunds and no recovery of their processing fees, the shelter would receive RM496.80 from 27 retained gifts. The operator would pay RM27.30, including RM4.80 in lost fees and RM22.50 for hosting. Shelter proceeds minus operating expenses would total RM469.50. This stress test is separate from the simulated ledger. The offline judge guide lets reviewers vary each assumption. Labor, currency charges and traffic overages are excluded. Neither a conversion rate nor a hosting bill has been observed.

## What we measured locally

On an Apple Silicon Mac running Node 24, we opened 1,000 synthetic sessions in groups of four. Each loaded a demo and one pet. The script assigned 30 sessions a simulated RM10 checkout. All 2,060 local API requests succeeded, with a median of 10.1 ms and a 95th percentile of 48.6 ms. The database occupied 47.45 MiB after a checkpoint, including the seeded history for each session. The compact model is 32,430 bytes. In a separate warm Node benchmark, scoring eight profiles took 0.045 ms at the 95th percentile. This local workload excludes static assets, external networks, TLS and rendering. It cannot estimate donor demand or hosted performance. Reproduce with `node ops/bench.mjs` after building and compare with `ops/benchmark.json`.

## Reproduction and assistance

The notebook reproduces model training, validation, ranking comparisons and export. The prototype uses fictional profiles and synthetic transactions. Generative AI assisted engineering, analysis, copy and visual design. Antigravity assisted implementation and independent review. The narrated demo uses local Kokoro speech synthesis and two scripted Chromium sessions with edited timing. The hero illustration is generated, while the example portraits have a separate source register. No individual competition record is included in the application.
