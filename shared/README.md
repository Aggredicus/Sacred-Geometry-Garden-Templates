# Parcel exchange 1

The canonical implementation is in this directory. Both clients use the same source offline, with no runtime dependency on each other's hosting. Run `python shared/sync.py --finder ../finder` to embed the modules in Garden and Property Finder. Add `--check` to verify exact parity. Rebuild Finder using `python tools/atlas.py build` there and both Garden editions after syncing.

## Contract

`ParcelEngine.query(streetOrParcelNumber, signal)` requests up to 12 candidates on demand. Require explicit selection. Search uses a street prefix before the first comma or a 12-digit parcel number. No property is selected based on a locality, geocoder, listing, or mailing city. There is no assessor, owner or zoning lookup. Parcel Mapper links by ID. Property Search and recorded-document links open the county services for manual review.

A single RFC 7946 GeoJSON Feature carries a Polygon or MultiPolygon with original WGS84 longitude, latitude rings. The stable ID combines the provider and parcel number. Properties include schema `parcel-1`, county code, parcelId, street, city, acres, condo flag, source endpoint, UTC retrieval timestamp, CRS, record links and a tax map precision label. Imported files are untrusted. Validation checks the schema and basic ring integrity, not authenticity or full topology. Use original records for verification. Never infer a surveyed boundary, wall position, zoning permission, ownership or parcel history. Do not publish parcel copies without checking applicable terms.

## Coverage

The first adapter supports Kent County, Michigan (US-MI-081). It uses the county ParcelsPublicView FeatureServer layer 0, requests GeoJSON in EPSG:4326, and reads PPN_TEXT, PROPERTYADDRESS, PROPADDRESSCITY, ACREAGE and CONDO_FLAG. The lookup does not crawl, collect owners or perform bulk downloads. Rate limits, completeness, and redistribution rights remain unverified. This is one part of Property Finder's P01/P02 roadmap. Additional counties, assemblages, historical IDs, and zoning layers require separate adapters and tests.

## Tests

Run `node tests/parcel.mjs`. With both repositories, a premium build, Playwright, Chromium and the Leaflet 1.9.4 assets, run `python tests/parcels.py`. Set CHROMIUM and LEAFLET_DIR as needed. The default test uses synthetic parcel and footprint data. PARCEL_RESPONSE optionally replays the Grandville public library sample locally. The elevation test uses synthetic heights.
