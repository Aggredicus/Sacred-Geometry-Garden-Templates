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

## Ars Geometrica — medieval sacred spaces

Nine source-labeled templates: Montsaunès 5 × 8 lattice (98 triangles), Fibonacci 5 × 8 square subdivision, ad quadratum, ad triangulum, Tomar octagonal sanctuary with 16 outer bays, Temple Church round nave, Ucero pentagonal rose, fourfold cloister and Latin cross. These are modern garden-scale schematics, not measured historic drawings.

- **Documented precedents:** [Montsaunès heritage record](https://pop.culture.gouv.fr/notice/merimee/PA00094401), [Tomar (UNESCO)](https://whc.unesco.org/en/list/265/), [Temple Church](https://www.templechurch.com/history), [Ucero (Spanish heritage declaration)](https://www.boe.es/buscar/doc.php?id=BOE-A-2015-5948&lang=es), [Villard de Honnecourt, folio 14v (BnF)](https://mandragore.bnf.fr/ark:/12148/cgfbt47944t), [Roriczer and Schmuttermayer (Smithsonian)](https://www.si.edu/object/siris_sil_91263), [Bourges geometry study](https://doi.org/10.5334/ah.bz), [Maulbronn water management (UNESCO)](https://whc.unesco.org/en/list/546/).
- **Reconstruction, not established fact:** the 5 × 8 design follows the grid presented in HISTORY's *The Curse of Oak Island*, S14E3, “The Golden Ratio”; a universal Templar golden-ratio church-building canon has not been established. The Fibonacci subdivision and Ucero star layout are modern interpretations. Roriczer's manual dates to 1486, after the Templars.
- Grid and Fibonacci square regions share boundaries without interior overlap. Their edges are construction guides, not walkable path widths. Other templates separate planting components. Reuse existing placement, sizing and export controls; verify actual bed reach, site constraints and hydrology before implementation.
- Generator acceptance checks: expected region counts, finite coordinates, nonzero area, pairwise interior separation and both grid partitions totaling 40 square modules. Browser, project round-trip, map and GIS export smoke tests remain necessary before release.

## Editing designs

- **Eraser:** enable the tool under the canvas or map, then click or tap a placed stencil to remove the entire stencil. When shapes overlap, the topmost matching stencil is removed first. Select a template or toggle Eraser off to leave erase mode.
- **Clear All:** remove all placed stencils after confirmation while keeping the property location and hex grid settings.
- **Undo:** restores the prior project state, including after an erasure or Clear All. Undo history is session-local; export a project for durable backups.

## Local use

Download `index.html` and open it in a browser. Local design and research functions do not require a server. Online address search and map imagery require an internet connection.

## Research notes

Geometric fits are hypotheses, not proof of historical intent. Scene Lab is an exploratory research tool; the browser-native JSON agent interface is not a standalone MCP server. Verify real-world scale, orientation, and site conditions before construction.

## Deployment

The GitHub Pages workflow deploys the main branch. See the [Actions tab](https://github.com/Aggredicus/Sacred-Geometry-Garden-Templates/actions) for deployment status.
