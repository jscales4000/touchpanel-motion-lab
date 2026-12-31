# Measuring motion on a touchpanel

## Run a controlled comparison

1. Choose one hypothesis and a failure condition. Example — a direct sphere intersection reduces long scheduling intervals without degrading the rim or changing input behavior.
2. Record a generic device class, software version, viewport, effective canvas dimensions, idle or active workload and power state locally. Keep browser zoom, pixel scale, display mode and load fixed. Warm the device consistently. Use lab equipment with an approved restore path for physical work.
3. Inspect both renderers for geometry, text, glow, continuity, input and recovery. Run the CSS fallback separately. Finish screenshots, readbacks, GL diagnostics and profiler work before timing.
4. In Benchmark choose A/A, 100%, 5 seconds. Run without touching the screen. Both sides use the analytical renderer. Save the export. Then choose A/B and repeat. In A/B the runner alternates analytical A and marched B automatically, regardless of the preview selection.
5. Each test uses **A B B A · A B B A**. Each window gets a one-second warm-up, then at least five or fifteen seconds of timestamp intervals. The sample resets the scene clock for each window. Use the same effect version for both reports. See [custom effects](reuse.md). The test overrides the room's brightness and tint for consistency, then restores the user's state. Starting a test intentionally animates the light even under reduced motion.
6. Keep the canvas in view throughout. Hidden pages, fully offscreen samples, size changes and context loss abort a trial. Discard any run affected by other activity, unexpected standby, partial occlusion, or a display that failed to update. The software cannot detect every disturbance. Repeat at a longer duration if there are too few samples.
7. Run `node tools/compare.cjs glass-aa.json glass-ab.json` from the repository root with the paths to your exports. Repeat the pair independently. Use a new noise check whenever pixel dimensions, marker mode, duration, browser or workload changes.

## Read the result

Each window records positive requestAnimationFrame timestamp differences in milliseconds. Sort the intervals and take rank ceil(0.95 × count) for p95. The report gives the median of the four window p95 values per side. B minus A above zero means B experienced longer tail intervals. The raw arrays allow recomputation. The JSON includes protocol settings, timing and aggregate counts only.

The CLI compares the absolute A/B difference to the full range of the eight A/A window p95s. This conservative screening rule has no statistical confidence guarantee. Repeat independently and inspect outliers. When both modes meet the display refresh cadence, this test can hide a GPU cost difference. Do not claim an efficiency win from a tie. Use a larger real workload or separate GPU timing if supported.

## Film displayed updates

Enable the frame code and use a separate pair of 15-second tests. The marker adds work. For each side, film ten steady seconds after warm-up with a fixed high-frame-rate camera, ideally 240 captures per second. Keep the tablet filling the frame and exclude surroundings. Measure elapsed capture time using the camera's actual acquisition rate, before any slow-motion playback conversion.

The leftmost white cell is a reference. The next eight cells are a binary counter, most significant bit first, white = 1. Each draw increments it modulo 256. Count **changes** between consecutive readable codes. A jump from 5 to 8 is one observed change. Repeated codes add zero. Divide changes by the observed seconds. Log unreadable exposures, mixed rolling-shutter frames and code wrap. Compare against the actual glass motion. The counter tracks presentation of tagged draws and cannot prove that every other pixel changed.

For end-to-end latency, separately film finger contact and the first visible response in the same capture. Report multiple trials and camera precision. Keep the recording local. Never mix manual taps into the controlled idle trace.

## Record one decision

| Field | Record |
| --- | --- |
| Hypothesis and build | Change, control, visual tolerance |
| Workload | Generic device class, software, active effects, pixel dimensions |
| Interference | Hidden periods, standby, errors, profiling, discarded trials |
| Noise | A/A p95 range and independent repeats |
| Comparison | A, B and B minus A in milliseconds |
| Presentation | Visual defects, film counts and touch timing if available |
| Cost | Startup, peak buffers and lifecycle observations |
| Decision | Keep, reject or inconclusive, with reason and rollback |
