# Street walk virtual tour

Static, dependency-free site (Pannellum 2.5.6 bundled in `lib/`). Open `index.html` through any static host.

- `tour.js`: viewpoint graph (capture order uphill, forward/back yaw per node, captured field of view).
- `img/p66xx.webp`: the 10 original 0.5x photos, reprojected from rectilinear to partial equirectangular (85.7° × 102°). No fill.
- `img/panoA.webp`: frames 1–8 of IMG_6674.MOV (3 fps extraction), stitched with OpenCV (spherical), about 268°.
- `img/panoB.webp`: frames 1,3,5,7,9 of IMG_6673.MOV, stitched, about 300°.
- The photos were taken while walking forward (translation, not rotation), so they cannot be stitched into a panorama; each one is its own viewpoint.
- Parts of the videos with strong parallax (close wall, cars) did not stitch cleanly and were left out rather than faked.

Controls: drag, pinch/scroll zoom, tap the road or the ground arrows to walk, ↑/↓ walk, ←/→ turn, F fullscreen. `#p6668`-style hashes open a given viewpoint.
