# Ittifaq — Full Technology Stack

Django-based classifieds platform (Dubizzle-style).

## Frontend

- **Web app:** React with Next.js (SSR/SSG) — organic search traffic to listing pages is a primary acquisition channel.
- **Styling:** Tailwind CSS — consistent templates across hundreds of categories.
- **Language:** TypeScript — category-specific attribute shapes need static typing.
- **Mobile:** Flutter (OLX's real stack) or React Native for web code-sharing. Native Swift/Kotlin only with the budget for best-in-class per-platform performance (Avito and OLX both run native teams at scale).

## Backend

- **Core business logic:** Django (Python) — listings, categories, users, moderation rules, CRUD-heavy logic. Mirrors Python's role in Avito's four-language backend and Django's presence in OLX's stack.
- **High-load services:** Go — narrow layer for search gateways, rate limiting, and anti-fraud. Complements Django rather than replacing it, as at Avito and OLX.
- **API style:** REST first via Django REST Framework. GraphQL later only if web/mobile/partner API divergence demands it.

## Data layer

- **Primary datastore:** PostgreSQL — Django ORM ecosystem, proven at Avito/OLX scale (Avito runs 10TB+). MySQL is valid if the team has more operational experience.
- **Archival/flexible data:** MongoDB — archived/historical listings at high volume (Craigslist: 2.5B+ archived postings in sharded replica sets). Not for chat.
- **Caching:** Redis or Memcached — both proven at scale; Memcached excels at rendered-page caching (Craigslist's use case).
- **Search:** Elasticsearch/OpenSearch, or Sphinx as a leaner alternative (300M+ daily queries at Craigslist).
- **Media storage:** Plain filesystem (XFS) or S3-compatible object storage — Craigslist stores images directly on disk, simpler and cheaper at scale than expected.

## Messaging / streaming

- **Kafka** — listing-created, user-interaction, and moderation events across services (used at Avito and OLX).

## Auth & payments (MENA-specific)

- **Auth:** Phone-number/OTP-first (Firebase Auth, or Django auth + regional SMS gateway). Phone-first dominates MENA, not email-first.
- **Payments:** PayTabs, Telr, or HyperPay — support regional card networks such as Mada, unlike Stripe.

## Infrastructure

- **Containers/orchestration:** Docker + Kubernetes (both companies' real deployments).
- **IaC:** Terraform (OLX's stack).
- **CDN:** Akamai (OLX's real choice) or Cloudflare for smaller scale.
- **CI/CD:** GitLab CI (OLX's confirmed tool).

## Observability

- **Monitoring:** Grafana (Avito).
- **Error tracking:** Sentry (Avito).
- **Logging:** ELK-adjacent stack, reusing the Elasticsearch/OpenSearch deployment.

## Locally installed toolchain

| Tool | Version |
| --- | --- |
| Python | 3.14.7 |
| Node.js | 23.11.0 |
| npm | 12.2.1 |
| pnpm | 11.28.4 |
| yarn | 1.22.22 |
| Bun | 1.4.5 |
| Go | 1.27.1 |
| Flutter | 3.50.1 (stable, Dart 3.14.0) |
| Docker | 29.6.1 |
| Docker Compose | v5.2.0 plugin + v5.8.0 standalone |
| kubectl | 1.37.1 |
| Terraform | 1.17.2 |
| PostgreSQL | 18.6 |
| Redis (Valkey) | 9.1.2 |
| MongoDB | 8.2.4 |
| Git | installed |

Project packages (Django, DRF, Next.js, Tailwind, etc.) are not installed yet — the `frontend/` and `backend/` folders are intentionally empty.


Here's a sensible build order, grouped into phases based on dependencies (what needs to exist before the next layer can function):

Phase 1 — Platform bedrock (everything else depends on this)
api-gateway (basic routing/rate limiting; auth middleware added later)
auth-service
otp-service
session-service
user-profile-service
role-permission-service
notification-service

These six/seven exist in almost every vertical downstream — login, identity, and messaging are prerequisites for KYC, checkout, bookings, everything.

Phase 2 — Trust & money primitives
kyc-verification (needed before real wallets, brokerage, lending)
ledger-service (the source of truth for money movement)
payment-gateway
wallet-service
invoice-service

Ledger before wallet — wallet balances should be derived from ledger entries, not the other way around.

Phase 3 — Core commerce loop
catalog-service
cart-service
order-service
search-service
vendor-management-service
review-rating-service

This is the minimal "browse → cart → order" loop. Order-service needs payment-gateway/wallet-service from Phase 2.

Phase 4 — Advanced fintech (built once ledger/wallet/KYC are stable)
credit-scoring-service
installment-engine
savings-circle-service
brokerage-engine

These layer risk/credit logic on top of transaction history and KYC, so they come after Phase 2-3 generate real data.

Phase 5 — Logistics (needed once orders exist to fulfill)
dispatch-service
geolocation-tracking
fleet-management-service
route-optimization-engine
eta-prediction-service
proof-of-delivery-service

Dispatch/geolocation first (basic assignment + tracking), then the optimization/ML layers that enhance them.

Phase 6 — Vertical domains (mostly parallel, independent of each other, but depend on Phases 1–3)
Healthtech: appointment-booking-service → telemedicine-service → prescription-service → medical-imaging-service
Proptech: listing-service → lead-management-service → valuation-engine → virtual-tour-service
Mobility: trip-booking-service → fare-calculation-service
Edtech/HR: course-catalog-service → video-streaming-service; job-listing-service → applicant-matching-engine → skills-assessment-service

These can be built in any order relative to each other — sequence within each vertical follows "list/catalog before matching/pricing logic."

Phase 7 — Intelligence & observability layer (needs real data flowing from Phases 1–6)
analytics-ingestion-service
crash-bug-reporting-service
dashboard-service
fraud-detection-service
ab-testing-service
nlp-insights-service
recommendation-engine
