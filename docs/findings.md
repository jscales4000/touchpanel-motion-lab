# Field findings from earlier motion studies

These aggregate observations come from prior CH5 work on a TS-770. They describe separate workloads. The original applications, licensed visuals, raw captures and machine records are intentionally omitted. The [glass study](glass.md) is a new browser experiment.

## Results worth carrying forward

| Experiment | Evidence | Design consequence |
| --- | --- | --- |
| Cached glass background | Desktop GPU median for night idle fell from 2.180 to 0.505 ms per render. Active median fell from 2.175 to 1.883 ms. Idle main-thread busy time rose slightly. | Cache the opaque body and draw the moving detail separately. Include framebuffer copies in cost. Measure CPU independently. |
| Shared screen capacity | On one 1280 × 800 TS-770 screen, 1, 2, 4 and 8 controls shared 1,024,000 pixels. Observer cadence was 58–60 Hz idle and 48–50 Hz during synchronized transitions. | Track total pixels, context count and simultaneous transitions. Eight full-screen effects were never tested. |
| Ten-minute single-control soak | No observed context losses, fallback or reported errors. Offscreen rendering and copies reached zero. Standby and recovery were observed. | Require visibility tests and a longer workload with real feedback before setting a capacity limit. |
| Magnetic liquid switch | At 1280 × 744, disabling bloom changed submissions from 5.01 to 5.17 per second. A separate fixed-quality scene split improved cadence by about 11%. | Bound costly ray marching to the region that can contain the object. Keep the inexpensive visual detail. |
| Adaptive liquid render | In a four-control layout, submissions rose from about 9.5 to 11.3 per second with scene splitting and earlier scale reduction. | Document when a gain includes lower detail. Check effective pixel sizes after device-scale clamping. |
| Particle loader | Half-resolution smoke improved submissions by about 16% alone and 5% in a shared gallery. Ash removal had little effect. | Render diffuse layers selectively. Keep text, sparks and outlines at native resolution. |
| Adaptive buffer preparation | During a targeted panel comparison, resize work fell from 88.6–232.6 ms to 1.0–2.8 ms. Peak managed textures for that effect in a four-up cell rose from 2.12 to 7.32 MiB. Overall p95 results were mixed. | Prepare a bounded set of future sizes and release obsolete ones. Watch startup cost and peak memory. |
| Reusing a visible canvas | Initializations fell from 40 to 24 across 16 transitions. Gallery click-to-render-entry timing improved roughly 19–24%. Single-view results overlapped. | Keep the selected control alive during enlargement. Release departing contexts. Measure state continuity and touch separately. |

## Failures that changed the method

**Slow clocks.** A loader progressed only 13.2 seconds in about 25 seconds. Bounded time substeps brought it to 24.57 seconds while the overall callback rate barely changed. Test completion time and motion smoothness independently.

**Invisible presentation error.** A cached background passed synchronous pixel checks but vanished after presentation. Explicitly clearing the destination before copying fixed this implementation. Compare deterministic buffers and real composited frames after independent presentation cycles.

**Observer interference.** Periodic GL error queries coincided with 96–288 ms pauses. A repeat without timed GL queries lost those periodic stalls. Keep diagnostics and screenshots out of timed windows.

**Optimizations without a win.** Noise textures, tighter particle meshes, callback priority changes and deferred context release failed to give consistent improvements. One fixed-canvas experiment moved the wait into framebuffer setup. Measure total blocking and time to a visible result.

**A misleading score.** Removing a frame cap raised draw submissions without proving additional displayed frames. In a later four-control panel test, callback p95 hovered near 100 ms despite roughly 63 combined submissions per second. Three proposed optimizations failed to beat the acceptance rules. Keep a repeatable baseline and validate visually.

## Boundaries

A submission counts a request to render. A callback measures browser scheduling. A GPU timer measures GPU work when available. A camera can observe physical display updates. None of the earlier tests established watts, guaranteed frame rates, maximum widget counts, overnight reliability or touch-to-photon latency. Treat each new panel, firmware, layout and processor workload as a fresh test.
