# Implementation map

| Route | Action | Recovery |
|---|---|---|
| / | Browse cats and dogs, choose a color or skip. Heart saves locally. | Show other colors in the same species. Let the visitor clear an empty filter. Fall back to views when ranking fails. |
| /demo | Create one profile, edit its attributes, compare positions and post a care note. | Validate ages and required inputs. Show uncertainty for out-of-domain ages or missing categories. Confirm reset and invalidate old links. |
| /p/:id | Review goal, beneficiary, prior receipts and available amount. | An open project can be fully reserved. Only a zero remaining balance closes it. |
| Checkout | Reserve once, then confirm or simulate failure. | Disable repeat input, recheck revisions and ask for a new quote after a change. Expiry releases funds. Refunds leave an audit trail. |
| /r/:code | Continue on a clean session, see updates, share for free. | Rejected or expired links return to Discover. If a photo cannot load, keep the paw print and the free link. |
| /evidence | Read held-out and replay results, conversions and assumptions. | Separate missing data from a measured zero. Label preview and load traffic. |

The single live prototype is the executable app. The ledger runs only on its local Node server. A static preview cannot stand in for a multi-session test.
