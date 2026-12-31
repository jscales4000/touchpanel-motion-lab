# Touchpanel Motion Lab

Build a Crestron CH5 interface, try motion effects, and compare rendering approaches. The kit includes a ready-to-load panel, reusable source, five AI skills, and lessons from physical touchpanel tests. All room and microphone activity is simulated.

![Room Plan Studio with a center-aisle classroom, active microphone and simulated camera coverage](docs/studio.png)

## Try the gallery

**On a computer** · Extract the ZIP and open [web/index.html](web/index.html) in a current browser. No installation, network, microphone, controller or account is required to try the gallery. Opening an HTML file on GitHub displays its source.

**On a test panel** · Use [MotionLab.ch5z](panel/MotionLab.ch5z) and the [installation and recovery guide](docs/ch5.md). Preserve the current UI before uploading. The supplied archive has passed browser and archive checks. This release still needs physical acceptance.

| View | Try it |
| --- | --- |
| Room control | Tap the glass, change brightness and tint, then simulate a slow or offline link. WebGL 2 renders the glass. A CSS fallback keeps the switch usable. |
| Level meters | Enlarge Ribbon, Ladder, Halo or Needle. Compare freeze, mute and loss of signal. |
| [Room Plan Studio](web/studio.html) | Pick one of five seating layouts. Tap **Next speaker** or **Run demo**. Inspect microphones, cameras and displays. The program holds until the next shot is ready. |
| Benchmark | Compare ray intersections with ray marching, or choose **Orbit field** to compare live gradients and cached sprites. Add [your own effect](docs/reuse.md#benchmark-your-own-effect) with the same timing controls. |

![Glass lighting control with brightness, temperature and link simulation](docs/gui.png)

## Start your own CH5 panel

Install Node.js 24.22.1 or newer with npm, then run these commands in the extracted folder.

```sh
npm ci --ignore-scripts
npm run new:panel -- DemoRoom
npm run panel -- DemoRoom
```

Edit `projects/DemoRoom/index.html`, `room.css` and `room.js`. Preview the HTML directly. Repeat the final command to produce and verify `output/DemoRoom.ch5z`. The generated folder is intentionally excluded from this kit's Git history and sharing ZIP. Keep your project in its own backup or repository.

The starter includes a lighting control, three scenes, simulated acknowledgements and a timeout. Live equipment requires a processor adapter and matching contract. Follow [Build your own panel or effect](docs/reuse.md) for the full workflow.

## Measure a change

Open **Benchmark**. Select an effect and pixel scale. Run an A/A noise check and an A/B comparison with identical settings. Each short run takes about 48 seconds. Leave the preview visible. Save both JSON reports in the browser. For Orbit field, run the following in the folder containing the toolkit and reports.

```sh
node tools/compare.cjs orbit-v1-aa.json orbit-v1-ab.json
```

The result compares browser scheduling intervals. Use [the camera protocol](docs/protocol.md) to investigate displayed frames. See the [earlier TS-770 findings](docs/findings.md) and [glass study](docs/glass.md) for results and measurement limits.

## Use the toolkit with a coding assistant

Open the whole extracted folder, including hidden files. [AGENTS.md](AGENTS.md) explains the architecture. The five skills also work as plain Markdown instructions without any private service.

| Skill | Example request |
| --- | --- |
| [CH5 project](.agents/skills/ch5-project/SKILL.md) | Use $ch5-project to generate a separate test room with a simulated shade control and verify its CH5Z. |
| [CH5 signals](.agents/skills/ch5-signals/SKILL.md) | Use $ch5-signals to plan the processor feedback for my lighting presets. |
| [CH5 motion review](.agents/skills/ch5-motion-review/SKILL.md) | Use $ch5-motion-review to check my room plan at two screen sizes and with reduced motion. |
| [Touchpanel GUI](.agents/skills/touchpanel-gui/SKILL.md) | Use $touchpanel-gui to add a scene with pending, confirmed and offline states. |
| [Motion benchmark](.agents/skills/motion-benchmark/SKILL.md) | Use $motion-benchmark to add a particle experiment and interpret its timing exports. |

## Develop and share

- [Room Plan Studio source and integration](docs/reuse.md#reuse-room-plan-studio)
- [GUI implementation guide](docs/gui.md)
- [Rebuild and test the full gallery](docs/ch5.md)
- [Share a clean copy](docs/sharing.md) and [usage terms](USAGE.md)
- [Security and private reporting](SECURITY.md), [contributing](CONTRIBUTING.md) and [release checksums](SHA256SUMS)

To reuse the offline publication check in another small Git project, copy [publish_guard.py](tools/publish_guard.py) and follow the [setup guide](CONTRIBUTING.md#reuse-the-guard). No account or Python packages are required.
