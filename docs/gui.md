# Build a GUI

Start with a separate copy of the web folder. Keep the original as a reference for visual comparisons. The example uses ordinary HTML and classic scripts, so the same files work from disk and from a static host.

## First change — a reading scene

Inside the controls section of index.html add a real button.

```html
<button id="reading" type="button">Reading scene</button>
```

After the controls object is constructed in app.js, attach one handler.

```js
$('reading').onclick = () => controls.request({on:true, level:65, tone:0});
```

Verify that the selected warm tone and actual power state change only after feedback. The slider previews the requested value. Check Slow, tap the scene and immediately tap power. Only the last request should settle. On Offline, the confirmed settings should return after 2.5 seconds. Give a real scene its own feedback indicator if the equipment reports a scene number.

## Replace the simulator

The second argument to createControl is the transport. It receives a complete desired snapshot and a reply function. The demo echoes the request after a delay. A processor adapter should wait for matching state feedback and supply a validated snapshot.

| Field | Demo contract | Integration decision |
| --- | --- | --- |
| on | boolean | Bind to reported lamp state |
| level | integer 1–100 | Convert the controller range and define off behavior separately |
| tone | 0 warm, 1 cool, 2 rose | Map to supported presets or remove unsupported choices |

The demo starts with a known simulated value. A live interface should start unknown until the first valid subscription update. Add an independent feedback subscription for physical wall switches and other controllers. Define request correlation, partial updates, reconnection, stale limits and cleanup with the processor owner. An echoed command alone cannot establish actual equipment state. Avoid flooding a processor with slider input. Coalesce previews and send a final committed value according to the device contract.

For CH5, bring these files into your own approved shell. Map joins in a separate adapter, bundle assets locally, and use the shell's normal build, archive and deployment process. Test with real processor traffic. The standalone page has a restrictive network policy. Review it with the host integration and scope any required connections to the approved transport.

## Motion budget

- Use CSS transforms and opacity for simple state transitions. Use SVG for diagrams, Canvas for meters, and a small WebGL surface where materials justify its cost.
- Keep semantic labels and hit areas in HTML. Design for at least 44 CSS pixels per touch target, then check physical reach and viewing distance. Keep decorative graphics out of pointer handling.
- Separate elapsed simulation time from draw frequency. For spring motion, consume bounded substeps after slow frames. Reset the clock after suspension. Skip idle work, pause offscreen and respect reduced motion.
- Match pixel budgets to actual rendered dimensions. The sample uses one drawing pixel per CSS pixel at 100%. Half linear resolution means about one quarter of the fragments. The power icon stays crisp in HTML.
- For a reusable widget, scope colors and fallback values to the component. Test outside your demo theme. Preserve visible contexts across view changes and explicitly dispose retired ones.
- Check idle day/night, active transitions, rapid reversal, resizing, loss of feedback, context recovery, keyboard focus and reduced motion. On a panel also check standby recovery, continuous dragging and a long soak.

## Shipping a room-only view

Remove benchmark navigation and the test runner together in a separate application version. Keep the original lab for repeatable comparisons. Recheck idle drawing after any change. A live control may need explicit feedback for unavailable or faulted equipment before it can replace this simulator.
