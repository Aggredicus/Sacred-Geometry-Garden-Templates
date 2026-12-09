# Living Geometry — Sacred Geometry Garden Templates

**[Launch the live demo](https://aggredicus.github.io/Sacred-Geometry-Garden-Templates/)**

A mobile-friendly, single-file sacred geometry landscape design tool with an integrated Scene Lab for geometric research and symbolic construction.

Mobile-friendly and offline-capable for local design and research.

## Quick start

1. Open the live demo in your browser.
2. Search for a property and choose Street or Satellite map view.
3. Select a sacred geometry stencil, adjust its size and orientation, and place it on the landscape.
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

In Map mode choose **Satellite → Auto aerial** to prioritize Michigan's publicly viewable MiSAIL 12-inch imagery near Grand Rapids (approximately 120 miles), with USGS NAIP and National Map imagery as fallbacks. Choose Michigan aerial or US aerial manually if a source is blank. Michigan imagery is view-only; it is not downloaded into the project or redistributed. Coverage and image dates vary, and zooming past a source's native resolution adds no detail.

Choose **Terrain** to explore the [USGS 3DEP bare-earth DEM](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) using hillshade, elevation relief, slope, aspect, or two-foot contours. Existing stencil positions remain in geographic coordinates. Michigan's QL2 LiDAR collected in 2015–2020 is available via the National Map; the online DEM is a multi-resolution mosaic, not a guarantee of one-meter coverage everywhere. These views are not raw point clouds or survey-grade measurements. Use the [3DEP index](https://index.nationalmap.gov/arcgis/rest/services/3DEPElevationIndex/MapServer) and field measurements to verify local resolution and terrain before installation.

Sources: [Michigan MiSAIL](https://www.michigan.gov/dtmb/services/maps/misail), [USGS 3DEP products](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services), [USGS NAIP imagery](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer).

## Local use

Download `index.html` and open it in a browser. Local design and research functions do not require a server. Online address search and map imagery require an internet connection.

## Research notes

Geometric fits are hypotheses, not proof of historical intent. Scene Lab is an exploratory research tool; the browser-native JSON agent interface is not a standalone MCP server. Verify real-world scale, orientation, and site conditions before construction.

## Deployment

The GitHub Pages workflow deploys the main branch. See the [Actions tab](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/actions) for deployment status.
