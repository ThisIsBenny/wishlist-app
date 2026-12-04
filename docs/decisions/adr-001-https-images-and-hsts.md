# ADR-001: Enforce HTTPS for Images and Add HSTS Header

## Status

Accepted (amended 2026-12-04: inline data URLs allowed for wishlist `imageSrc`, see Amendment below)

## Date
2026-05-29

## Context

A security audit revealed two related weaknesses in transport security:

1. **`imageSrc` fields accepted any scheme** (including `http://`). This could cause mixed-content warnings in browsers and expose users to MITM attacks on image resources.

2. **No HSTS header** was set, meaning browsers were not instructed to always use HTTPS for this domain. A first-visit user could be served over HTTP before being redirected, opening a window for SSL stripping attacks.

## Decision

1. **Enforce HTTPS-only on `imageSrc` fields** via Zod schema validation — both `WishlistItemSchema` and `WishlistSchema`. Empty strings (no image) are still permitted for backward compatibility.

2. **Add `Strict-Transport-Security` header** with `max-age=31536000; includeSubDomains` alongside existing security headers in `main.ts`.

## Alternatives Considered

### Block all non-HTTPS image URLs
- Pros: Maximum security
- Cons: Breaks existing wishlists that have HTTP image URLs; metadata extraction from some sources occasionally returns HTTP URLs
- Rejected: Too aggressive for current deployment stage

### Allow HTTP images but emit CSP report-only
- Pros: No breaking change, gains observability
- Cons: CSP reporting infrastructure not set up; adds complexity without enforcement
- Rejected: Right fix is enforcement, not reporting

### Skip HSTS for now
- Pros: No risk of misconfiguration
- Cons: Leaves SSL stripping vector open
- Rejected: HSTS is industry-standard best practice with negligible risk of misconfiguration

## Consequences

- **Positive**: Eliminates mixed-content warnings; browsers auto-upgrade to HTTPS after first visit
- **Negative**: Any existing wishlist with an HTTP image URL will fail validation on update. The user must update to an HTTPS URL. Since metadata extraction returns HTTPS URLs from most sources, migration impact is expected to be minimal.
- **Note**: HSTS `max-age` of 1 year means users visiting today will have HTTPS forced until May 2027. If HTTPS is ever disabled, users on this header will be unable to access the site.

---

## Amendment 2026-12-04: Inline image data URLs for wishlist `imageSrc`

**Context.** The `Wishlist.update` payload rejected inline `data:image/...` URLs that the `InputFile` component (drag & drop / file picker, client-side capped at 200×200 px) produces via `FileReader.readAsDataURL`. The profile image upload feature was unusable since the HTTPS-only rule above went live: writes failed first with `unrecognized_keys` (frontend sent the full wishlist object), and after stripping those keys the remote-URL refine rejected the data URL.

**Decision.** `WishlistSchema.imageSrc` (create/update of a wishlist) now accepts, in addition to HTTPS URLs and empty strings:

- `data:image/<subtype>;base64,<payload>` where `<subtype>` is not SVG,
- total length ≤ 100,000 chars (~75 KB decoded). The cap is transport-aligned with the Express/body-parser default JSON limit (100 KiB) — a larger cap would be unreachable for legitimate payloads and would move the rejection from a clean 400 (Zod) to a transport-level 413/500.

**Why this is safe.** Writes require authenticated users (JWT guard) and are globally rate-limited; the MIME whitelist excludes SVG (script container / XSS vector); the base64 charset whitelist leaves no way to smuggle markup; the size cap bounds DB rows and payloads. A pixel cap (200×200) does not bound bytes — high-entropy PNGs at 200×200 can reach ~215k chars and are intentionally rejected; client-side re-encode/downscale of uploaded files is the documented follow-up. `WishlistItemSchema.imageSrc` stays HTTPS-only — item images come from the SSRF-validated metadata pipeline, not from user file uploads.

**Alternatives considered.** A dedicated file-upload endpoint with object storage: proper long-term solution, over-engineered for the current scale (single-instance SQLite). Frontend-only workaround (host images externally): breaks the self-contained product flow. Rejected both.
