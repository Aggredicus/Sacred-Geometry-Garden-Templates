# Living Geometry — Sacred Geometry Studio & Garden Templates

**[Open the pattern studio](https://aggredicus.github.io/Sacred-Geometry-Garden-Templates/#studio)** · **[Open the garden](https://aggredicus.github.io/Sacred-Geometry-Garden-Templates/)**

Two workspaces share 12 sacred motifs and 20 crop-circle interpretations. Download index.html for local use. The packaged workshop opens in Studio and includes a gallery of prepared artwork with four exercises. The public editor remains available with its GPL source.

## Export tab · pattern studio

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
- Keep the original Studio or Garden project to edit curves and layout settings. Hex conversion approximates curves and can merge fine detail. The map format is permahex-map-v2 and paste uses permahex-clipboard-v1. To run tests/hex_editor.py, set HEX_EDITOR to the editor's local index.html. The integration check uses the editor's Import JSON, Paste and Export JSON controls.

## Workshop build and tests

Use Python with Playwright, Pillow and Chromium. Set CHROMIUM to a local executable if needed. In an empty working directory, run the following with paths adjusted to your checkout.

```sh
ART_PACK="$PWD/art" python /path/to/repo/tests/studio.py
python /path/to/repo/package.py "$PWD/art"
```

For the responsive workflow checks, also run tests/workflows.py with the same Chromium setting. The Studio test exercises offline exports and generates 20 matching projects, PNGs and SVGs. The package script adds the rendered workshop gallery and checksums. The HTML workshop template needs the generated art folder. Do not commit generated archives or artwork. Studio integration and workshop material added by Permaculture Works, December 2026. GNU GPL version 3, see LICENSE.


## Garden quick start

The demonstration origin is Riverside Park, Grand Rapids. Confirm your own site before producing geographic files. The **Garden Files** menu (**Files** on phones) saves layouts and editable projects. Choose **Studio** to return to your artwork or **Export** to isolate a garden stencil.

1. Open the live demo in your browser.
2. Choose **Map** to search for a property and select Street, Satellite or Terrain. The **Site** panel also accepts coordinates.
3. Pick a stencil in **Library**, set width and rotation in **Adjust**, then tap its center and choose **Place stencil**. To edit it later, choose it in **Layers**. Pinch to zoom on the canvas. The matching hex cells overlay is optional under **Adjust**.
4. Open Scene Lab to analyze an image, explore fitted geometric constructions, and transfer a custom pattern into the landscape editor.
5. Export your design as KML, GeoJSON, SVG, or hex-editor JSON.

## Wiltshire crop-circle stencils

20 independently generated garden-scale interpretations of documented formations, including Stonehenge Julia Set, Windmill Hill Triple Julia, Milk Hill Galaxy, Barbury Castle Tetrahedron and Pi, East Field DNA and Star of Wonder, Milk Hill and Silbury Hill fractals, Woodborough Sunflower, Burderop Tree of Life, Bishops Cannings Pentagram, West Kennet Celtic Sun Wheel, Cherhill Nine-Fold Spinner, Allington Cube, Alton Barnes Sixteen-Fold Wheel, Berwick Bassett Curves of Pursuit, Pewsey White Horse Chakra, and Hackpen Hill Temporal Cube.

Filter by name, location, or year in the crop-circle library; select a formation to see its archive link. The crop-circle component polygons are spaced apart and checked for interior overlap and proper edge crossings. Intentional intersections in the separate sacred-geometry library remain unchanged. These are simplified procedural interpretations, not precise aerial tracings, exact circle counts, or proof of any particular origin. Existing projects referencing the original six crop-circle IDs will render with their updated geometry. Keep prior exports if exact older shapes are needed.

References: [Temporary Temples photographic archives](https://temporarytemples.co.uk/crop-circles/1996-crop-circles), [Milk Hill Galaxy](https://temporarytemples.co.uk/product/milk-hill-2001-overhead), [Barbury Castle 1991](https://www.cropcirclearchives.co.uk/archives/1991/barbry91.html), [2008 formations](https://temporarytemples.co.uk/crop-circles/2008-crop-circles).

## Editing designs

- **Eraser:** enable the tool under the canvas or map, then click or tap a placed stencil to remove the entire stencil. When shapes overlap, the topmost matching stencil is removed first. Select a template or toggle Eraser off to leave erase mode.
- **Clear All:** remove all placed stencils after confirmation while keeping the property location and hex grid settings.
- **Undo:** restores the prior project state, including after an erasure or Clear All. Undo history is session-local; export a project for durable backups.

## Regional aerial imagery and terrain

Pinch or scroll for fractional zoom. The map adjusts to screen rotation and changes in the controls. Satellite and Terrain fill the viewport with available imagery, reuse loaded images as you zoom and replace temporary overviews when sharper imagery arrives. Zooming past the source resolution enlarges existing pixels. A missing detailed tile can fall back to a correctly aligned lower-resolution image. If the service is unavailable at every level, tap the selected layer again to retry.

The active layer shares requests and keeps a bounded set of decoded images in memory. Map pixels stay separate from the design and its exports. Run tests/maps.py with Chromium and Playwright to check layout, unavailable images, zoom, and recovery. It uses simulated map images and the app's integrity-checked Leaflet assets. Set LEAFLET_DIR to a directory containing leaflet.js and leaflet.css for an offline run.

In Map mode choose **Satellite → Auto aerial** to prioritize Michigan's publicly viewable MiSAIL 12-inch imagery near Grand Rapids (approximately 120 miles), with USGS NAIP and National Map imagery as fallbacks. Choose Michigan aerial or US aerial manually if a source is blank. Michigan imagery is view-only; it is not downloaded into the project or redistributed. Coverage and image dates vary, and zooming past a source's native resolution adds no detail.

In **Map → Terrain → Contours**, enter the vertical interval in feet (0.1 to 1,000, initially 2). A darker line marks every fifth displayed contour. Small intervals can reveal more lines on gentle slopes but do not improve the accuracy of the elevation data. If lines crowd together, the interval readout shows the wider spacing in use. Zoom in to restore the requested spacing. If no level crosses your view, decrease the interval or zoom out.

The browser derives linework from an online USGS 3DEP elevation grid. Changing the interval reuses the current grid. The contour background is view-only and stays out of exports. Run tests/contours.py with the same setup as tests/maps.py for the synthetic terrain checks.

Choose **Terrain** to explore the [USGS 3DEP bare-earth DEM](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) using hillshade, elevation relief, slope, aspect, or adjustable contours. Existing stencil positions remain in geographic coordinates. Michigan's QL2 LiDAR collected in 2015–2020 is available via the National Map; the online DEM is a multi-resolution mosaic, not a guarantee of one-meter coverage everywhere. These views are not raw point clouds or survey-grade measurements. Use the [3DEP index](https://index.nationalmap.gov/arcgis/rest/services/3DEPElevationIndex/MapServer) and field measurements to verify local resolution and terrain before installation.

Sources: [Michigan MiSAIL](https://www.michigan.gov/dtmb/services/maps/misail), [USGS 3DEP products](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services), [USGS NAIP imagery](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer).

## Local use

Download `index.html` and open it in a browser. Local design and research functions do not require a server. Online address search and map imagery require an internet connection.

## Research notes

Geometric fits are hypotheses, not proof of historical intent. Scene Lab is an exploratory research tool; the browser-native JSON agent interface is not a standalone MCP server. Verify real-world scale, orientation, and site conditions before construction.

## Deployment

The GitHub Pages workflow deploys the main branch. See the [Actions tab](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/actions) for deployment status.
