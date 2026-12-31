# Motion Lab on a Crestron touchpanel

## Try the supplied project

The [ready-to-load MotionLab.ch5z](../panel/MotionLab.ch5z) is a standalone CH5 application for a compatible test touchscreen. The primary layout is 1280 × 800. It uses a simulated room and synthetic microphone readings. No processor, equipment joins, network configuration or microphone permission are required. The offline page in web/ is also usable without installing Node.

1. Obtain the current known-good panel project and confirm an approved restore procedure. Loading a new project replaces the current touchscreen UI. Use a designated test panel.
2. Extract the starter ZIP. Keep the inner MotionLab.ch5z intact. Select the intended touch screen in Crestron Toolbox and use the touchscreen project upload workflow to load that .ch5z. Follow the target model's instructions. Do not send the outer starter ZIP to the panel.
3. Wait for the UI to restart. Check the active project and, where available, compare the panel's reported project hash to the inner .ch5 SHA-256 in the outer project manifest. The outer archive hash is different.
4. Check the four views below, then return from standby and repeat. Restore the saved project after testing unless the operator wants this one left installed. Confirm that the old UI returns. No remote upload command runs during a build.

| View | Try this | What to check |
| --- | --- | --- |
| Room control | Tap the glass, drag brightness, choose a tint and try Slow or Offline | Press feedback, delayed acknowledgement, timeout and return to the last confirmed setting |
| Level meters | Select Ribbon, Ladder, Halo or Needle. Tap the enlarged meter to return. Freeze, mute and disconnect | The four renderers share a synthetic signal. Mute is distinct from missing data. Freeze stops updates. No microphone is used. |
| Room plan | Try a layout, microphone settings, Next speaker and motion modes | The last shot holds during preparation. Return with Motion Lab at the bottom. |
| Benchmark | Choose Glass switch or Orbit field. Run an A/A noise check, then A/B at the same scale | Review medians on screen. Browser exports are disabled in the panel build. For physical cadence use the frame code in the [protocol](protocol.md). |

A recent webview with Canvas 2D is expected. WebGL 2 is required for the glass comparison. Orbit field uses Canvas 2D. Without it, the switch uses CSS and the metering gallery remains available. Reduced-motion users start with frozen meters and can choose Resume. The benchmark deliberately animates after an explicit start.

## Rebuild the panel

Use a current Node.js LTS release (tested with Node 24) and npm. Chrome is required for the browser test commands. Run in the extracted project root.

```sh
npm ci --ignore-scripts
npm test
npm run verify-archive
npm run archive
npm run test:panel
npm run test:browser
```

The first install downloads the locked dependencies. The panel itself runs local assets. The verify-archive command checks the supplied file against the original source. After changing the application, run archive and test:panel against the fresh build in output/MotionLab.ch5z. Promote that file to panel/MotionLab.ch5z only after review. Then run verify-archive again before repackaging.

The archive script validates the offline page and empty contract, stages the application in dist, and invokes the pinned Crestron utilities CLI. The verifier checks the nested project hash and compares every deployed file with the expected source or installed runtime. The panel browser check opens the actual unpacked archive in desktop Chrome. It does not deploy or establish physical performance.

## Make your first project

For a separate offline panel, see [the generator and custom effect tutorial](reuse.md). The instructions below customize the reference gallery.

- Follow the [reading scene exercise](gui.md) to add a command without equipment. Rebuild and inspect the result.
- Change web/meters.css to theme the four meters. web/meter-renderer.js adapts the four Canvas designs from an earlier AV meter project. It caches static markings. web/meters.js supplies simulated levels, peak decay, pause and view cleanup. These examples are illustrative, not calibrated audio instruments.
- The bootstrap in panel/ch5-components.js connects the standalone page to its local UMD runtime. It is independent of the Crestron Shell template. The build keeps the browser-only content policy out of the panel wrapper. Keep application assets local. The Studio view opens a second local HTML page with the same runtime bootstrap. Test both navigation directions on the intended panel.
- For a live project, create a separate target. contracts/MotionLab.cce is an optional editable empty seed, excluded from the panel archive. Validate the seed in your Contract Editor version, define real commands and feedback with the processor developer, then generate both sides. No Contract Editor build or live mapping is claimed for this demo.
- For a new source asset, update tools/sources.cjs, the source package list in tools/package.py and the Git allowlist. For a new project name update the archive scripts, verifier and contract metadata together.

## AI-assisted development

The three CH5 skills distill reusable guidance from five FRED personas. They omit private project records, account-specific configuration and internal service requirements.

| Skill | Source personas | Starting prompt |
| --- | --- | --- |
| [CH5 project](../.agents/skills/ch5-project/SKILL.md) | Crestron CH5 Extended Developer and Crestron CH5 Native Developer | Use $ch5-project to add a simulated shade page with open, stop and close. Build and verify the archive without deploying it. |
| [CH5 signals](../.agents/skills/ch5-signals/SKILL.md) | Crestron CH5 Extended Developer and Crestron CH5 Native Developer | Use $ch5-signals to outline the lighting feedback contract and identify missing decisions before editing bindings. |
| [CH5 motion review](../.agents/skills/ch5-motion-review/SKILL.md) | Crestron UX Master, CH5 UI Motion and Graphics Optimizer, Panel Idle-State and Motion Designer | Use $ch5-motion-review to check touch targets, idle resource use and resume behavior at two panel sizes. |

The framework-specific personas describe different archive workflows. This standalone build follows the tested ch5-cli archive path in package.json. No Shell-template conversion is needed.
