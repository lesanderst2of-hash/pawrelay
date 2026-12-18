# Would a shelter gain anything?

[Open the comparison](judge.html#additional) · [Check the model and payment walk-through](judge.html)

## What RM552 means

If 30 of 1,000 monthly visitors each give RM20, the shelter would receive RM552 after the assumed processing fees. The same visitors might already donate through an existing link. Crediting all RM552 to the relay would overstate its impact.

In this separate sensitivity test, keep those 30 gifts in the comparison group. In the relay group, ten of them arrive as two payments of RM10 each. The total gross stays the same, but the fixed fee applies twice. The shelter loses RM1 on each pair. A genuinely additional RM20 gift contributes RM18.40 if retained. A full reversal returns RM20 and costs the operator RM1.60 in unrecovered fees.

| Hypothetical month | Shelter after fees | Extra operating cost | Change vs RM552 after extra costs |
| --- | ---: | ---: | ---: |
| Existing route | RM552.00 | RM0.00 | RM0.00 |
| Split ten, no new gifts | RM542.00 | RM53.75 | −RM63.75 |
| Three new | RM597.20 | RM53.75 | −RM8.55 |
| Four new | RM615.60 | RM53.75 | +RM9.85 |
| Four new, one refunded | RM597.20 | RM55.35 | −RM10.15 |
| Five new, one refunded | RM615.60 | RM55.35 | +RM8.25 |

The operator still needs a separate budget. A positive difference measures the combined change in resources under these assumptions. No funds are collected, no partner has agreed to cover costs and no lift has been measured.

## Price basis and limits

[Amazon Lightsail Linux pricing with public IPv4](https://aws.amazon.com/lightsail/pricing/) lists a US$5 monthly option with 0.5 GB and a US$7 option with 1 GB. The writeup’s simple monthly example uses the first as a price floor. The incremental comparison allows more room for the operating system, adding 10 GB-months of snapshots at US$0.05 per GB-month to the second. At an assumed RM4.50 per dollar that is RM33.75. Check regional availability, taxes, transfer allowances, domain, backup growth, exchange rate and overages before deploying.

The [local container run](../ops/deploy/docker-benchmark.json) measured a peak of 186.3 MiB including cache. That limit excludes a host operating system. No cloud instance was rented or benchmarked. The browser runs the model. Serving the model file uses bandwidth, with no paid inference API. Additional work on four cases at 20 staff-minutes per case, valued at an illustrative RM15 per hour, adds RM20. Neither time nor hourly rate was observed.

## How to test this responsibly

First decide whether a shelter can handle restricted gifts at all. Stop if it uses only pooled budgets or cannot cover review and exception handling. For an authorized simulation, randomize organizers before sharing. Compare an ordinary fixed-purpose appeal with the relay using the same target and invitation opportunity. Include every assigned organizer, including zero responses. Measure seven-day simulated net across both routes after refunds, lost fees and incremental work. Do not count a link click as a new gift. Watch for crossover, unresolved reservations, late refunds and displaced support for other pets.

A separate card-versus-link test can isolate the image’s contribution but cannot establish the effect of the whole relay. Simulated intent cannot validate actual giving. Keep the existing route if the benefit is unclear.
