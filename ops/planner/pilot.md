# Do two budgets help a team finish?

## What is known

Open the local planner, choose Milo, then **Two budgets**. Friend A can offer up to RM10.41 and B up to RM10. If A uses the RM10 button first, B cannot cover RM10.41. Reverse the order and both stay within budget. Set both to RM10 and the planner declines to suggest a two-turn finish. No amounts are reserved. Each participant may decline. Check the current balance before acting.

Run `node ops/planner/team-check.mjs` from the project root. The grid takes each gap from RM5 through RM30 at one-sen steps and every ordered pair of caps from RM5, 7.50, 10, 10.41, 12, 15, 18 and 20. Each person has at most one turn. The opening gift can be RM5 or RM10 and the last one must exactly cover the remainder after fees. The independent check enumerates all possible finishing amounts in sen.

| Check | Combinations |
| --- | ---: |
| Full grid | 160,064 |
| Neither can finish alone | 105,421 |
| A first on that subset | 32,645 |
| B first on that subset | 32,645 |
| Either order, counting each combination once | 42,970 |
| Extra feasible combinations vs A first | 10,325 |

This grid is deliberately synthetic. The baseline already chooses the better available opening amount. A person who can work out both orders independently has the same options. Run `node ops/judging/funding.mjs` to include skips, partial amounts and a custom-amount upper bound. For each extra sen offered, the net rises by zero or one sen. Every net up to the cap is reachable with unrestricted inputs. That checkout could finish 50,237 cases, including 7,267 that the current buttons miss. The planner explains this limit and suppresses the invitation. Partial gifts still count toward the net. On the 10,325 additional finishes alone, the median improvement over the best fixed order A first is RM4.46. The grid is unweighted and this conditional median excludes ties.

Two independent test ledgers replay Milo. A first, then B, each paying RM10 would yield RM17.40. B first, then A using RM10.41, yields RM17.80. Spending rises by 41 sen, fees by one sen. Reversing the final gift twice leaves RM8.70 in either ledger. The same limits do not imply equal actual spending. This is a feasibility check, not a donation lift estimate.

## Independent pilot after authorization

Use a new, consented simulation. Keep it separate from the first-five usability exercise. No real funds, personal details, public appeals, or live platform access. The current local planner does not persist a week of activity. An approved coordinator must follow up and reconcile each arm separately. The calculator does not collect, verify or certify participation.

1. Before assignment, define one seven-day window, maximum invitations, same fictional targets and fee schedule, an hourly labor rate in sen, inclusion rules, and a fixed number of independent organizer pairs. Pair organizers by similar audience size and prior activity. Fix the two slots before randomization. Exclude overlapping networks before assignment. Keep any consent records separately. Do not recruit or randomize the existing usability cohort.
2. With Node 24, generate a new blank allocation once. The example uses eight pairs and RM15/hour for illustration, with no statistical power guarantee. Save its printed digest separately before collecting outcomes. Never redraw or discard an assignment. The digest detects accidental changes but cannot establish when assignments were made.

```sh
node ops/planner/pilot.mjs new local-run/pilot.json 8 1500
node ops/planner/pilot.mjs score local-run/pilot.json "$ALLOCATION_DIGEST"
```

3. Each pair has two slots indexed 0 and 1. The matching entry in relaySlots identifies the relay organizer. The other gets an ordinary appeal with the same invitation opportunities, quotes, visibility and no two-budget guidance. Fix all other conditions. To isolate the budget tool alone in a subsequent experiment, compare the same relay with and without it.
4. For each organizer, reconcile all channels once at day seven. Enter nonnegative integers in sen for gross including refunded orders, actual fees including nonreturned fees, and gross refunds. Record staff minutes as a whole number. Use explicit zeros for confirmed no activity. Set pending to false only after settling outstanding records. Use crossover to flag any exposure to both arms. Use no names, links, comments, contact information or IDs. Unobserved remains null. Keep the private file outside the public package.
5. The outcome is gross minus fees, refunds and labor, averaged across all assigned organizers per arm, including zero responders. Compare the paired mean difference with incremental infrastructure separately. A positive difference alone does not justify rollout. Report missing data, late reversals, support displaced from other pets and crossover. Do not reinterpret missing as zero. If any slot is incomplete, do not score. If crossover occurs, retain original assignments and suppress the randomization test.

For one to sixteen complete pairs, the tool enumerates all within-pair label swaps for a two-sided test of the sharp null under independent random assignment, no interference and fixed outcomes. It includes ties and zero differences. This is an exploratory pilot without a power calculation. At five pairs even the smallest possible two-sided p-value is 0.0625. A favorable pilot cannot establish actual donations or animal welfare. A later field review needs consent, shelter validation and reconciliation with independently documented outcomes.
