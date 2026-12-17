# PawRelay | A week of food, one relay at a time

A familiar face can get someone to stop scrolling. A precise amount gives them a way to help. PawRelay lets a visitor choose a shelter cat or dog, cover part of a week of food, and invite a friend to finish the same budget. An adoption model gives less visible cases another chance to be seen. The donor decides where the money would go.

## Try a new case

Open Demo studio, add a dog or cat, then change its age. Compare its position under the model and under a lowest-views-first policy. Choose Discover to see the list. Species is a filter. A coat choice brings matching animals forward without hiding the others. Someone who has no pet can skip both steps.

Everything in the checkout is simulated. Fictional shelter Harbor Paws has a net food target of RM70 for Milo. Six test receipts contribute RM52.20. A visitor pays RM10 in the simulation. We assume RM1 plus 3% per transaction, rounded to the nearest sen. The new order contributes RM8.70. A second visitor sees a shortfall of RM9.10 and a gross quote of RM10.41. That order covers RM9.10 after fees. The project closes at exactly RM70. Reversing the last order reopens the same link.

A shareable card needs no photo. A visitor can add a pet picture on their own device. The image never goes to our server. The card deliberately leaves off the balance, since it may change before the link is opened. The recipient reads the latest budget and care notes. A future live service would require verified beneficiaries, processor onboarding, reconciliation and documented use of funds. A licensed payment partner would route proceeds to the eligible shelter or rescuer. No real funds have moved.

## Who should get more visibility?

We used the Adoption Prediction table supplied for AI Fur Good. Of 14,993 labeled listings, 11,565 involved a single cat or dog. Our target is a listing still unadopted after 100 days. Only species, age, sex and adult size reach the predictor. Descriptions, photos, adoption fees, funding, identities and coat color are excluded.

We split by rescuer and froze 646 unseen rescuers with 1,734 listings. The remaining 9,831 listings from 3,659 rescuers were used for development. There was no rescuer overlap. Within five outer folds we fitted sigmoid calibration on four inner group folds. LightGBM beat logistic regression on average precision in four outer folds. Two fold differences were smaller than 0.001. Pooled average precision rose from 0.407 to 0.419 and Brier loss fell from 0.183 to 0.181. We froze the selected model, calibration and ranking policy before the independent evaluation.

On the held-out rescuers, ROC-AUC was 0.688, average precision was 0.372 versus 0.242 for the constant baseline, and Brier loss was 0.170 versus 0.184. Performance varied by species. AUC was 0.729 for cats and 0.660 for dogs. The mean predicted rate for dogs exceeded the observed rate by 3.8 percentage points. The top calibration bin averaged 51.9% predicted versus 37.9% observed across 66 listings. A separate top-decile analysis found 106 faster outcomes in 183 listings. These results are point estimates. Missing profile fields and ages beyond the observed range add uncertainty. An adoption delay is a noisy historical signal, with no claim about health, intrinsic value or willingness to donate.

## A choice the judges can inspect

Within a match group, the candidate score weights calibrated long-wait probability at 60%, low seven-day exposure at 25% and net gap as a fraction of target at 15%. Every fifth position goes to the least viewed remaining candidate in that group. A missing prediction switches the whole list to low exposure. Inference runs locally. Twenty synthetic profiles test the exported model against Python, including age boundaries and unknown fields.

We replayed 346 slots among 1,734 held-out profiles, using real adoption labels with synthetic view counts and budget gaps. Of the selected slots, 35.8% went to long waits under PawRelay versus 24.9% under the exposure policy. The paired difference was 11.0 percentage points, with a 95% interval from 5.9 to 15.3 across 1,000 rescuer resamples conditional on that allocation.

Risk alone found more long waits at 41.6%. It covered 28.3% of long-wait cats and 39.5% of long-wait dogs. The blended policy covered 28.8% and 30.3% respectively. Removing the fifth-place rule delivered 38.7% long-wait slots. We keep that turn for underexposed pets and disclose its measured opportunity cost. The development replay also flagged a 6.2 percentage point shortfall for cats relative to dogs under the blended policy. We will track exposure by species in a pilot. Historical replay cannot demonstrate incremental donations.

## Can a relay be trusted?

An opaque link identifies the shared project. The server computes amounts in integer sen, reserves the net contribution for ten minutes and rejects stale prices. Duplicate confirmations cannot increase the balance. Competing final payments cannot both reserve the same funds. A refund adds a reversal and removes the original net contribution.

Referral credit requires a matching, valid visit before the reservation. Self-opens, friend previews and repeat visits do not inflate the unique audience. The numerator counts distinct referred sessions with an active paid order. The denominator counts distinct accepted visitors. We also count distinct sessions that started an attributed checkout, including failed attempts. A session can create six orders per project per rolling ten minutes across links. Replaying the same request does not use another slot. The ledger subtracts simulated fees and refunded net amounts from historical gross. Sessions can still be manipulated. We will need real-user testing and stronger abuse detection before relying on these figures.

## Monthly scenarios per 1,000 active visitors

We assume one gift per donor, no paid inference API, and the fee above. At 1% giving RM15, modeled net proceeds are RM135.50. At 3% giving RM20, RM600 gross yields RM552. At 5% giving RM25, the estimate is RM1,162.50. A US$5 hosting assumption at RM4.50 per dollar would reduce the middle scenario to RM529.50. Labor, refunds, currency costs and traffic overages are excluded. These projections have no measured conversion rate or verified hosting bill behind them. The application records local usage separately.

## What we measured locally

On an Apple Silicon Mac running Node 24, we opened 1,000 synthetic sessions in groups of four. Each loaded a demo and one pet. The script assigned 30 sessions a simulated RM10 checkout. All 2,060 local API requests succeeded, with a median of 10.1 ms and a 95th percentile of 48.6 ms. The database occupied 47.45 MiB after a checkpoint, including the seeded history for each session. The compact model is 32,430 bytes. In a separate warm Node benchmark, scoring eight profiles took 0.045 ms at the 95th percentile. The fixed workload cannot estimate donor demand or hosted performance. It excludes page assets, network transit beyond loopback, TLS and browser rendering. Reproduce with `node ops/bench.mjs` after building and compare with `ops/benchmark.json`.

## Reproduction and assistance

The accompanying notebook documents filtering, validation, calibration, error bands, ranking ablations and export. The prototype uses fictional profiles and synthetic transactions. Generative AI assisted engineering, analysis, copy and visual design. Antigravity assisted implementation and independent review. The narrated demo uses local Kokoro speech synthesis and two scripted Chromium sessions with edited timing. The hero illustration is generated, while the example portraits have a separate source register. No individual competition record is included in the application.
