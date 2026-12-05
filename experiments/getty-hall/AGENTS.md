# Prototype Instructions

## Agent skills

Track exhibition issues and specifications in GitHub Issues for `Ppzh-Wick/normal`. See [issue tracking](docs/agents/issue-tracker.md).

Use the exhibition's terminology and recorded design decisions when diagnosing or reviewing changes. See [domain documents](docs/agents/domain.md).

## Exhibition

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

The desktop exhibition uses the Getty reference’s Lenis 1.0.19 wheel behavior and continuous chapter travel. Keep wheel input at one-to-one distance, including reversals. The reading edition and reduced-motion preference use native scrolling.

The current Chengdu University of Technology exhibition introduces Li Chengsan. Match each Getty reference frame with a verified image of Li or his work. Keep the cover to his name and lifespan. Use the first portrait after the cover. Identify the 1954 Chongqing University model photograph separately from the reconstruction of the paper demonstration recalled by Li Zhengji.

Keep four chapters in this order: biography with the relationship atlas, the Active Theory life timeline, building and teaching at the college, and remembrance at Chengsan Pavilion. Keep the two supplementary archive films, teaching objects and collection index accessible within this structure. The atlas and timeline emerge through a centered rectangular opening behind the chapter title and recede into black as the illustrated essay rises. Tie both phases to reversible wheel travel. Open the atlas on all connections, keep the people on the middle ring larger than the outer nodes, and show the short relationship as plain text on the highlighted spoke between Li and the innermost orbit for every hovered or focused node, such as “导师” or “共研冰川”. Keep the full explanation in the detail panel. Embed the Li Chengsan desktop timeline from its original opening through Li's death in Chengdu on May 21, 1967. The last year card is 1967. Present posthumous commemorations in the remembrance chapter. Continue directly into the illustrated essay and reserve the closing photographs for later chapters. Inside a year card, keep the visitor on that year while scrolling and use the original lower-left Back control to return to the timeline at the same position. Use the vivid violet (#AE8BFA), blue (#4596FF), orange (#FFA441) and coral (#FF6359) palette in chapter order. The cover cycles through these same four colors. Preserve the original color of archive photographs. Chapter text is original exhibition writing based on verified material. Visitors should be able to stop anywhere, examine an object, and return to the same passage or film cue.

When Chapter II first comes into view, show the archived Active Theory loading animation with its cyan progress characters, then let the original scene fade in.

Keep the original full-width heavy Chinese name above the lifespan on the yellow cover. Reveal the archival river drawing first, then bring in the two rows with the Getty poster motion. For the chapter essays, use the scroll-linked paper reveal and stretched heading from “Sailing the Sea of Sound.” Compare the motion at matching desktop scroll positions. Keep the original-artwork lettering study alongside the historical exhibition as a local design comparison.

Develop the paper classroom demonstration in its own preview first. Begin with the sheets widely spread. Keep each sheet recognisable as coloured paper throughout the demonstration, with fine fibres visible along its edge and the stacked edges forming slender coloured lines that model sedimentary layers. In the exhibition classroom, tie the Blender animation directly to scroll position. Scrolling down stacks the sheets one by one, scrolling back opens them, and a stationary page holds the current frame. Display the nearest individual Blender frame at each scroll position so that moving paper edges stay distinct. On desktop, present only native 3840×2160 samples throughout scrolling, including fast flicks, reversals and the first and last poses. Prioritize the current sample on cold jumps and keep scroll input native while it loads.
