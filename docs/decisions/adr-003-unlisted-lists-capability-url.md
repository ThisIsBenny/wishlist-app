# ADR-003: Unlisted wishlists are capability links (read + mark-bought without auth)

## Status

Accepted

## Date

2026-12-04

## Context

wishlist-app is a family wishlist tool. The core gift-buying flow must work for people **without an account** (relatives, friends): open a shared link, see the wishlist, mark items as bought. Authentication (ADR-002) exists to protect management (create/edit/delete) for owners, not to gate the guest flow.

The `public` flag on a wishlist controls **homepage listing** only (`GET /api/wishlist` returns public-only lists for anonymous callers). A list with `public=false` is unlisted, but `GET /api/wishlist/:slugText` and `POST /api/wishlist/:id/item/:itemId/bought` are `@Public()` — anyone with the link can read it and mark items as bought.

This behavior existed since the first version and is intended, but was never written down as a decision — a code review on 2026-12-04 flagged it again as a potential security gap ("private lists leak via slug"). This ADR records the intent so future reviews/audits reference it instead of re-flagging.

## Decision

1. **`public=false` means unlisted, not locked.** Everyone with the list link (slug) can read the wishlist and mark items as bought. Both endpoints stay `@Public()`.
2. All other mutations (create/update/delete of wishlists and items) stay JWT-protected (ADR-002). Guests can only **mark** as bought; **un-marking** and editing is reserved for logged-in owners (edit mode).

## Alternatives Considered

### Lock unlisted lists behind authentication
- Pros: strongest access control
- Cons: breaks the guest flow — relatives would need accounts to view and buy
- Rejected: defeats the product purpose

### Signed, expiring share links per wishlist
- Pros: real capability tokens with revocation
- Cons: link management UI + backend plumbing for a family-scale tool; no revocation requirement today
- Rejected for now; this is the natural follow-up if links ever need to be revoked

### Random share tokens instead of human-readable slugs
- Pros: slugs like `/vincent` are guessable, so a slug is not a strong secret
- Cons: ugly shared links, extra migration
- Rejected for now: accepted residual risk (see Consequences); revisit if the content ever becomes sensitive

## Consequences

- The guest flow stays account-free: share link → read → mark as bought.
- Guests cannot un-mark; owners fix mistakes in edit mode (JWT-protected).
- **Residual risk, accepted:** slugs are human-readable and rate-limited write surface is global (100 req/min, dedicated `markItemBought` throttle remains deferred — see `docs/security-hardening-2026-05.md`, Open Recommendations). Fine for a private deployment; would need revisiting with public/hosted data.
- Future reviews and audits should treat "unlisted lists readable via slug" as intentional design (this document), not a finding.
