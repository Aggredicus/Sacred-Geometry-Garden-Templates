# Living Geometry

## Premium Features • review build

The site link below opens the public demo. The review edition includes **Garden → Library → Adaptive design**, an offline practice valley, USGS or CSV terrain, 25 analytical views, 16 guild presets, 24 site features, a paired Hex editor and printable reports. See [model notes and field checks](premium/MODEL-NOTES.md). This is a planning prototype with provisional assumptions.

To build, check out the premium-features branches of this repository and [the Hex editor](https://github.com/Aggredicus/permaculture-hex-map-editor/tree/premium-features) into sibling directories named garden and hex. From garden run the following commands with Python 3.

```sh
python ../hex/build.py premium
python build.py premium
python build.py demo
```

The separate ZIPs under dist are ready for review. Pages only stages dist/demo on main. Public branches contain the source. The build separates distribution contents without a license check or checkout integration. Keep the source and license with any distributed premium bundle.

For regression checks use Node and Python Playwright with Chromium. Optional CHROMIUM sets the browser executable.

```sh
node tests/physical.mjs
python tests/adaptive.py
python tests/groups.py
```

## Standard edition

**[Open the garden and map](https://aggredicus.github.io/Sacred-Geometry-Garden-Templates/#garden)** · **[Open Sacred Geometry Studio](https://aggredicus.github.io/Sacred-Geometry-Garden-Templates/#studio)** · **[Report an issue](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/issues/new)**

Explore the shape of a site, test a layout at real-world scale, and export designs to GIS, illustration, CAD or the Hex Map Editor. The terrain viewer works independently. You can study a slope without placing a single stencil.

## Explore a site in two minutes

1. Open **Garden → Map**. Start at Riverside Park in Grand Rapids or use **Find site** to search by address, city or ZIP. You can also paste latitude and longitude. Check the selected location against **Satellite**.
2. Choose **Terrain → Hillshade** to spot ridges and shallow hollows. Switch to **Slope** to compare possible paths or garden beds, then **Aspect** to compare which way those slopes face.
3. Choose **Contours** and try a 2 ft interval. Trace a brown line to follow equal elevation. Compare a 1 ft interval in gentle terrain with 5 or 10 ft for a broader view. If a close view falls between lines, reduce the interval or zoom out.
4. Switch back to **Satellite** to see how the terrain relates to paths, buildings and vegetation. The map stays centered when switching the built-in layers. Pinch or scroll for fractional zoom. Use **Fit** to bring the design back into view.

### Finding the right property

For a numbered address, choose a matching house number and street. If only a street is found, the map previews the area. Tap the correct point to confirm it, paste latitude and longitude, or choose **Try US Census address lookup** to request a US address-range estimate. Verify the pin against Satellite. A street match alone cannot locate a parcel.

### Save the map or all five terrain views

- Choose **Export all terrain ↓** above the map to save one ZIP with hillshade, elevation relief, slope, aspect and labeled contours. No placed stencil is required. The files cover the same area, even if you move the map during export. Each PNG includes a north arrow and ground scale. **Export layers** controls both Map PNG and the ZIP. **As shown** includes the current preview, **Placed designs** uses saved layers, and **Base map only** leaves out all designs and structure labels. **2×** increases output dimensions up to 3,072 pixels per side.
- Each PNG has a matching PGW world file for GIS. Assign EPSG:3857. The manifest records the extent, dimensions, contour spacing, local calculations and any missing views. **The ZIP includes location data.** Review it before sharing.
- If a rendered USGS image fails, the app can calculate that view from the elevation grid. Derived views can differ in color and detail from online tiles. If coverage fails, check the export message for partial results.
- **Map PNG** saves the current view without controls. For satellite downloads select **US aerial**. MiSAIL and optional Google backgrounds are view-only. Map and terrain exports use the built-in map.

## Building footprints and the satellite grid

1. Center the map on a US property and zoom in to a block or smaller. Choose **Structures** to query [USA Structures from FEMA and Oak Ridge National Laboratory](https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0). The lookup uses the map bounds. Tap a numbered roof or check its row to change the selection. Use **Zoom** for a closer look and **Fit area** to return. The review numbers match the list. **Add selected** assigns sequential structure IDs to your selection. The map extent is not a parcel boundary. Dates, offsets and coverage vary. Complex polygons with holes, multipart buildings and oversized features may be skipped.
2. For a missing building choose **Trace**, tap its corners in order and drag any corner to refine it. Fix crossing edges before adding. For a measured rectangle, select **Rectangle**, tap its center, enter width and depth in metres and adjust rotation. Both tools work if the footprint lookup fails. Edit individual layers or undo an import as a group. Compare with imagery and field measurements before relying on dimensions.
3. Return to **Design**. After viewing the map or confirming a site, the satellite backdrop follows the grid. Uncheck **Satellite** on the canvas for a plain grid. Imagery is view-only and stays outside project and Hex Editor files.
4. Buildings retain straight polygon edges and receive sequential IDs. **Layers → Show structure hex fills** controls the preview. Structure cells use center inclusion even with outline conversion selected. Decrease **Adjust → Hex radius** to capture small features. Hex Map Editor receives numeric structure IDs. GeoJSON preserves the vector outlines. A later overlapping layer can overwrite a cell.

### Correct a building outline

In **Structures → Find buildings**, choose **Edit boundary** beside a numbered footprint. For an existing building, use **Layers → Edit boundary**. Drag the center handle to move the entire footprint or drag individual corners to follow a roof. The dashed white line shows the starting outline. Tap **+** along an edge to insert a corner. Zoom in if the edge is short. Tap a corner and choose **Remove corner** to simplify the outline. Check the area and any parcel warning before saving.

**Undo**, **Redo** and **Reset outline** apply to the open edit. **Cancel** discards it. For a scan, **Apply boundary** preserves the checkboxes. Check the corrected building and use **Add selected** to place it. For a placed layer, **Save boundary** updates the same structure ID and can be undone in Layers. Corrections are local to the project. The GeoJSON and measurement CSV mark edited boundaries. Aerial roof edges can differ from walls on the ground.

### Measure footprints

The selection total includes each selected footprint, even if two overlap. **Files → Building measurements · CSV** lists all placed structures by ID, source, area and perimeter in metric and US customary units. The terrain ZIP includes a CSV for exported structures whose centers are in the frame. Base map only omits that CSV. Each row uses the full local outline, independent of hex radius or clipping at the map edge. Plan area does not account for roof pitch or multiple floors.

## Terrain analysis

All five views use the [USGS 3DEP bare-earth elevation model](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). Use them together to decide where to inspect the site in person.

| Terrain view | What to look for |
| --- | --- |
| Hillshade | Simulated illumination reveals breaks in slope, banks, ridges and depressions. Shadows do not represent sunlight at a particular time. |
| Elevation relief | Tinted relief helps distinguish broad high and low areas across a property. |
| Slope | Compare steepness across candidate routes, beds and access areas. |
| Aspect | Compare downhill compass directions. Aspect alone cannot predict shading from trees or structures. |
| Contours | Read elevation in feet and follow lines of equal height. Closely spaced lines indicate steeper ground at the same interval and zoom. |

### Reading the contour map

- **Interval** is the vertical change between lines in feet, independent of garden widths in metres. Enter 0.1 to 1,000 ft, including decimals. The default is 2 ft. Changes reuse the current elevation grid.
- **Bold lines** mark every fifth displayed contour. At a 2 ft interval, the four thin lines between 610 and 620 ft represent 612, 614, 616 and 618 ft. Labels follow the line where there is room. Tight bends, short segments and crowded areas may have fewer labels.
- **Wide views** show a multiple of the requested interval when the lines would be too dense. The readout gives the current spacing. Zoom in to return to finer detail.
- **Elevation reference** uses USGS ground heights converted to feet above sea level. The [source vertical datum](https://www.usgs.gov/faqs/what-projection-horizontal-datum-vertical-datum-and-resolution-a-usgs-digital-elevation-model) is typically NAVD 88 in the contiguous US and can vary by location. Check the local datum before comparing with a survey or GPS reading.
- **Field checks** matter. Grid resolution and coverage vary. Choosing a smaller interval or zooming in cannot improve source accuracy. Use the [3DEP availability index](https://index.nationalmap.gov/arcgis/rest/services/3DEPElevationIndex/MapServer) and verify grades and drainage on site before excavation.

### Street and aerial views

**Street** uses OpenStreetMap. **Satellite → Auto aerial** prioritizes Michigan MiSAIL within about 120 miles of Grand Rapids where available, then tries USGS sources. Choose Michigan aerial or US aerial manually to compare imagery. Michigan imagery is view-only. Image dates and coverage vary.

Satellite and rendered terrain layers reuse recent imagery and can show a lower-resolution overview while details load. Contours use a buffered elevation grid. If a request fails, tap the active layer to retry. A blank contour area may also mean no level crosses the view. Check the interval message above the map.

[MiSAIL](https://www.michigan.gov/dtmb/services/maps/misail) · [USGS 3DEP products](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) · [USGS NAIP imagery](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer)

## Plan and edit a garden

Choose **Design** for an offline drawing canvas or **Map** to work against a real site. The same layout appears in both. Pick from 12 sacred motifs, 20 crop-circle interpretations or a custom stencil from Scene Lab.

1. In **Adjust**, set width in metres, rotation, name and category. Preview the matching hex cells if useful.
2. Confirm a site for geographic work. Tap to position the preview, then choose **Place stencil**. Changing the project origin relocates the layout.
3. Select a placed design under **Layers** to edit it. **Eraser** removes the topmost matching stencil. **Clear all** keeps the site and grid settings. Use **Undo** and **Redo** during the session.
4. Use **Garden Files** (**Files** on phones) to save an editable project. Browser storage can be cleared. Keep a downloaded copy.

## Choose the right export

| Goal | Where to go | Output |
| --- | --- | --- |
| Download one map | Map → Map PNG | Current extent and selected overlay mode |
| Compare five terrain views | Map → Export all terrain | Aligned PNGs, PGW world files and manifest in a ZIP |
| Measure buildings | Garden Files → Building measurements | CSV by structure ID |
| Reopen a garden layout | Garden Files → Save garden project | Garden JSON, including site and placed designs |
| Take a design into Google Earth | Garden Files → Google Earth KML | Stencil polygons or hex cells at the confirmed site |
| Use a layout in GIS | Garden Files → GeoJSON | Geographic stencil polygons |
| Edit placed outlines in a vector app | Garden Files → Drawing | SVG |
| Export an isolated design or repeating tile | Studio → Export | PNG, SVG or DXF |
| Reopen artwork with its settings | Studio → Save | Studio project JSON |
| Edit cells on a hex grid | Studio → Export → Hex or Garden Files | Hex map JSON or clipboard cells |

GeoJSON and KML require placed designs and a confirmed site. The **Export** tab beside Map opens the current motif in Studio. Use **Garden Files** for the placed layout. Use the buttons above the map for imagery and terrain. Artwork exports keep these backgrounds separate.

## Scene Lab

Open **Scene Lab** from Garden to explore the sample or load a reference image. Add landmarks and compare candidate constructions in **Discover**. In **Construct**, fit a template, adjust its scale and orientation, and choose **Use as landscape stencil** to transfer the outlines into Garden. Points and infinite lines are omitted.

**Research** compares saved experiments, scores and fit complexity. It can export metrics and an HTML report. **Agents** provides a browser-based JSON interface. A geometric fit is a hypothesis about an image and cannot establish historical intent.

## Sacred Geometry Studio

Start with one of 20 editable examples, a sacred motif or a crop-circle pattern.

- Choose the **Export** tab beside Design and Map to isolate the active stencil, or open the studio directly using the link above. Choose an example, browse Sacred or Crops, or search by name, location or year. On phones switch between Library, Edit and Export below the preview.
- Expand the artwork to inspect details. Pinch or use the zoom buttons, then drag to pan. Tap the percentage to fit. Undo and redo work within the current session. Save an editable project to keep your work.
- **Single** isolates the current stencil with a small margin. **Grow** adds hexagonal rings of equal-sized motifs. For Flower and Seed, the individual circles form a single lattice with 1 + 3n(n + 1) circles after n rings.
- **Tile** produces one edge-matched rectangular repeat. Flower and Seed use the same infinite triangular lattice. With width W and N circles across, the radius is W/N, adjacent rows shift by half a radius and each row pair adds √3 radii of height. Other stencils repeat on straight or staggered centers. Motif size controls their overlap. Choose **3 × 3 proof** to inspect adjacent tiles. The proof has no effect on export dimensions.
- Set the artboard width in millimetres and adjust ink, paper, accents, line weight and available fills. Check **Transparent background** to omit paper from PNG and SVG. Preview checkerboards never export. The PNG long edge can be 1024, 2400 or 4096 pixels. SVG preserves physical dimensions with a trim clip. DXF is 2D polyline linework in millimetres with positive Y up. Cropped lines stay open. Inspect intersections, paths, scale and bridges before fabrication. No tool paths are included.
- **Use motif in garden** transfers the base stencil and angle for placement in metres. In Garden choose the **Export** tab to open the preview in Studio without the map, text or hex grid. The garden project remains separate. Save Studio JSON and Garden JSON with their respective controls. Keep the earlier standalone 0.9 editor to reopen its older files.

## Hex Map Editor

- In Studio, choose **Export → Hex**. Pick grid detail and a cell type, then inspect the editable-cell preview. **Download hex map · JSON** converts the current artboard, including a single repeat for Tile. The paper background is excluded. Finer grids retain more detail.
- In Garden, use **Adjust** to choose hex radius in metres and select outlines or filled interiors. Place the designs, then use **Garden Files → Download hex map · JSON**. The last placed design determines the label, type and color of a shared cell. The file omits the site origin and imagery. User-entered layer labels become notes.
- In [Permaculture Hex Grid Map Editor](https://github.com/Aggredicus/permaculture-hex-map-editor), save any existing work. Under **Import / Export Map**, select the downloaded file and press **Import JSON**. This replaces the open map. The pointy grid, cell coordinates, types, notes and colors are editable. Cell radius metadata is informational. The editor works in grid units and does not automatically georeference the layout.
- To add cells instead, use **Copy cells for an existing map**. In the editor set orientation to pointy, choose **Select**, tap your target center and choose **Paste**. Leave room for the reported radius on every side. Paste overwrites occupied cells and skips positions outside the grid. Clipboard access depends on the browser. A blocked copy downloads a complete JSON map.
- Keep the original Studio or Garden project to edit curves and layout settings. Hex conversion approximates curves and can merge fine detail. The map format is permahex-map-v2 and paste uses permahex-clipboard-v1.

## Wiltshire crop-circle stencils

20 independently generated garden-scale interpretations of documented formations, including Stonehenge Julia Set, Windmill Hill Triple Julia, Milk Hill Galaxy, Barbury Castle Tetrahedron and Pi, East Field DNA and Star of Wonder, Milk Hill and Silbury Hill fractals, Woodborough Sunflower, Burderop Tree of Life, Bishops Cannings Pentagram, West Kennet Celtic Sun Wheel, Cherhill Nine-Fold Spinner, Allington Cube, Alton Barnes Sixteen-Fold Wheel, Berwick Bassett Curves of Pursuit, Pewsey White Horse Chakra, and Hackpen Hill Temporal Cube.

Filter by name, location, or year in the crop-circle library; select a formation to see its archive link. The crop-circle component polygons are spaced apart and checked for interior overlap and proper edge crossings. Intentional intersections in the separate sacred-geometry library remain unchanged. These are simplified procedural interpretations, not precise aerial tracings, exact circle counts, or proof of any particular origin. Existing projects referencing the original six crop-circle IDs will render with their updated geometry. Keep prior exports if exact older shapes are needed.

References: [Temporary Temples photographic archives](https://temporarytemples.co.uk/crop-circles/1996-crop-circles), [Milk Hill Galaxy](https://temporarytemples.co.uk/product/milk-hill-2001-overhead), [Barbury Castle 1991](https://www.cropcirclearchives.co.uk/archives/1991/barbry91.html), [2008 formations](https://temporarytemples.co.uk/crop-circles/2008-crop-circles).

## Local use and privacy

Download `index.html` and open it directly in a current desktop Chrome or Edge browser. The workshop ZIP starts in Studio and includes a gallery, 20 editable projects with PNG and SVG artwork, and four exercises. Extract it before opening `WORKSHOP.html`.

Design, Studio and local image work run offline. Maps, search, archive links and GitHub require internet. Text searches use Photon/OpenStreetMap or the optional Google Maps connection. The optional Census lookup sends the typed query to the US Census Bureau. Structures sends map bounds to the building service. Map providers receive requests for the area being viewed. Check garden projects and geographic exports for location information before sharing. Hex map exports omit the origin but keep user-entered labels as notes.

## Report an issue

Choose **Report Issue** in Garden Files, Studio’s Export panel or the Scene Lab header. The link opens an editable GitHub draft with the release and workspace. Describe the steps, expected result and what happened. For terrain issues, include the layer, interval and approximate zoom. Use a public example where possible. Remove private details and crop screenshots before submitting. You can also [open a blank issue](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/issues/new).

## Workshop build and tests

Use Python with Playwright, Pillow and Chromium. Set `CHROMIUM` if using a local executable. Run from the repository root. Set `LEAFLET_DIR` to a directory containing the integrity-checked Leaflet 1.9.4 JS and CSS files for offline map tests.

```sh
python tests/workflows.py
python tests/maps.py
python tests/contours.py
python tests/site.py
HEX_EDITOR=/path/to/hex-editor/index.html python tests/hex_editor.py
ART_PACK="$PWD/art" python tests/studio.py
python package.py "$PWD/art"
```

The map tests simulate imagery, outages and elevation grids. The contour checks cover line counts, interpolation, labels, interval changes and recovery. The hex integration test imports and re-exports through the companion editor. The build adds gallery links and checksums. Keep generated archives and example artwork out of source control.

[Deployment status](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/actions) · [GNU GPL version 3](LICENSE) · Workshop by Permaculture Works

### Rainfall exports in the premium edition

Open **Garden → Map → Water flow**. Use **Site** to load USGS terrain at a confirmed origin or import a 64 × 64 elevation CSV. The initial valley is a synthetic example. Pick Existing or Proposed. **Arrow map** exports a north-up PNG with slope arrows before rain or simulated runoff after pressing Rain. **Rain video** replays the whole event on a separate simulation. See the [model notes](premium/MODEL-NOTES.md). These exports do not include basemap tiles. The Pages demo is built separately.

### Shared parcels

Choose **Garden → Map → Parcel** with a numbered Kent County street or parcel ID. Check the city and number, then pick a candidate. The gold tax map outline is saved with the project. Structures preselect fully contained outlines. Review crossings and neighboring buildings manually. Existing designs keep their coordinates. Parcel GeoJSON works in both directions with Property Finder. The premium Water flow view can fit a buffered study to this lot under Site. Load terrain to apply the width. Flow crosses property lines. [Source, coverage and validation](shared/README.md).
