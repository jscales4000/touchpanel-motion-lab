# Build your own panel or effect

## Create an independent GUI

After `npm ci --ignore-scripts`, run `npm run new:panel -- DemoRoom`. Use a name of up to 32 letters and digits, starting with a letter. Avoid private customer names. The generator refuses to replace an existing project.

Open projects/DemoRoom/index.html in a browser. Edit the three data-level attributes to change scene brightness. The simulated transport in room.js confirms each command after 180 ms. The shared control logic is copied into your project so later edits stay separate. Test rapid reversals and drop a simulated reply to exercise the timeout. The last acknowledged state must survive a missing response.

Run `npm run panel -- DemoRoom`. This stages only index.html, control.js, room.js and room.css with the local CH5 runtime. The CLI creates output/DemoRoom.ch5z and the verifier compares its nested manifest and deployed bytes. To add source files extend the project list in tools/sources.cjs and tools/project.cjs together. Use a separate live target for real joins. See [feedback integration](gui.md) and the [panel checklist](ch5.md).

Back up projects/DemoRoom separately. Generated projects, installation folders and output archives are excluded from the toolkit distribution. For a full gallery with meters, effects and studio, use `npm run archive` instead.

## Benchmark your own effect

The browser loads [web/effects.js](../web/effects.js) before the runner. Append this example after the existing array, save and reload. It draws a ring using two implementations.

```js
motionEffects.push({
  id: 'rings-v1',
  title: 'Pulse rings',
  variants: ['New paths', 'Reuse path'],
  description: 'A constructs each circle. B scales a cached unit circle.',
  create() {
    const circle = new Path2D();
    circle.arc(0, 0, 1, 0, Math.PI * 2);
    return {
      draw(ctx, side, seconds, size) {
        ctx.translate(size / 2, size / 2);
        ctx.strokeStyle = '#94efda';
        for (let i = 0; i < 24; i++) {
          const phase = (i / 24 + seconds * 0.24) % 1;
          const radius = size * (0.06 + phase * 0.33);
          ctx.globalAlpha = 1 - phase;
          if (side === 'A') {
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.save();
            ctx.scale(radius, radius);
            ctx.lineWidth = 2 / radius;
            ctx.stroke(circle);
            ctx.restore();
          }
        }
      }
    };
  }
});
```

1. Select **Benchmark → Effect → Pulse rings**. Check both preview choices for visual differences. Tap the preview to replay. Use a generic versioned ID of 1–40 lowercase letters, digits or hyphens starting with a letter. Change it whenever the workload changes. IDs appear in filenames and reports.
2. Draw a complete frame from elapsed seconds. The runner clears the square Canvas 2D surface, saves and restores context state, handles scheduling and draws the optional frame code. Begin each path explicitly. Do not start your own animation loop. An optional dispose function on the returned object can release resources when changing effects.
3. Keep both paths deterministic, with the same geometry and effective pixel dimensions. The runner uses A for both sides of a noise check. An A/B run sends A or B in balanced order. Each window starts at zero elapsed time. Ignore caching setup during warm-up only if that matches your question.
4. In a browser save both reports and run `node tools/compare.cjs rings-v1-aa.json rings-v1-ab.json`. The comparison checks matching effect ID, resolution, marker and timing. Reports from the first schema are treated as glass. Match environments manually.
5. Run `npm run archive` to include the effect in the full CH5 gallery. Test the result on the target device before recommending an optimization. The supplied Canvas hook fits procedural 2D effects. WebGL uses a separate surface and shader pipeline in web/glass.js. DOM transitions need their own scene adapter.

## Reuse Room Plan Studio

Open [the standalone studio](../web/studio.html). The simulator starts paused. Choose **Run demo** for scripted speakers, or **Next speaker** for one change. Select **Spatial view** to toggle a flat plan, show mic zones, tap a device for settings or change the camera count. Try turning off a preferred camera. Preparing a shot keeps the old program on air until the simulated cut. The illustration uses no live camera feed. Select **Motion Lab** at the bottom to return.

The studio models five schematic layouts, 1–13 cameras, four microphones and three displays. Layout changes move persistent seat and table elements. Calm mode and the operating system's reduced-motion setting suppress transitions. Synthetic switching advances in 400 ms ticks when the demo runs or a cut is pending. No real camera integration is included.

- [Reusable component](../studio/components/room-plan/index.ts) exports RoomStudio, FloorPlan, DeviceSettings, ProgramMonitor, default geometry and the RoomView and RoomCommands types.
- [Layout definitions](../studio/components/room-plan/geometry.ts) use a 960 × 600 schematic. Keep device positions in this coordinate space. The included coordinates are fictitious.
- [Simulator](../studio/room-plan/model.ts) and [example host](../studio/room-plan/RoomPlan.tsx) supply room state and callbacks. A production host replaces these with authoritative feedback and commands.

In a React 19 TypeScript application with CSS import support, copy the components/room-plan folder and use this host pattern.

```tsx
import {RoomStudio, type RoomView, type RoomCommands} from './components/room-plan';

export function Plan({room, commands}: {room: RoomView, commands: RoomCommands}) {
  return <RoomStudio room={room} commands={commands}
    motion="full" defaultView="spatial" labels={{title:'Meeting room'}} />;
}
```

Only update room after feedback. Keep requested, pending and on-air states separate. Invalidate queued targets after a layout or device change. The minimum adapter must supply layout, camera, mic, display and manual take callbacks. Omit simulated speech in live work.

Edit studio/ and run `npm run studio` to regenerate the checked-in browser bundle. The static page needs no server. The CH5 archive command also bundles the studio. Keep the React and scheduler notices in generated files.
