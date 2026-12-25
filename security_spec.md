# Security Specification — Reel Quest

## Data Invariants
1. A `WatchlistItem` document may only exist under `/users/{uid}/watchlist/{movieId}` where `{uid}` matches `request.auth.uid` and `request.resource.data.ownerId == request.auth.uid`.
2. Users may only read (`get`, `list`), create, and delete their own watchlist entries. Cross-user reads, listings, creates, updates, and deletes are strictly denied.
3. Every `create` operation requires a verified email (`request.auth.token.email_verified == true`), strict key allowlisting (`hasAll` + `hasOnly`), validated ID format (`isValidId`), server timestamp (`createdAt == request.time`), integer ranges (`year` 1888–2035, `matchScore` 1–100), bounded strings, and bounded mood array (`1 <= moods.size() <= 3` with string type check on `moods[0]`).
4. Updates to watchlist entries are disallowed (`allow update: if false;`) because items are saved and deleted atomically rather than mutated in place.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/alice/watchlist/item-1` -> DENIED
2. Unauthenticated list of `/users/alice/watchlist` -> DENIED
3. Cross-user read: `bob` reading `/users/alice/watchlist/item-1` -> DENIED
4. Cross-user list: `bob` listing `/users/alice/watchlist` -> DENIED
5. Identity spoofing: `alice` creating `/users/alice/watchlist/item-1` with `ownerId: "bob"` -> DENIED
6. Unverified email: `alice` with `email_verified: false` creating a watchlist item -> DENIED
7. Shadow field injection: `alice` adding `isAdmin: true` to a create payload -> DENIED
8. Invalid `movieId` containing slashes/spaces or length > 128 -> DENIED
9. Oversized `oneLinePitch` (length 2000 > 280) -> DENIED
10. Out-of-range `matchScore` (`150` > `100` or `0` < `1`) -> DENIED
11. Unbounded `moods` array (4+ items) or non-string first element -> DENIED
12. Forged client `createdAt` timestamp not equal to `request.time` -> DENIED
