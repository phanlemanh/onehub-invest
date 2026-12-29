# VNRE Data API

Real estate data API for Vietnam — markets, listings (RESO Data Dictionary 2.1), price statistics.

Built with [Hono](https://hono.dev) + TypeScript + PostgreSQL/PostGIS.

## Quick Start

### Option 1: Docker (recommended)

```bash
git clone https://github.com/phanlemanh/vnre-data-api.git
cd vnre-data-api
docker compose up -d
# API runs on http://localhost:3001
curl http://localhost:3001/health
```

### Option 2: Local development

```bash
git clone https://github.com/phanlemanh/vnre-data-api.git
cd vnre-data-api
npm install

# Start PostgreSQL with PostGIS (or use your own)
docker run -d --name vnre-db \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=vnre \
  -p 5432:5432 postgis/postgis:16-3.4

# Apply the sample schema (one file, idempotent)
psql $DATABASE_URL -f db/schema.sql

# Seed sample data
psql $DATABASE_URL -f seed.sql

# Start API
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | *(see setup below)* | PostgreSQL connection string |
| `PORT` | `3001` | API port |
| `DATA_API_AUTH` | *(unset)* | `db` = check API keys against the `api_keys` table · `off` = no auth (only with `NODE_ENV=development` / `NODE_ENV=test`, never on Vercel) · unset = no auth in development/test, `db` everywhere else — see [Authentication](#authentication) |
| `DATA_API_ENVIRONMENT` | *(unset)* | **Required whenever keys are checked.** `test` = this deployment serves the sample data (`db/schema.sql` + `seed.sql`) and accepts only test keys (`vnre_test_…`) · `live` = real data, only live keys (`vnre_live_…`). Exactly `test` or `live`; unset or anything else → `503 AUTH_NOT_CONFIGURED` and the Node server refuses to start — see [Test keys and the sandbox](#test-keys-and-the-sandbox) |
| `DATA_API_KEYS` | — | **Removed.** API keys live in the database. Setting it makes the API refuse to serve (`503 AUTH_NOT_CONFIGURED`). |
| `LISTING_KEY_SECRET` | *(empty)* | Secret for the `listingKey` of short-term rentals (HMAC-SHA256). **Required** outside `NODE_ENV=development` / `NODE_ENV=test`: without it the server refuses to start and short-term listings answer `503 LISTING_KEY_NOT_CONFIGURED` |
| `DANH_BA_HMAC_KEY` | *(empty)* | Secret key for the building directory (`/v1/properties`, `/v1/projects`): the API hashes a value it receives (HMAC-SHA256) to recognise — and refuse with `400 SOURCE_CODE_NOT_ACCEPTED` — the internal code of a data source. With the sample database set it to `vnre-sample-directory-key` (the sample schema hashes its made-up codes with that public key, so `/v1/properties/lookup` finds the sample unit; any other value still serves the directory but lookup finds nothing). Unset → both directory routes answer `503 DIRECTORY_UNAVAILABLE` |
| `PUBLIC_URL` | *(empty)* | Public base URL printed as `servers` in `/openapi.json` (e.g. `https://vnre.io`). Only an `https` URL without credentials, query or fragment is accepted; a trailing slash is dropped. Empty or invalid: `NODE_ENV=development` / `NODE_ENV=test` print `http://localhost:<PORT>`, production omits `servers` (clients then use the address the document was served from). |

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/openapi.json` | OpenAPI 3.1 spec |
| GET | `/v1/markets` | List markets — id, name, country, listing count (most listings first) |
| GET | `/v1/markets/:id` | One market — same four fields |
| GET | `/v1/markets/:id/submarkets` | Submarkets — id, name, listing count (by name) |
| GET | `/v1/markets/:id/insights` | **Removed** — `410 GONE` (no self-collected monthly series with enough coverage yet) |
| GET | `/v1/listings` | Listings — for sale, long-term rent, short-term rent — one shape for every `kind` (see below) |
| GET | `/v1/listings/:listingKey` | One listing |
| GET | `/v1/price-stats` | Price statistics by area (median, p25, p75, yield): `?area=` or `?market=` |
| GET | `/v1/coverage` | Self-collected listing count by market |
| GET | `/v1/properties?project=` | Property (building directory): buildings of one project — units are never listed |
| GET | `/v1/properties/lookup?project=&building=&unitNumber=` | Property: look up ONE unit you already know by project + building + unit number |
| GET | `/v1/properties/:universalPropertyId` | Property: one building |
| GET | `/v1/properties/:universalPropertyId/units/:unitKey` | Property: one unit |
| GET | `/v1/projects?q=&stateOrProvince=` | Projects (project directory), active ones by name: search by name — accents and case ignored — and filter by province (`VN-HN`); `buildingCount` equals the `meta.total` of `/v1/properties?project=<projectId>`, a few hours apart at most |
| GET | `/v1/projects?updatedSince=` | Projects changed after a time, whatever their status — to keep a copy in sync (see below) |
| GET | `/v1/projects/:projectId` | One project — developer, legal status, scale, developer price and inventory when published (null otherwise); `404 MERGED` with `mergedInto`, or `404 RETIRED` |
| GET | `/v1/me` | Your API key: data layers, daily caps, usage today, key expiry — does not count against your quota |
| GET | `/v1/deals` | **410 Gone** — merged into `/v1/listings?minBelowMedianPct=` |
| GET | `/v1/asset-stats` | **410 Gone** — renamed `/v1/price-stats` |

### Response fields

#### Listing

A listing is one record of the RESO **Property** resource (RESO calls a listing "Property"; this API's own
`/v1/properties` is the building and unit registry — a different thing). Field names follow the
[RESO Data Dictionary 2.1](https://ddwiki.reso.org) in camelCase; values of `propertyType`, `propertySubType`,
`leaseAmountFrequency`, `livingAreaUnits`, `pricePerAreaUnit` are DD 2.1 `StandardName` lookups. The key list lives in
one file, `src/contract/listing.ts`; `/openapi.json` (`components.schemas.Listing`) is generated from it.
Land listings carry no `propertySubType`; read `propertyType` = `Land`.

Query: `kind` (`sale` · `rent_lt` · `rent_st`; absent = all three), `market`, `area`, `bedroomsTotal`, `limit` (≤ 200,
default 50), `offset`. Good-price filter: `minBelowMedianPct=<n>` (0–50) keeps sale and long-term-rent listings priced
at least `n`% below the median of their comparison group, ordered by that gap; add `project=<project node id>` to compare
inside a project. Errors are `{ "error": { "code", "message" } }`; an unknown `kind` answers `400`.
If the server's register of what each source may be used for (`SOURCE_RIGHTS`, generated) is empty or unusable, every
`/v1/listings` call — list, good-price filter, single listing — answers `503` with code `HIDDEN_SOURCES_NOT_CONFIGURED`
instead of returning listings: the API fails closed rather than exposing sources that must stay hidden. Only sources whose
`listings` right includes `api` are returned; `media` is `null` for sources whose `media` right does not.

Every item carries every key below (`null` when it does not apply to that `kind`):

| Key | RESO DD 2.1 | Old name (≤ 0.1) |
|---|---|---|
| `listingKey` | ListingKey | `offerId` (deals) · `id` (listings) |
| `kind` | extension | — |
| `originatingSystemName` | OriginatingSystemName (source code `S0x`) | — |
| `propertyType`, `propertySubType` | PropertyType, PropertySubType | `propertyType` (internal code) |
| `listPrice` | ListPrice | `priceVnd` |
| `leaseAmount`, `leaseAmountFrequency` | LeaseAmount, LeaseAmountFrequency (`Monthly` · `Daily`) | `priceVnd` · `priceListed` |
| `livingArea`, `livingAreaUnits` | LivingArea, LivingAreaUnits (`Square Meters`) | `areaM2` |
| `salePricePerArea`, `leasePricePerArea`, `pricePerAreaUnit` | SalePricePerArea, LeasePricePerArea, PricePerAreaUnit | `pricePerm2` |
| `bedroomsTotal` | BedroomsTotal | `bedrooms` |
| `bathroomsTotalInteger` | BathroomsTotalInteger | `bathrooms` |
| `city` | City (ward name) | `phuong` · `area.name` |
| `mlsAreaMinor`, `mlsAreaMajor` | MLSAreaMinor (ward id), MLSAreaMajor (market id) | `area.id`, `marketId` · `market.id` |
| `latitude`, `longitude` | Latitude, Longitude (`null` where the database has no coordinates column) | `lat`, `lng` |
| `buildingName`, `unitFloorLocation` | BuildingName, UnitFloorLocation (text as written on the listing) | — |
| `streetName` | StreetName (street name from the listing; house numbers and alley numbers are removed, the alley word stays: "Hẻm Phạm Văn Chiêu"; `null` when the listing gives no street name) | — |
| `stories`, `frontageLength` | Stories (integer), FrontageLength (metres) | — |
| `subdivisionName` | SubdivisionName (project name, from the project-level price rank) | — |
| `onMarketTimestamp` | OnMarketTimestamp | `firstSeen` |
| `media` | Media (always `null` for now) | `photoUrls` · `photos` |
| `lastSeenTimestamp` | extension | `lastSeen` |
| `confidence` | extension | `confidence` |
| `repostCount` | extension | `nReposts` |
| `listingTitle`, `spaceType`, `accommodates`, `minimumNights`, `reviewCount` | extension (short-term rent) | `name`, `roomType`, … |
| `occupancyRate`, `averageDailyRevenue` | extension (short-term rent, from the nightly calendar) | `stats.occupancy`, `stats.revenue` |
| `belowMedianPct`, `comparableMedianPricePerArea`, `priceRank` | extension (good-price comparison) | `discountPct`, `medianPerm2`, `rank` (deals) |

Extensions are declared with their DD lookup in `pipeline/mappings.yaml` (`api_extensions.listing`) of the main repo.

`listAgent` (RESO `Property.ListAgent` → `Member`) — **only for API keys whose agreement includes layer `L3`**, and only
within the client's daily quota of listings with contact (`daily_contact_quota`; internal 20,000, partner 2,000 by default).
Over the quota the listing is still returned, without `listAgent`; keys without `L3` never see the key at all. Sub-keys:
`memberFullName`, `memberPreferredPhone` (E.164, `null` when the source number is malformed) and `phoneBasis` (extension:
`posted` — the number printed on the listing, `linked` — a number matched from another listing of the same seller).
Responses to `L3` keys carry `X-Contact-Limit` and `X-Contact-Remaining`. Date of birth, gender and messaging-account ids are
never returned.
`priceRank` (when the price-rank table is available) keeps the sub-keys `level`, `node`, `n`, `median`, `p20`,
`percentile`, `label`, `needsVerification`, `metric`, `bedroomsGroup`, `reason`. `meta`: `total`, `limit`, `offset`.

`GET /v1/markets`, `GET /v1/markets/:id` — `id`, `name`, `countryCode`, `listingCount` (self-collected short-term rental
listings, wards included); the list is ordered by `listingCount` then name, `meta`: `total`, `limit`.
`GET /v1/markets/:id/submarkets` — `id`, `name`, `listingCount`, ordered by name; `meta`: `total`.

`GET /v1/coverage` — one row per Vietnamese market: `areaId`, `name`, `ourListings` (self-collected short-term rental
listings in the market, including its wards). Markets with no listings yet are included with `ourListings: 0`.

Data boundaries: this API never returns the text, images, group name or sender name of community posts, and never
reads or returns calibration-source data — those stay in the internal operations portal.

## Property — danh bạ nhà (building directory)

**«Property» here is VNRE's building directory, NOT the RESO `Property` resource.** In RESO Data Dictionary 2.1 the
`Property` resource is a listing (that is `/v1/listings`); a physical building is identified by `UniversalPropertyId` plus
the `Building` resource. Field names inside follow DD 2.1 (`Building.*`; `Property.UnitFloorLocation`, `LivingArea`, …).
The single key list is `src/contract/property.ts`; `/openapi.json` publishes it as `PropertyBuilding`, `PropertyUnit`,
`PropertyUnitLookup`.

| Key | DD 2.1 | Meaning |
|---|---|---|
| `universalPropertyId` | Building.UniversalPropertyId | building UPI (`urn:vnre:upi:1:VN:<ISO 3166-2>:<buildingKey>`) |
| `buildingKey` | Building.BuildingKey | opaque `bld_…` key |
| `buildingName` | Building.BuildingName | building name |
| `complexName` | Building.ComplexName | sub-zone (phân khu) of that project, never the smaller cluster inside it nor a commercial or parking area; null when the building is in no named sub-zone |
| `subdivisionName` | Building.SubdivisionName | name of the nearest project above the building |
| `projectId` | extension | project node id — pass it as `?project=` |
| `city` | Building.City | ward (Vietnamese addresses are ward + province) |
| `stateOrProvince` | Building.StateOrProvince | ISO 3166-2:VN code (local value — the DD lookup lists US/CA states) |
| `country` | Building.Country | `VN` |
| `catalogTier` | extension | `xac_minh` · `suy_ra_manh` · `mot_loi_khai` (catalogue confidence) |
| `unitCount` | extension | active units in the building |
| `activeListingCount` | extension | active listings linked to the building (refreshed every 10 minutes) |
| `unitKey` | extension | opaque `unt_…` unit key |
| `unitFloorLocation` | Property.UnitFloorLocation | floor |
| `livingArea`, `livingAreaUnits` | Property.LivingArea, LivingAreaUnits | area, `Square Meters` |
| `bedroomsTotal`, `bathroomsTotalInteger` | Property.BedroomsTotal, BathroomsTotalInteger | rooms |
| `propertySubType` | Property.PropertySubType | `Condominium`, or null |
| `unitNumber` | Property.UnitNumber | **lookup only**: echoes the unit number you sent |

Rules: units are looked up one at a time — there is no unit listing, no floor/stack key, and `unitKey` is random, so one
unit does not lead to another. Source-system codes are never returned and never accepted as input
(`400 SOURCE_CODE_NOT_ACCEPTED`). Ambiguous names return `400 AMBIGUOUS_PROJECT` / `AMBIGUOUS_BUILDING` /
`AMBIGUOUS_UNIT`; merged records return `404 MERGED` with `mergedInto`. Where the directory tables are absent the routes
return `503 DIRECTORY_UNAVAILABLE`.

#### Project — keeping a copy

A `projectId` never changes and never disappears silently. To keep your own list:

1. Read every page of `/v1/projects?limit=100` once. Store the projects and `meta.asOf`.
2. Later, read every page of `/v1/projects?updatedSince=<the meta.asOf you stored>`, update your copy by `projectId`, store the
   new `meta.asOf`. Never use your own clock as `updatedSince`: changes are stamped before they are published, so you would miss some.
3. If `meta.asOf` changes between two pages, the list was refreshed: start that read again from the first page.
4. Do not combine `updatedSince` with `q` or `stateOrProvince` when keeping a copy: a project that changes name or province leaves
   the filter, so you would never see that change. Read every change, then keep the provinces you need.

Rows from step 2 carry a `status`: `active`, `merged` (use `mergedInto`) or `retired`. Mark merged and retired projects in your copy;
do not delete what you attached to them. `modificationTimestamp` does not move when only developer price or inventory
(`builderPrice*`, `inventory*`) changes — those have their own dates; read them again when you need them.

## Authentication

API keys live in the database (tables `api_clients`, `api_agreements`, `api_keys`, `api_usage_daily` — see `db/schema.sql`).
Only the SHA-256 of a key is stored; the key itself is shown once, when it is created. Create a client, its agreement and a
key with:

```bash
DATABASE_URL=... npm run khoa:tao -- --org "Acme" --kind partner --by you@example.com [--layers L0,L1,L2,L3] [--het-han 2027-01-01T00:00:00Z]
```

The key (`vnre_live_…`, 53 characters; the database keeps only its SHA-256 hash and its first 16 characters) is printed once on stdout. Then include it in requests:

```bash
curl -H "Authorization: Bearer $YOUR_API_KEY" http://localhost:3001/v1/markets
# or
curl -H "X-API-Key: $YOUR_API_KEY" http://localhost:3001/v1/markets
```

| Situation | Answer |
|---|---|
| No key, unknown key, revoked key (`revoked_at`), expired key (`expires_at`), client `disabled` | `401 UNAUTHORIZED` — one message for every reason |
| Key whose current agreement does not include the endpoint's data layer (or no current agreement) | `403 LAYER_NOT_GRANTED` |
| Key tables missing | `503 AUTH_NOT_CONFIGURED` |
| Database unreachable | `503 AUTH_UNAVAILABLE` |

Revoking a key, disabling a client or closing an agreement takes effect within 30 seconds (lookup cache).

### Test keys and the sandbox

New partners get a **test key** first. It works only on a deployment that declares `DATA_API_ENVIRONMENT=test` and runs on
the sample database built from `db/schema.sql` + `seed.sql`; live keys work only on `DATA_API_ENVIRONMENT=live`.

```bash
DATABASE_URL=... npm run khoa:tao -- --org "Acme" --kind partner --by you@example.com --thu   # prints vnre_test_… once
```

| Situation | Answer |
|---|---|
| Test key (`vnre_test_…`) on the live deployment, or live key (`vnre_live_…`) on the sandbox | `401 KEY_ENVIRONMENT_MISMATCH` — the message names the deployment to use; not counted against your quota |
| Sandbox not on the sample database, or live deployment pointed at the sample database | `503 DATASET_MISMATCH` on every data route; the Node server refuses to start |
| Keys checked but `DATA_API_ENVIRONMENT` unset or not exactly `test`/`live` | `503 AUTH_NOT_CONFIGURED`, `/health` `503` |

The sample database carries a one-row marker table, `data_api_dataset` (row `test`); a database built from the real
migrations never has it. `GET /v1/me` says which kind of key you are using in `data.environment` (`test` or `live`).

### Your key: `GET /v1/me`

Needs a key like every data endpoint (same `401` rules), but carries no data layer and **does not count against your
daily quota** — it still answers when you have hit the cap. Usage is counted per customer, all keys together, for today in
Vietnam time; `…Remaining` is the cap minus usage, never below 0. Every agreement sets both daily caps, so `quota` and
`…Remaining` are `null` only when the key has no active agreement — `layers` is then empty and data requests are refused.

What `usage.calls` counts: a request counts once it has passed every check — a valid key, an active agreement, for a route
that carries a data layer, that layer in your agreement, and calls still below your daily cap — whatever its result after
that (`404` and `410` included, also for unknown or retired paths). Not counted: any request refused before or at the
quota check (for example every request made while the key has no active agreement, a `429 DAILY_QUOTA_EXCEEDED` once the
cap is reached, or a `503 USAGE_UNAVAILABLE` when usage cannot be counted), `/v1/me` itself, and the endpoints that never
read a key (`/health`, `/openapi.json`, `/docs`).

```json
{
  "data": {
    "environment": "live",
    "layers": ["L0", "L1", "L2"],
    "quota": { "dailyCalls": 1000, "dailyContactListings": 50 },
    "usage": {
      "day": "2026-12-12",
      "timeZone": "Asia/Ho_Chi_Minh",
      "calls": 120,
      "contactListings": 3,
      "callsRemaining": 880,
      "contactListingsRemaining": 47,
      "resetsAt": "2026-12-12T17:00:00.000Z"
    },
    "key": { "expiresAt": null }
  }
}
```

The answer never contains the key, its hash or prefix, or any internal id. If the usage counter cannot be read the answer
is `503` with `{"error":{"code":"USAGE_UNAVAILABLE",…}}`.

The API is **closed by default**:

| Environment | `DATA_API_AUTH` |
|---|---|
| `NODE_ENV=development` or `NODE_ENV=test`, not on Vercel | unset or `off` → no auth (local development and tests); `db` → keys required |
| Anything else — `NODE_ENV=production`, `NODE_ENV` unset, any other value, any Vercel deployment | unset or `db` → keys required, and the Node server refuses to start without the key tables; `off` → misconfigured |
| Any environment | `DATA_API_AUTH` other than `db`/`off`, or `DATA_API_KEYS` set → every data route answers `503` with `{"error":{"code":"AUTH_NOT_CONFIGURED",…}}`, `/health` answers `503` with `"status":"misconfigured"`, and the Node server refuses to start |

`/openapi.json` is always served; `/health` needs no key.

## Data layers

Every endpoint belongs to exactly one data layer, declared in ONE table: `src/contract/route-layers.ts`
(`ROUTE_LAYERS`). The same table is printed into `/openapi.json` — each path carries `x-data-layer`, and the document root
carries `x-data-layers` with the four layer descriptions.

| Layer | Meaning | Endpoints |
|---|---|---|
| `L0` | Catalog | `/v1/markets`, `/v1/markets/{id}`, `/v1/markets/{id}/submarkets`, `/v1/properties/**`, `/v1/projects/**` |
| `L1` | Aggregated market data | `/v1/price-stats`, `/v1/coverage` |
| `L2` | Individual listings | `/v1/listings`, `/v1/listings/{listingKey}` |
| `L3` | Seller contact fields inside a listing — field-level, never a route | — |
| `none` | No data | `/health`, `/openapi.json`, the endpoints that answer `410 GONE`, and `/v1/me` (key required, see above) |

Closed by default: an endpoint mounted in the app but missing from the table answers
`503` with `{"error":{"code":"ROUTE_LAYER_NOT_DECLARED",…}}` and its handler never runs. The check runs after
authentication, so a wrong key still gets `401` first. Adding an endpoint = adding its line to `ROUTE_LAYERS`.

## Database Schema

`db/schema.sql` is the one sample schema for this API: PostgreSQL with PostGIS and pgcrypto (`hmac()` for the
`listingKey` of short-term rentals). It builds every table and view the routes read on an empty database; `seed.sql`
adds demo rows for every route. The Docker setup applies `db/` on first start (`docker-entrypoint-initdb.d`).

Key tables:
- `areas` — markets and wards with PostGIS polygons
- `listings` — short-term rental listings; `nights` — nightly availability and pricing calendar
- `sale_offers` — for-sale and long-term-rent listings
- `offer_price_rank` — price rank of each listing in its comparison group (computed by the pipeline); `v_ruler_p2` —
  ward × property-type median price per m², the fallback when the rank table is empty
- `market_metrics`, `market_asset_stats` — monthly market metrics, price statistics per area

## Self-Hosting

### Railway / Fly.io / Render

1. Create a PostgreSQL database with PostGIS extension
2. Set `DATABASE_URL` environment variable
3. Deploy this repo
4. Apply `db/schema.sql`, then `seed.sql`
5. Set `DATA_API_ENVIRONMENT=test` (this database is sample data) and create a test key with `npm run khoa:tao -- … --thu`

### Vercel

`vercel.json` pins the **Hono** framework preset: Vercel builds `src/app.ts` (its default export is the Hono app) into
one function behind a catch-all route, so `/health`, `/openapi.json` and `/v1/*` are served at the domain root. Set
`DATABASE_URL` and `DATA_API_ENVIRONMENT=live` for the Production environment (set the variable **before** deploying a version
that requires it, or every data route answers `503`); leave `DATA_API_AUTH` unset (keys are checked against `api_keys`). A
sandbox deployment sets `DATA_API_ENVIRONMENT=test` and points `DATABASE_URL` at a database built from `db/schema.sql` +
`seed.sql`.

Before pushing a change to `vercel.json` or the entry files, build it on your machine the way Vercel will — no deploy,
no network call to Vercel:

```bash
node scripts/kiem-vercel-build.mjs        # vercel build in a temp copy, then /health 200 and 401 without a key
```

After a deployment, and after a rollback, check the live URL:

```bash
bash scripts/kiem-ban-chay.sh https://<your-domain> <API_VERSION>   # /health 200 with version (= API_VERSION) · /v1/markets without key → 401
```

Roll back production to the previous deployment that worked:

```bash
vercel ls vnre-data-api                           # find the previous deployment with status Ready
vercel rollback <previous-deployment-url> --yes   # production domain points to it again (no rebuild)
bash scripts/kiem-ban-chay.sh https://<your-domain>
vercel promote <fixed-deployment-url> --yes       # later: undo the rollback once a fixed build is Ready
```

After `vercel rollback`, new pushes still build but do not take the production domain until you run `vercel promote`.

### Docker

```bash
docker build -t vnre-data-api .
docker run -p 3001:3001 \
  -e DATABASE_URL=postgres://... \
  vnre-data-api
```

## License

[MIT](LICENSE)
