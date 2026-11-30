# Concert Hall Study · desktop verification

The reference is Getty’s [Sculpting Harmony](https://gehry.getty.edu/). The comparison used the settled opening, the chapter menu, the interactive story, the model viewer, the editorial transition and the collection on a 1440 × 900 desktop. The [design director’s interview](https://the-brandidentity.com/project/with-type-that-moves-and-dances-resn-designs-the-sculpting-harmony-exhibition-to-dramatic-effect) gives additional context for the changing typography.

Run `npm ci` and `npm run dev` to open the experiment from this directory. `npm run build` produces the static client in `dist/client`. The initial page requires no external image, font, video or JavaScript service. Links to documentation and original photographs open their sources.

## Observations

| Interaction | Check |
| --- | --- |
| Opening | The orange field, upper drawing, independently stretched two-line title and corner navigation were compared side by side. All 16 letters rendered. The 71 architectural strokes appear progressively. Silence, sound entry and ordinary scrolling all lead into the experience. |
| Prologue | The scroll position drives a native video element. In the current build, a 120 CSS pixel wheel movement advances about 0.46 seconds at a 1440 × 900 viewport. Reversing the input returns the video to its original frame. The pointer remains free to scroll away at either end. |
| Chapters | The coral menu navigates to each film. All three played locally. Each offers three selectable shots. Covering the player or leaving its section pauses playback. The editorial title sweeps across the previous scene and retreats on reverse scroll. |
| Desktop gesture pacing | At 1440 × 900, the same 120 CSS pixel wheel input advances the opening by 8.6%, the chapter card by 10.3%, and the editorial sheet by 6.0% of its width. The previous build advanced by 17.8%, 20.5%, and 14.1%, respectively. A symmetric reverse gesture restored the starting position in all three scenes. |
| Models | The auditorium, metal shell and organ each render a distinct scene. Mouse dragging changes the view, Home restores the camera and the wheel scrolls normally over the scene. With WebGL unavailable the photograph stands in for the model. |
| Collection | Nine local photographs open in the detail view. The thumbnail rail, previous/next, metadata, original-source link and Escape work. Closing returns focus to the item. |
| Desktop layout | The production client had no horizontal overflow at 1024, 1280 or 1512 CSS pixels in Chromium. The integrated playback and navigation run reported zero JavaScript errors or failed HTTP responses. |
| macOS WebKit | At 1512 × 777, opening chapter I from the menu and returning to it with browser history both aligned the story exactly with the top of the viewport. The collection loaded its photographs, changed selections and toggled metadata. |
| Reading preferences | Reduced motion starts the films paused and removes animated transitions. The reading edition exposes all three essays and the collection. |

## Scope of the comparison

This is an independent music-hall study. The letterforms, ink drawings, models, ambient sound and film edits were prepared for this implementation. The opening film incorporates credited archival aerial footage. The three chapter films use photographs, with credits in the index. Getty’s original features filmed interviews, recordings and 171 archival selections. These differences are visible in the side-by-side comparison.

Final result: passed for the tested desktop technical interactions.
