# Changelog

Per-package notes for `@nexgraph/core` and `@nexgraph/react`.
Regenerate with `npm run changelog`.
## v0.1.4

_Dec 3, 2026_

Published `@nexgraph/core@0.1.4` and `@nexgraph/react@0.1.4`.

### `@nexgraph/core`

- Add npm release workflow with provenance ([29d703b](https://github.com/nexgraph/nexgraph/commit/29d703b1902c7b0f58bc61873af3096ac7134a25))
- Align README headers with SAM-HC layout ([655aa0d](https://github.com/nexgraph/nexgraph/commit/655aa0de8cc136a8a959fd322dffff7b209e3e0f))
- Drop integration guide and consolidate into READMEs ([2be63ad](https://github.com/nexgraph/nexgraph/commit/2be63ad44403b0f7dfff8fc30c94cfc8bf0f9480))
- Improve badge contrast and drop playground links ([36ac6fa](https://github.com/nexgraph/nexgraph/commit/36ac6fabce457ee3c760662eafdd6a799d7f46d1))
- Refresh READMEs with a shared badge palette and less duplication ([f748027](https://github.com/nexgraph/nexgraph/commit/f748027b89abc0abfa3e59d8032a479863dcccf4))
- Document every RendererOptions field, setter and the label font ([4f68b36](https://github.com/nexgraph/nexgraph/commit/4f68b365c4cd78469af6d88e22c93ae568e16a15))
- Correct option defaults and semantics in JSDoc ([d2a5bba](https://github.com/nexgraph/nexgraph/commit/d2a5bbafac80ab1604052e71b5d475f56e4e982d))
- Note the Ubuntu Font Licence next to the MIT text ([7c8be47](https://github.com/nexgraph/nexgraph/commit/7c8be47036b286ceeb2f1036102fa06c8a1dca7a))
- Name the GL state the label pass starts from and restores ([41a0ddc](https://github.com/nexgraph/nexgraph/commit/41a0ddcbed2839545ed40010b1bdf26c5209e7fb))
- Size atlas cells from glyph ink and share the default weight ([cbd50e1](https://github.com/nexgraph/nexgraph/commit/cbd50e1e75d3620c0c484476f5786b6e67e86ac4))
- Extract LabelFontSwitcher so font load ordering is testable ([2856824](https://github.com/nexgraph/nexgraph/commit/28568249d15481c9899a6e683566f2a9abb943bb))
- Keep one FontFace per family and weight when loading font URLs ([4296e4d](https://github.com/nexgraph/nexgraph/commit/4296e4db41ea35c7c1b1bad4c1f9aa02f039329b))
- Soften edges on spiral galaxy and Sierpinski figures ([6b38410](https://github.com/nexgraph/nexgraph/commit/6b3841024356e4d3878c0e15e48c42889c9ec958))
- Dark outline from a second SDF threshold and sharper edges ([463c726](https://github.com/nexgraph/nexgraph/commit/463c72642669e93e26fe0ea8521daa4760d811e7))
- Bundled Ubuntu Medium as the default label font, configurable via labelFont ([64a0728](https://github.com/nexgraph/nexgraph/commit/64a0728493a9077562339040b226b53a6c333bac))
- Draw glyphs at their real proportions ([d5e4652](https://github.com/nexgraph/nexgraph/commit/d5e4652e10e7cbdd6f6f36a0ed0f4970a3ffd270))
- Use 1px screen-space AA on node discs ([24e5d54](https://github.com/nexgraph/nexgraph/commit/24e5d54acad73c60b0910b4a0b37058df985ef6b))
- Recenter the camera instead of nodes when recenterOnFinish meets pins ([3886ba3](https://github.com/nexgraph/nexgraph/commit/3886ba35123a7fe4c48aa5ef8ddd81ca79a62388))
- Stop in-flight worker ticks from snapping dragged nodes back ([43d31e1](https://github.com/nexgraph/nexgraph/commit/43d31e1de303365c5509e7b1dc5807a5f86a2b92))
- Drop references to removed internal docs in code comments ([dc29502](https://github.com/nexgraph/nexgraph/commit/dc2950270cfcc713df50f90ddaf7491af13033d5))
- Apply nodeDragMode prop changes after mount ([c8b9045](https://github.com/nexgraph/nexgraph/commit/c8b90452edef0c25cf483cbebbe163e3be848076))
- Propagate dragged node coordinates to the layout worker ([5edaec9](https://github.com/nexgraph/nexgraph/commit/5edaec90ddd3e7ec90ee0f923b9fd2dffd75a113))
- Guard worker tick loop against duplicate timers ([b896df8](https://github.com/nexgraph/nexgraph/commit/b896df8398c9f2467a3977c37597a97aa409b699))
- Keep pinned nodes in place when recenterOnFinish runs ([5a43886](https://github.com/nexgraph/nexgraph/commit/5a438861bb6f9d8b2fd9bede6c5ca293598c0083))
- Replace GPU load graph with FPS badge ([db96902](https://github.com/nexgraph/nexgraph/commit/db96902e093db00764ffe9a02ce0572ed201fd8b))
- Show GPU 3D busy time when available ([118f976](https://github.com/nexgraph/nexgraph/commit/118f9761ab712e904a4003bedf8472376a62297d))
- Correct picking depth, edge depth writes and layout reset policy ([11d3865](https://github.com/nexgraph/nexgraph/commit/11d3865970531c6f50c3028dcbdfeaf1eea6b5be))
- Finish actionable backlog ([463a0ce](https://github.com/nexgraph/nexgraph/commit/463a0ce0b6d48392b4c17ea128ab6aec9be309c3))
- Make force simulation deterministic and testable ([5015288](https://github.com/nexgraph/nexgraph/commit/501528861c96e2cc6a3473692a9c8a3723517110))
- Cover label instance packing ([6729796](https://github.com/nexgraph/nexgraph/commit/67297960eec3c555c9dccc039455414c680135dc))
- Rank labels by node size ([43ea63b](https://github.com/nexgraph/nexgraph/commit/43ea63bd9bffc66349720a02118efec359a93ad2))
- Shared demo kit and mirrored Vercel showcase ([9730967](https://github.com/nexgraph/nexgraph/commit/97309673bd77d6817832ac999c306945ba897cc2))

### `@nexgraph/react`

- Add npm release workflow with provenance ([29d703b](https://github.com/nexgraph/nexgraph/commit/29d703b1902c7b0f58bc61873af3096ac7134a25))
- Put WebGL2 badge first ([d8702f6](https://github.com/nexgraph/nexgraph/commit/d8702f630c624eec7de49e96fb5d7905fdc56c2b))
- Align README headers with SAM-HC layout ([655aa0d](https://github.com/nexgraph/nexgraph/commit/655aa0de8cc136a8a959fd322dffff7b209e3e0f))
- Drop integration guide and consolidate into READMEs ([2be63ad](https://github.com/nexgraph/nexgraph/commit/2be63ad44403b0f7dfff8fc30c94cfc8bf0f9480))
- Improve badge contrast and drop playground links ([36ac6fa](https://github.com/nexgraph/nexgraph/commit/36ac6fabce457ee3c760662eafdd6a799d7f46d1))
- Refresh READMEs with a shared badge palette and less duplication ([f748027](https://github.com/nexgraph/nexgraph/commit/f748027b89abc0abfa3e59d8032a479863dcccf4))
- Take renderer option defaults from core ([f212830](https://github.com/nexgraph/nexgraph/commit/f212830b52299c635d9d8ab64e7846fec54b3ac3))
- Document all NexgraphCanvas props, defaults and exports ([ce2931b](https://github.com/nexgraph/nexgraph/commit/ce2931b10ba1e7dbf1377d55ef0c926e7ea32a36))
- Correct option defaults and semantics in JSDoc ([d2a5bba](https://github.com/nexgraph/nexgraph/commit/d2a5bbafac80ab1604052e71b5d475f56e4e982d))
- Cover nodeDragMode, labelFont and option sync after mount ([405a762](https://github.com/nexgraph/nexgraph/commit/405a762c3c63cf2054f46d6d39aa4e5970c61183))
- Re-export label font and edge width types and defaults ([547a510](https://github.com/nexgraph/nexgraph/commit/547a5102947d45b212fb4c1dbf5f5cd069248e65))
- Give a remounted renderer the current labelFont ([13fb979](https://github.com/nexgraph/nexgraph/commit/13fb9796f457451d3859d3d9aa7c27c170bfb6bc))
- Soften edges on spiral galaxy and Sierpinski figures ([6b38410](https://github.com/nexgraph/nexgraph/commit/6b3841024356e4d3878c0e15e48c42889c9ec958))
- Label font presets (Ubuntu first) and custom font input ([2bc3ad0](https://github.com/nexgraph/nexgraph/commit/2bc3ad0be0b5be8e0e7dad3245a0c52ec904ae7f))
- Recenter the camera instead of nodes when recenterOnFinish meets pins ([3886ba3](https://github.com/nexgraph/nexgraph/commit/3886ba35123a7fe4c48aa5ef8ddd81ca79a62388))
- Apply nodeDragMode prop changes after mount ([c8b9045](https://github.com/nexgraph/nexgraph/commit/c8b90452edef0c25cf483cbebbe163e3be848076))
- Propagate dragged node coordinates to the layout worker ([5edaec9](https://github.com/nexgraph/nexgraph/commit/5edaec90ddd3e7ec90ee0f923b9fd2dffd75a113))
- Correct picking depth, edge depth writes and layout reset policy ([11d3865](https://github.com/nexgraph/nexgraph/commit/11d3865970531c6f50c3028dcbdfeaf1eea6b5be))
- Finish actionable backlog ([463a0ce](https://github.com/nexgraph/nexgraph/commit/463a0ce0b6d48392b4c17ea128ab6aec9be309c3))
- Shared demo kit and mirrored Vercel showcase ([9730967](https://github.com/nexgraph/nexgraph/commit/97309673bd77d6817832ac999c306945ba897cc2))

### Docs

- Align README headers with SAM-HC layout ([655aa0d](https://github.com/nexgraph/nexgraph/commit/655aa0de8cc136a8a959fd322dffff7b209e3e0f))
- Drop integration guide and consolidate into READMEs ([2be63ad](https://github.com/nexgraph/nexgraph/commit/2be63ad44403b0f7dfff8fc30c94cfc8bf0f9480))
- Improve badge contrast and drop playground links ([36ac6fa](https://github.com/nexgraph/nexgraph/commit/36ac6fabce457ee3c760662eafdd6a799d7f46d1))
- Refresh READMEs with a shared badge palette and less duplication ([f748027](https://github.com/nexgraph/nexgraph/commit/f748027b89abc0abfa3e59d8032a479863dcccf4))
- Take renderer option defaults from core ([f212830](https://github.com/nexgraph/nexgraph/commit/f212830b52299c635d9d8ab64e7846fec54b3ac3))
- Bring USAGE and root README in line with the code ([67c6eff](https://github.com/nexgraph/nexgraph/commit/67c6eff2264061ebda4ba94e00a159c80cdc3b11))
- Note the Ubuntu Font Licence next to the MIT text ([7c8be47](https://github.com/nexgraph/nexgraph/commit/7c8be47036b286ceeb2f1036102fa06c8a1dca7a))
- Bundled Ubuntu Medium as the default label font, configurable via labelFont ([64a0728](https://github.com/nexgraph/nexgraph/commit/64a0728493a9077562339040b226b53a6c333bac))
- Recenter the camera instead of nodes when recenterOnFinish meets pins ([3886ba3](https://github.com/nexgraph/nexgraph/commit/3886ba35123a7fe4c48aa5ef8ddd81ca79a62388))
- Replace GPU load graph with FPS badge ([db96902](https://github.com/nexgraph/nexgraph/commit/db96902e093db00764ffe9a02ce0572ed201fd8b))
- Show GPU 3D busy time when available ([118f976](https://github.com/nexgraph/nexgraph/commit/118f9761ab712e904a4003bedf8472376a62297d))
- Finish actionable backlog ([463a0ce](https://github.com/nexgraph/nexgraph/commit/463a0ce0b6d48392b4c17ea128ab6aec9be309c3))
- Keep only public docs in repo ([5406ee5](https://github.com/nexgraph/nexgraph/commit/5406ee531bca7ab5f6924230e31395b583593f08))
- Shared demo kit and mirrored Vercel showcase ([9730967](https://github.com/nexgraph/nexgraph/commit/97309673bd77d6817832ac999c306945ba897cc2))
- Demo on 5140, react-demo on 5141 (strictPort) so they do not clash with other local apps ([42e786d](https://github.com/nexgraph/nexgraph/commit/42e786dcb5bbbf74c09e88022b82224ed02663a1))
- Enhance README.md with improved structure and clarity, adding badges for repository and npm packages, and updating project description ([5b57ae0](https://github.com/nexgraph/nexgraph/commit/5b57ae0409c96dcbdbfb23df14f5791f5038a638))

### Demo

- Vertically center example name in the top pill ([12f93aa](https://github.com/nexgraph/nexgraph/commit/12f93aad5c0cfe04feb74710df06da21a2b466f2))
- Show landing gradient and use solid demo background on navigation ([88d24e8](https://github.com/nexgraph/nexgraph/commit/88d24e88a458dec0b2f6f592d5d2d0b508ff1b7c))
- Restore bottom border on GitHub and npm icon buttons ([6ec2e2d](https://github.com/nexgraph/nexgraph/commit/6ec2e2d953697a2bf3f316cbd16f27f5bad37d5a))
- Add GitHub and npm links ([bb29bf7](https://github.com/nexgraph/nexgraph/commit/bb29bf78188a9a5efc6b3ee6b5a003433dbc4c49))
- Apply subtle galaxy edges in the playground shape ([fd70de0](https://github.com/nexgraph/nexgraph/commit/fd70de0c8f54cdb4b796c1c7f1513c5afa9d3dea))
- Soften edges on spiral galaxy and Sierpinski figures ([6b38410](https://github.com/nexgraph/nexgraph/commit/6b3841024356e4d3878c0e15e48c42889c9ec958))
- Label font presets (Ubuntu first) and custom font input ([2bc3ad0](https://github.com/nexgraph/nexgraph/commit/2bc3ad0be0b5be8e0e7dad3245a0c52ec904ae7f))
- Recenter the camera instead of nodes when recenterOnFinish meets pins ([3886ba3](https://github.com/nexgraph/nexgraph/commit/3886ba35123a7fe4c48aa5ef8ddd81ca79a62388))
- Drop references to removed internal docs in code comments ([dc29502](https://github.com/nexgraph/nexgraph/commit/dc2950270cfcc713df50f90ddaf7491af13033d5))
- Declare vitest as a devDependency ([41d33e6](https://github.com/nexgraph/nexgraph/commit/41d33e6acae9efb94c3e5b055660bdbaa0b180bb))
- Propagate dragged node coordinates to the layout worker ([5edaec9](https://github.com/nexgraph/nexgraph/commit/5edaec90ddd3e7ec90ee0f923b9fd2dffd75a113))
- Replace GPU load graph with FPS badge ([db96902](https://github.com/nexgraph/nexgraph/commit/db96902e093db00764ffe9a02ce0572ed201fd8b))
- Show GPU 3D busy time when available ([118f976](https://github.com/nexgraph/nexgraph/commit/118f9761ab712e904a4003bedf8472376a62297d))
- Correct picking depth, edge depth writes and layout reset policy ([11d3865](https://github.com/nexgraph/nexgraph/commit/11d3865970531c6f50c3028dcbdfeaf1eea6b5be))
- Finish actionable backlog ([463a0ce](https://github.com/nexgraph/nexgraph/commit/463a0ce0b6d48392b4c17ea128ab6aec9be309c3))
- Shared demo kit and mirrored Vercel showcase ([9730967](https://github.com/nexgraph/nexgraph/commit/97309673bd77d6817832ac999c306945ba897cc2))
- Demo on 5140, react-demo on 5141 (strictPort) so they do not clash with other local apps ([42e786d](https://github.com/nexgraph/nexgraph/commit/42e786dcb5bbbf74c09e88022b82224ed02663a1))

### Infra

- Build before tests in release workflow ([4085e53](https://github.com/nexgraph/nexgraph/commit/4085e53c06644e413300789b238a84f4b79ba094))
- Make react publish wait for core ([69ddcc1](https://github.com/nexgraph/nexgraph/commit/69ddcc168f91bd3471b83ca391e11499b23d655f))
- Add npm release workflow with provenance ([29d703b](https://github.com/nexgraph/nexgraph/commit/29d703b1902c7b0f58bc61873af3096ac7134a25))
- Show landing gradient and use solid demo background on navigation ([88d24e8](https://github.com/nexgraph/nexgraph/commit/88d24e88a458dec0b2f6f592d5d2d0b508ff1b7c))
- Restore bottom border on GitHub and npm icon buttons ([6ec2e2d](https://github.com/nexgraph/nexgraph/commit/6ec2e2d953697a2bf3f316cbd16f27f5bad37d5a))
- Pin landing icons to the right of the CTA row ([3661af1](https://github.com/nexgraph/nexgraph/commit/3661af1b3bcc0a73a86e12d35e9e705b57a368db))
- Place project links next to CTA buttons ([3823d0a](https://github.com/nexgraph/nexgraph/commit/3823d0a28f9f44a3c1db05008d26ed68520e53da))
- Center project links on landing ([b37773d](https://github.com/nexgraph/nexgraph/commit/b37773dbf3ee80bd8fe63ec1b04b1777b58531dd))
- Add GitHub and npm links ([bb29bf7](https://github.com/nexgraph/nexgraph/commit/bb29bf78188a9a5efc6b3ee6b5a003433dbc4c49))
- Lock jsdom and vitest dev dependencies ([a03db65](https://github.com/nexgraph/nexgraph/commit/a03db655216b6610e5f6a3673fe73182271cc764))
- Apply non-breaking npm audit fixes ([c55b087](https://github.com/nexgraph/nexgraph/commit/c55b0876e99a19dedb462292b56ab2a04dbf6d86))
- Finish actionable backlog ([463a0ce](https://github.com/nexgraph/nexgraph/commit/463a0ce0b6d48392b4c17ea128ab6aec9be309c3))
- Shared demo kit and mirrored Vercel showcase ([9730967](https://github.com/nexgraph/nexgraph/commit/97309673bd77d6817832ac999c306945ba897cc2))

**Full Changelog**: https://github.com/nexgraph/nexgraph/compare/v0.1.3...v0.1.4

## v0.1.3

_May 11, 2026_

Published `@nexgraph/core@0.1.3` and `@nexgraph/react@0.1.1`.

### `@nexgraph/core`

- Update package versions for @nexgraph/core to 0.1.3 and @nexgraph/react to 0.1.1, ensuring compatibility in dependencies ([e01aec7](https://github.com/nexgraph/nexgraph/commit/e01aec7f5023d5d49f9009c6853fc54ad6233df2))

### `@nexgraph/react`

- Update package versions for @nexgraph/core to 0.1.3 and @nexgraph/react to 0.1.1, ensuring compatibility in dependencies ([e01aec7](https://github.com/nexgraph/nexgraph/commit/e01aec7f5023d5d49f9009c6853fc54ad6233df2))

**Full Changelog**: https://github.com/nexgraph/nexgraph/compare/v0.1.1...v0.1.3

## v0.1.1

_May 10, 2026_

Published `@nexgraph/core@0.1.1`.

### `@nexgraph/core`

- Update package version to 0.1.1 and modify worker file extensions from .ts to .js for compatibility. Adjust documentation to reflect the new default worker URL ([afd0dfe](https://github.com/nexgraph/nexgraph/commit/afd0dfe602c88cdd0b97379113ed3a11140b4af1))

### `@nexgraph/react`

_No changes._

**Full Changelog**: https://github.com/nexgraph/nexgraph/compare/v0.1.0...v0.1.1

## v0.1.0

_May 10, 2026_

Published `@nexgraph/core@0.1.0` and `@nexgraph/react@0.1.0`.

### `@nexgraph/core`

- Update documentation and package configurations across the monorepo. Replace DONE.md with PUBLISH.md for npm publishing instructions, and adjust README links accordingly ([2d5c7c2](https://github.com/nexgraph/nexgraph/commit/2d5c7c227d3615a7862e2ad432ec5d0b81f11d8d))
- Update package names, documentation, and component references across the monorepo. Transition for core, demo, and React components, ensuring consistency in usage and integration patterns ([dab4ae7](https://github.com/nexgraph/nexgraph/commit/dab4ae746e698d0284f696d547caf321a04100d0))
- Enhance Kortex monorepo with React integration by adding `@kortex/react-demo` app, including Vite setup, sample graph implementation, and ESLint configuration ([0952be8](https://github.com/nexgraph/nexgraph/commit/0952be83cedc27feadee615c50556b92c6d2064c))
- Add MIT License to all packages and update package.json files to include license information ([63c39ac](https://github.com/nexgraph/nexgraph/commit/63c39ac0b342d01a862cbacd2b451f62c1da084e))
- Initialize project structure with essential configuration files and demo application. Added .gitignore, .prettierignore, and .prettierrc for code formatting ([8ba6092](https://github.com/nexgraph/nexgraph/commit/8ba6092030771b73c183066c25c13c886b7988be))

### `@nexgraph/react`

- Update documentation and package configurations across the monorepo. Replace DONE.md with PUBLISH.md for npm publishing instructions, and adjust README links accordingly ([2d5c7c2](https://github.com/nexgraph/nexgraph/commit/2d5c7c227d3615a7862e2ad432ec5d0b81f11d8d))
- Update package names, documentation, and component references across the monorepo. Transition for core, demo, and React components, ensuring consistency in usage and integration patterns ([dab4ae7](https://github.com/nexgraph/nexgraph/commit/dab4ae746e698d0284f696d547caf321a04100d0))
- Enhance KortexCanvas component by adding new properties for graph layout management, including `graphForceLayout`, `edgeWeights`, and `onGraphLayoutTick`. Update TODO documentation for clarity and formatting consistency ([aa8831d](https://github.com/nexgraph/nexgraph/commit/aa8831d52bdeda1f5591ff0071faeac89f67eadb))
- Enhance Kortex monorepo with React integration by adding `@kortex/react-demo` app, including Vite setup, sample graph implementation, and ESLint configuration ([0952be8](https://github.com/nexgraph/nexgraph/commit/0952be83cedc27feadee615c50556b92c6d2064c))
- Add MIT License to all packages and update package.json files to include license information ([63c39ac](https://github.com/nexgraph/nexgraph/commit/63c39ac0b342d01a862cbacd2b451f62c1da084e))
- Initialize project structure with essential configuration files and demo application. Added .gitignore, .prettierignore, and .prettierrc for code formatting ([8ba6092](https://github.com/nexgraph/nexgraph/commit/8ba6092030771b73c183066c25c13c886b7988be))

### Docs

- Update documentation and package configurations across the monorepo. Replace DONE.md with PUBLISH.md for npm publishing instructions, and adjust README links accordingly ([2d5c7c2](https://github.com/nexgraph/nexgraph/commit/2d5c7c227d3615a7862e2ad432ec5d0b81f11d8d))
- Update package names, documentation, and component references across the monorepo. Transition for core, demo, and React components, ensuring consistency in usage and integration patterns ([dab4ae7](https://github.com/nexgraph/nexgraph/commit/dab4ae746e698d0284f696d547caf321a04100d0))
- Update TODO documentation to include new tasks for stable layout during graph refetch and enhanced label visibility. Add interaction notes for node dragging functionality, specifying behavior options for layout updates ([f0efc51](https://github.com/nexgraph/nexgraph/commit/f0efc51151c2340880757fbca7dcdc470af788f7))
- Enhance KortexCanvas component by adding new properties for graph layout management, including `graphForceLayout`, `edgeWeights`, and `onGraphLayoutTick`. Update TODO documentation for clarity and formatting consistency ([aa8831d](https://github.com/nexgraph/nexgraph/commit/aa8831d52bdeda1f5591ff0071faeac89f67eadb))
- Enhance Kortex monorepo with React integration by adding `@kortex/react-demo` app, including Vite setup, sample graph implementation, and ESLint configuration ([0952be8](https://github.com/nexgraph/nexgraph/commit/0952be83cedc27feadee615c50556b92c6d2064c))
- Update README and GUIDELINES to enhance clarity on Kortex's GPU-first architecture and rendering approach, emphasizing the custom WebGL2 pipeline and removing references to bundled scene engines ([3a4dadf](https://github.com/nexgraph/nexgraph/commit/3a4dadf684e6121cd83729470b153255ec3f3ea4))
- Add MIT License to all packages and update package.json files to include license information ([63c39ac](https://github.com/nexgraph/nexgraph/commit/63c39ac0b342d01a862cbacd2b451f62c1da084e))
- Initialize project structure with essential configuration files and demo application. Added .gitignore, .prettierignore, and .prettierrc for code formatting ([8ba6092](https://github.com/nexgraph/nexgraph/commit/8ba6092030771b73c183066c25c13c886b7988be))

### Demo

- Update documentation and package configurations across the monorepo. Replace DONE.md with PUBLISH.md for npm publishing instructions, and adjust README links accordingly ([2d5c7c2](https://github.com/nexgraph/nexgraph/commit/2d5c7c227d3615a7862e2ad432ec5d0b81f11d8d))
- Update package names, documentation, and component references across the monorepo. Transition for core, demo, and React components, ensuring consistency in usage and integration patterns ([dab4ae7](https://github.com/nexgraph/nexgraph/commit/dab4ae746e698d0284f696d547caf321a04100d0))
- Enhance Kortex monorepo with React integration by adding `@kortex/react-demo` app, including Vite setup, sample graph implementation, and ESLint configuration ([0952be8](https://github.com/nexgraph/nexgraph/commit/0952be83cedc27feadee615c50556b92c6d2064c))
- Add MIT License to all packages and update package.json files to include license information ([63c39ac](https://github.com/nexgraph/nexgraph/commit/63c39ac0b342d01a862cbacd2b451f62c1da084e))
- Initialize project structure with essential configuration files and demo application. Added .gitignore, .prettierignore, and .prettierrc for code formatting ([8ba6092](https://github.com/nexgraph/nexgraph/commit/8ba6092030771b73c183066c25c13c886b7988be))

### Infra

- Enhance Kortex monorepo with React integration by adding `@kortex/react-demo` app, including Vite setup, sample graph implementation, and ESLint configuration ([0952be8](https://github.com/nexgraph/nexgraph/commit/0952be83cedc27feadee615c50556b92c6d2064c))
- Initialize project structure with essential configuration files and demo application. Added .gitignore, .prettierignore, and .prettierrc for code formatting ([8ba6092](https://github.com/nexgraph/nexgraph/commit/8ba6092030771b73c183066c25c13c886b7988be))

**Full Changelog**: https://github.com/nexgraph/nexgraph/commits/v0.1.0
