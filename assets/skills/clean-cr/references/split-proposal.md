# A split that saves callers work

Compare **keep**, **move/merge**, and **split** on one real change or test. Prefer the one with fewer exposed rules, dependencies, and ordering constraints. A private extraction is enough when there is no second public contract. Don't force callers or tests to assemble the steps you just separated.

## Proposal template

1. **Current responsibilities:** Cite the code and one real edit or test it complicates. Which rules change together? Which change for different reasons?
2. **Proposed modules:** Name each owner and the public entry points that survive or change. Include accepted inputs, results/errors, and any ordering or state obligations.
3. **What moves:** Name functions, rules, or state and their destination. Name layers to keep, merge, or remove.
4. **Caller before → after:** Show a representative call. List what callers and tests no longer need to know. If only file locations change and no focused change or test is simpler, keep the current layout.
5. **Migration:** First characterize important observable behavior at the existing boundary. Move one responsibility at a time; update callers only where needed. Delete obsolete helpers, exports, and redundant tests after the new path covers them.
6. **Risks:** Name what could drift (error mapping, transaction scope, ordering, identity, compatibility) and the assertion that would catch it.

## Worked example: shipping quote

1. **Current responsibilities:** `createQuote` validates the request, fetches carrier rates, and picks the cheapest eligible rate. The checkout and preview routes each sort rates and check carrier exclusions. A change to exclude oversized parcels touched both routes, and both tests had to fake the carrier response.
2. **Proposed modules:** Keep `createQuote(request): Promise<Quote>` as the service entry point, with the same validation, I/O and errors. Add a private `chooseRate(parcel, rates): Rate | undefined` beside it. The rule takes normalized input, does not mutate rates, and returns no rate if none qualifies. The service still translates that result to the existing no-quote error.
3. **What moves:** Move eligibility, tie-breaking, and the empty-list decision into `chooseRate`; leave carrier response mapping and error translation in the service. Remove route-local filtering and sorting.
4. **Caller before → after:** `sortAndFilter(await loadRates(parcel), parcel)` → `createQuote(request)`. Neither route needs the carrier response shape, sort order, or empty-rate rule. One pure policy test can cover exclusions without a carrier fixture.
5. **Migration:** Pin both routes' success, no-quote, and carrier-error behavior. Move the decision into the private function and test it with plain rates. Switch both routes to the service; delete the duplicate helpers and assertions that mock their internals.
6. **Risks:** Equal-priced rates could select a different carrier, and an unavailable carrier must not look like “no eligible rate.” Assert the existing tie winner and the distinct error responses through the service or route.
