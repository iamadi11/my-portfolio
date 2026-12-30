# Asset inventory

Everything the world draws. Files are in `game/assets/` and are served from this site; nothing is hot-linked.

## Licences

- **NASA models:** generally not subject to copyright in the United States. Courtesy of NASA. Insignia, flags and agency
  lettering are painted out, and NASA does not endorse this site.
  ([guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media))
- **Poly Haven** and **ambientCG:** CC0.
- **Solar System Scope:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited in the page footer. Changed:
  resized, recoloured.
- **USGS Astrogeology:** public domain. Credit NASA / JPL / USGS.

## Files

Priority: 1 before the world opens, 2 after it has opened, P with the page.

| File | Content | Format | Pixels | Triangles | Size | Optimised | Where | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| parts_far.glb | 53 parts, light set | GLB, meshopt | | 52,362 | 0.66 MB | decimated, quantised | every site | 1 |
| parts.glb | 53 parts, full set | GLB, meshopt | | 214,738 | 4.0 MB | decimated, quantised | every site, close up; not on low | 2 |
| parts_{color,normal,arm}_2k.webp | Shared atlas | WebP | 2048² | | 0.93 MB | one atlas for all parts | every site | 1 |
| parts_{color,normal,arm}.webp | Shared atlas | WebP | 4096² | | 3.0 MB | as above | every site, high tier only | 2 |
| hub.glb | Observation deck | GLB, meshopt | | 106,944 | 2.3 MB | quantised | hub | 1 |
| hub_light.webp, hub_sky.webp | Baked lamp light and sky visibility | WebP | 2048² | | 0.42, 0.86 MB | baked in Blender; `_small` 1024² (0.16, 0.32 MB) below high tier | hub | 1 |
| heavens.webp, heavens_2k.webp | Galaxy, nebulae, dust | WebP | 4096×2048, 2048×1024 | | 129 kB, 39 kB | half size below high tier | sky | 1 |
| giant.webp | Gas giant | WebP | 4096×2048 | | 0.39 MB | recompressed; `_small` 0.10 MB below high tier | career zone | 1 |
| desert.webp | Rust planet | WebP | 4096×2048 | | 0.54 MB | greyscale, tinted in shader; `_small` 0.15 MB | career zone | 1 |
| ice.webp | Ice planet | WebP | 4096×2048 | | 1.25 MB | poles filled; `_small` 0.46 MB | career zone | 1 |
| regolith_*, stone_* | Moon and asteroid surfaces | WebP | 1024² | | 0.84 MB | resized | moons, rocks | 1 |
| deckplate_*, tread_*, paint_*, brushed_* | Tiling metals | WebP | 1024² | | 0.69 MB | resized | hub, machines | 1 |
| poster_wide.webp, poster_tall.webp | Opening picture, rendered by this project | WebP | 1920×1080, 900×1800 | | 105 kB, 80 kB | | opening screen | P |

## Sources of the parts

| Source | Licence | Source triangles | Parts | Where |
| --- | --- | --- | --- | --- |
| [International Space Station (D, IGOAL)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/International%20Space%20Station%20%28ISS%29%20%28D%29%20%28IGOAL%29) | NASA media guidelines | 2,707,128 | 25 parts: modules, trusses, arrays, racks | all sites |
| [Gateway Core](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Gateway) | NASA media guidelines | 97,795 | 9 parts: modules, wing, engine, arm | hub, career, projects |
| [Deep Space Network 34-meter](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Deep%20Space%20Network%2034-meter) | NASA media guidelines | 31,842 | dish | IIIT Lucknow, o9 Solutions, hub, contact, others |
| [70 meter dish](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/70-meter%20Dish) | NASA media guidelines | 14,852 | bigdish | contact |
| [Space Exploration Vehicle](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Space%20Exploration%20Vehicle) | NASA media guidelines | 413,198 | rover | IIIT Lucknow |
| [Habitat Demonstration Unit](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Habitat%20Demonstration%20Unit) | NASA media guidelines | 2,264 | habitat | IIIT Lucknow, o9 Solutions, Tata 1mg, Amby Tech |
| [Voyager Probe (B)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Voyager%20Probe%20%28B%29) | NASA media guidelines | 20,390 | probe | hub, o9 Solutions |
| [Nancy Grace Roman Space Telescope (A)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Nancy%20Grace%20Roman%20Space%20Telescope%20%28A%29) | NASA media guidelines | 301,586 | telescope | Sidecar |
| [Tracking and Data Relay Satellite (C)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Tracking%20and%20Data%20Relay%20Satellites%20%28TDRS%29%20%28C%29) | NASA media guidelines | 51,218 | relay | Cashfree |
| [power_box_01](https://polyhaven.com/a/power_box_01) | CC0 | 21,272 | fusebox | observation deck and sites |
| [utility_box_02](https://polyhaven.com/a/utility_box_02) | CC0 | 6,268 | cabinet | observation deck and sites |
| [vintage_spacecraft_instrument](https://polyhaven.com/a/vintage_spacecraft_instrument) | CC0 | 13,279 | instrument | observation deck and sites |
| [security_camera_01](https://polyhaven.com/a/security_camera_01) | CC0 | 13,571 | camera | observation deck and sites |
| [industrial_storage_cart](https://polyhaven.com/a/industrial_storage_cart) | CC0 | 18,902 | cart | observation deck and sites |
| [portable_generator](https://polyhaven.com/a/portable_generator) | CC0 | 26,419 | generator | observation deck and sites |
| [old_military_compressor](https://polyhaven.com/a/old_military_compressor) | CC0 | 79,042 | compressor | observation deck and sites |
| [modular_industrial_pipes_01](https://polyhaven.com/a/modular_industrial_pipes_01) | CC0 | 12,340 | pipe, pipebend, valve | observation deck and sites |
| [modular_airduct_circular_01](https://polyhaven.com/a/modular_airduct_circular_01) | CC0 | 14,280 | duct, ductbend, vent | observation deck and sites |

## Sources of the pictures

| File | Source | Licence |
| --- | --- | --- |
| giant.webp | [Jupiter, Solar System Scope](https://www.solarsystemscope.com/textures/) | CC BY 4.0 |
| desert.webp | [Mars, Solar System Scope](https://www.solarsystemscope.com/textures/) | CC BY 4.0 |
| ice.webp | [Europa global mosaic, USGS](https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m) | Public domain |
| regolith_* | [rock_boulder_dry, Poly Haven](https://polyhaven.com/a/rock_boulder_dry) | CC0 |
| stone_* | [dark_rock, Poly Haven](https://polyhaven.com/a/dark_rock) | CC0 |
| deckplate_* | [MetalPlates006, ambientCG](https://ambientcg.com/view?id=MetalPlates006) | CC0 |
| tread_* | [DiamondPlate008C, ambientCG](https://ambientcg.com/view?id=DiamondPlate008C) | CC0 |
| paint_* | [Metal049A, ambientCG](https://ambientcg.com/view?id=Metal049A) | CC0 |
| brushed_* | [Metal009, ambientCG](https://ambientcg.com/view?id=Metal009) | CC0 |

## Made here

The black hole, disc, galaxy, nebulae, stars, asteroid shapes, observation deck, machines, screens and all sound.
