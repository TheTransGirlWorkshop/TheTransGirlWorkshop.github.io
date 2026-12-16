# TheTransGirlWorkshop.github.io

Official website for The Trans Girl Workshop — games, Discord bots, mods, tools and experimental projects.

This repository is the public static website only. Private project source code is kept elsewhere.

## Publishing catalogue changes

Edit `.github/site/catalogue.json` for product names, descriptions, prices, status and listings. Run `python .github/site/render.py` from the repository checkout, then review and commit the generated pages and feeds with the change. Product article layouts and longer supporting copy live in `.github/site/articles.json`. The Launcher feed keeps the client’s existing operational fields, including the legacy release and playtest flags, and publishes the catalogue display status separately.


## TGW ecosystem website — administration preview

This branch implements the first stage of the v1.1 Master Development Plan. It is **not ready for production deployment** until the existing Cloudflare project and private Workshop backend are audited. The current static product pages, legacy launcher download, `/launcher/catalog.json` operational fields and purchase links are preserved. TGW Nexus is the planned name, not a claim that the desktop installer has already been rebranded.

### Preview configuration (owner approval; no production credentials in Git)
1. Make a separate Cloudflare Pages preview project from this branch, keeping the production domain and production project unchanged.
2. Create an isolated D1 database; apply `migrations/0001_admin_catalogue.sql` and `0002_seed_catalogue.sql` to that preview database, bind it to Pages Functions as `TGW_CATALOGUE_DB`. Do not migrate the existing account/entitlement/payment database. The seed is a copy of the public catalogue, not a financial import. Confirm budget limits first.
3. Create a Cloudflare Access application covering both `/admin/*` and `/api/admin/*` on the preview hostname, with an explicitly allowed owner account and MFA enforced by the identity provider. Configure server-side variables `ACCESS_ISSUER` (the HTTPS team domain), `ACCESS_AUD` (the app audience), and `ADMIN_EMAILS` (comma-separated authorised owner emails). The code validates the signed Access assertion against the configured issuer, audience, expiration and allowlist. Never place tokens or keys in source. If configuration is absent the admin refuses access.
4. Verify routing is handled by Pages Functions, including direct `/admin/` access. Do not publish this as a plain static GitHub Pages admin. Use a protected preview hostname and confirm direct origin paths fail authentication.
5. In the admin, apply local changes, save a draft with a reason, and publish explicitly. The published catalogue API drives the dynamic storefront cards, product detail page and homepage CMS. Revision checks and the database audit trigger preserve history; restore an earlier published revision from Activity log. The price rules and checkout availability are independent of development and release state.
6. Run the test commands below. Verify mobile/desktop UI, Access MFA, direct endpoint denial, draft isolation, stale-revision errors, publish/revert, hidden-product behaviour and rollback. **Existing static deep links, search index and legacy Launcher feed still contain original catalogue data**; do not treat the preview as fully synchronised, private/hidden legacy listings may still exist in static content. Integrate and verify server-side legacy route/SEO publication before production cutover.

### Validation and outstanding work
```sh
python .github/site/render.py
node --test tests/policy.test.mjs
```
The admin sales tab explicitly reports unavailable rather than inventing transactions. Reconcile and integrate the existing Workshop service, Stripe payment ledger, entitlement and refund APIs before enabling finance reports or new purchases. Third-party onboarding, submissions, payout accounting, media uploads, configurable staff roles, scheduled publishing and Nexus client sync are subsequent implementation work. No real charges, paid submissions, releases or new downloads are enabled here. D1/Access are preview candidates, not a final infrastructure decision.

Audit the existing local solution at `D:\\TheTransGirlWorkshop\\WorkshopLauncher\\Workshop.sln`, including `service/`, `src/Workshop.Core/`, Publisher and Launcher API contracts; keep source read-only for this website phase. No desktop changes are included.
