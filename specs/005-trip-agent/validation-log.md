# Validation log: trip agent

What was run, when, and what it showed. Newest entries at the bottom of each section.

## Baseline (T005)

- **Date**: 24 November 2026
- **Commit**: `e9f7d8c` (`origin/main`), in the worktree `.worktrees/trip-agent`, Node 24.21.0
- `pnpm test`: 225 test files, 4,697 tests, all passed
- `npx tsc -p convex/tsconfig.json`: no errors
- `npx eslint --no-warn-ignored --ignore-pattern '.scratch/**' --ignore-pattern '.worktrees/**' .`: no errors
- `pnpm build`: the first run compiled every route and then stopped with a notice that Next.js 16.4.3 has a known security advisory and should be upgraded. The second run finished without error. The upgrade was not made here; it is the owner's call.

## Road table (T009)

- **Date**: 24 November 2026
- **Data**: Geofabrik `malaysia-singapore-brunei-latest.osm.pbf` (254 MB), downloaded 24 November 2026, ODbL 1.0
- **Engine**: OSRM backend (Docker image `ghcr.io/project-osrm/osrm-backend:latest`, digest `sha256:e1929ae2…78278b`), car profile, MLD, bound to `127.0.0.1:5077` only. The container has been removed. Files are in `.scratch/roads/` (2.2 GB, git-ignored)
- **Script**: `scripts/build-road-table.mts`. Output: 27 points, 26 segments. Interchange and rest-area coordinates are OpenStreetMap nodes (Overpass, 24 November 2026); each pin is the engine's snap of that node onto the North-South Expressway carriageway heading north. Every segment takes the shorter of its two directions, because a pin sits on one carriageway and the other direction pays for an exit and a turn the road does not need
- **Checks the script makes**: connected; no stretch longer than 120 minutes between places to rest (towns and rest areas count; interchanges do not); every pin within 150 m of the given node and on the expressway. No warnings were raised

### The four legs of `research/12` section 6.1

"Table" is the sum of the segments along the quickest path between the two points. Ends are the table's points (for a town, its interchange), not the town centre. "Direct" is the engine run centre to centre on this machine, the same measurement as research/12.

| Leg | research/12 | Direct, this run | Table | Table plus off-road allowances of the two ends |
|---|---|---|---|---|
| Kuala Lumpur to Alor Setar | 315 min, 433.3 km | 315 min, 432.6 km | 311 min, 431.6 km | 324 min |
| Alor Setar to George Town | 91 min, 114.6 km | 91 min, 114.1 km | 95 min, 123.6 km | 108 min |
| George Town to Ipoh | 123 min, 156.9 km | 124 min, 157.6 km | 109 min, 145.4 km | 122 min |
| Ipoh to Kuala Lumpur | 148 min, 197.3 km | 152 min, 199.2 km | 151 min, 207.6 km | 164 min |

What the differences are:

