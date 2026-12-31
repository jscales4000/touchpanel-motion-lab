# Study 01 · Glass switch

**Question.** For the same simple curved control, does solving the surface intersection directly improve frame pacing relative to marching a distance field?

Both programs in [glass.js](../web/glass.js) use orthographic rays. A computes the near root of the ray–sphere quadratic. B advances by the signed distance to a sphere with an 80-step ceiling and a finite hit tolerance. Both skip expensive work outside the lens. They share the surface normal, reflection environment, Fresnel term, glass index of 1.48, analytic exit, thickness-dependent absorption, backplate and rim. This is a bounded optical model. It does not trace arbitrary multi-bounce scenes.

The lens intentionally magnifies and bends a patterned backplate. The power glyph belongs to the interface and remains outside the refracted layer. Both modes draw at the same effective resolution. An edge mismatch can occur near grazing angles because B stops at a tolerance. Check the rim before accepting a timing difference.

## Initial desktop check

Chrome, WebGL 2, 1280 × 800 viewport, 424 × 424 drawing buffer, frame code off. Each protocol ran once, four five-second windows per side with one second of warm-up per window.

| Protocol | A median p95 | B median p95 | Difference |
| --- | ---: | ---: | ---: |
| A/A | 16.80 ms | 16.80 ms | 0.00 ms |
| A/B | 16.80 ms | 16.80 ms | 0.00 ms |

Observed A/A window range was 0.10 ms. **Inconclusive for performance.** Both paths tracked approximately the same browser schedule. No GPU-duration or physical display measurement was made. These numbers come from a desktop validation run and do not establish touchscreen performance.

At each of three frozen light positions the desktop pixel check found 248 of 179,776 pixels (~0.14%) differing by more than 8 levels in any RGB channel. The images are close, not identical. The regression check allows less than 0.5% above that threshold and rejects blank frames. Inspect the real display too.

## Next experiment

On a test panel, check hardware support and inspect the material. Run matched A/A and A/B pairs at 100%, then 75% and 50% with repeats. Use the [optical protocol](protocol.md) separately at 100%. Check how the room control behaves during navigation and return from standby. Accept an optimization only when the advantage repeats, the glass stays legible and interaction remains dependable.

If scheduling remains capped, try a larger lens or multiple simultaneously changing controls as a distinct workload. A later study could isolate refraction cost with the intersection method fixed. Vary one factor at a time.
