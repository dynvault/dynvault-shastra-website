# Reference and source images

Not served by the website: moved out of `public/` on 2026-12-26 (they were never used at runtime). Used by `scripts/tree-images.py` and as the reference for `scripts/tree/build_tree.py`.

| File | Source | Licence |
|---|---|---|
| `example_image.png` | Supplied by the owner: the reference the Blender tree (`assets-src/tree/`, `scripts/tree/build_tree.py`) is modelled after. | Owner-supplied |
| `farm-tree.webp` | Still of the site's own installation scene (the Solution section's 3D tree, `src/components/three/tree/SandalwoodTree.tsx`, with the official `tracker.glb` seated in its trunk), mirrored so the cap faces right, the bare top of the trunk faded out. Bark textures: Poly Haven, see `../textures/SOURCES.md`. Rendered 2026-12-04. | Project's own render; textures CC0 1.0 |
| `new_tree.png` | Supplied by the owner (the reference tree). Kept unmodified; the two files below are made from it by `scripts/tree-images.py`. | Owner-supplied |
| `shastra-tree.png` | `new_tree.png` on a painted patch of soil (contact shadow, faint canopy shadow), its wood (not its foliage) toned to the site's 3D bark. Not shown on the page (the Solution section's tree is the 3D model); the source the diagram's crop below is cut from. | Derived from `new_tree.png` |
| `shastra-trunk.png` | Crop of `shastra-tree.png` (trunk, soil and lower crown), the tracker's cap from `farm-tree.webp` seated on the trunk at the installation height. Formerly the How it works diagram's tree; no longer shown (the diagram now shows the 3D tree). | Derived from `new_tree.png` and the project's own render |