- The local engine reproduces research/12 to within 1 to 4 minutes and 1.5 km on every leg (the demo server was likely on a slightly different extract). So the engine is the same one and the data is near the same.
- The table is within 4 minutes of the direct figure for Kuala Lumpur to Alor Setar (311 against 315) and for Alor Setar to George Town (95 against 91). It is 14 minutes short on George Town to Ipoh (109 against 123) and 3 over on Ipoh to Kuala Lumpur.
- Why the table differs from a centre-to-centre drive: a town point is an interchange, so the table leaves out the drive from the interchange to the town centre (`offRoadMinutes`: 13 for Ipoh and for Alor Setar; Kuala Lumpur and George Town are city-centre points, 0). Adding the allowances of the two ends gives the last column, which differs from the direct figure by +9, +17, -2 and +12 minutes. The allowance is measured from the interchange to the town centre, and the interchange is not always on the way (Alor Setar's point is its northern exit, so a drive south passes the town before it). A plan uses the allowance once, to reach a stop in town, not as part of the through-drive.
- Kilometres: 1 km low on Kuala Lumpur to Alor Setar, 9.5 high on Alor Setar to George Town, 12.2 low on George Town to Ipoh (the direct route enters Ipoh from the south; the table's Ipoh point is the northern interchange, exit 141) and 8.4 high on Ipoh to Kuala Lumpur.
- Free-flow only. No traffic, no tolls priced; the figures are best case (R6, "Known limit").

### Where the table leans on a choice

- **Kampar** has no named interchange in OpenStreetMap. Its point is the nearest place on the E1 carriageway to the town (4.337 N, 101.235 E), with 25 minutes of off-road allowance measured on the engine. The real Kampar interchange should be checked against PLUS before the table is called final.
- **Rest areas are directional** on the expressway. For Ulu Bernam (southbound; the northbound one is the Tanjung Malim lay-by 2 km on), Sungai Perak, Tapah, Gunung Semanggol, Sungai Bakap and Gurun the allowance is the shorter to either carriageway's rest area; Tikam Batu has one lay-by in OpenStreetMap, southbound according to research/12 (12 minutes to reach it going north).
- **Seberang Perai** is Seberang Jaya (exit 163) with 10 minutes to Butterworth centre. George Town is the city centre, reached from Juru by the Penang Bridge (22 minutes, 22.5 km).
- **Kuala Sepetang** hangs off Changkat Jering (exit 146) with 19 minutes, and **Taiping** off Taiping Utara (exit 148) with 15, so the two towns have separate points as the schema requires.

## Categories on real data (T035)

On 24 November 2026 the public Overpass endpoint returned 2,648 named nodes, ways and relations for the Ipoh box (7,500 m from centre to side) and 2,116 for Alor Setar (6,000 m). The importer query selected amenity, shop, craft, tourism and historic tags. The OSM snapshots were timestamped 08:49:02 and 08:51:03 UTC respectively. One Alor Setar POST returned HTTP 502. A subsequent GET of the same query succeeded. Both responses contained a complete elements array without a server remark. [Overpass API](https://overpass-api.de/api/interpreter)

| Check | Ipoh | Alor Setar | Result |
|---|---:|---:|---|
| Parsed candidates with a pin inside the box | 2,645 | 2,115 | Ways and relations use their centre |
| Kopitiam in a name or cuisine | 16 | 11 | Ipoh had 15 restaurants and one café. Alor Setar had four restaurants, four food courts and three fast-food places. The existing rules retain the mapped category |
| Hawker in a name or cuisine | 2 | 0 | Ipoh had one restaurant and one food court, both classified as restaurant |
| Mamak in a name or cuisine | 1 | 0 | Salaam Corner had restaurant and mamak cuisine, classified as restaurant |
| Named places of worship | 197 | 115 | 193 and 115 moved from other to worship. Existing attraction and other specific mappings take precedence |
| Named marketplaces | 33 | 7 | All moved from other to market. Three Ipoh names explicitly said “Wet Market” |
| Focus category and passing the visitor filter | 1,112 | 641 | Before duplicate checks, using each OSM object's own brand tags |

The mosque and temple check included Masjid Panglima Kinta and Loong Thow Ngam Temple. Both have the place-of-worship amenity. The map preserves a separately tagged attraction such as Ling Sen Tong Temple. A classification describes the mapped type and supplies no evidence about visitor access or provision for prayer.

The Perak Ku Kong Chow Association in Ipoh has only a name and a viewpoint tag. It already maps to attraction. The city heritage plan lists the association building on the trail. The query also returned a vape shop with “Kongsi” in its name. A name-based clan-house rule would misclassify it, so the visitor filter continues to exclude it. No Alor Setar clan house was identified by this check. [OSM association listing](https://www.openstreetmap.org/node/6755503490) · [Ipoh heritage plan, page 27](https://stag.planmalaysia.gov.my/planmalaysia/resources/epublisiti/turun/rt_ipoh2035/Laporan%20Eksekutif%20RTMBI%202035_3%20NOV%202021.pdf)

Market and place of worship are distinct visitor destinations in Malaysia's category list. The Overture taxonomy rules have fixture coverage for the corresponding terms. The measured counts above are OSM data only. © OpenStreetMap contributors, ODbL. [OSM attribution](https://www.openstreetmap.org/copyright)
