# Touchpanel Motion Lab

Build an AV touchscreen that stays responsive when the graphics get expensive. This starter pairs a working room-lighting control with a reproducible rendering experiment, field notes and five portable AI skills.

**On a Crestron touch screen**, use the [ready-to-load MotionLab.ch5z](panel/MotionLab.ch5z) and [installation guide](docs/ch5.md). The project includes the glass lighting switch, four AV level meters and the renderer test. All equipment feedback is simulated.

**Open [web/index.html](web/index.html) in a browser from the extracted folder.** Everything runs locally. No account, server, package installation, controller or network connection is needed. Use a current browser with WebGL 2 for the experiment. The room control also works with a CSS fallback.

## Your first five minutes

1. Tap the glass. Change the brightness and color. Switch the simulated link to **Slow** and reverse a command. Use **Offline** to see the last confirmed state survive a timeout.
2. Try **Level meters**. Tap Ribbon, Ladder, Halo or Needle to enlarge it. Switch between live simulation, mute and disconnection.
3. Open **Benchmark**. Switch the preview between analytical glass and ray marching. Check the same material at 100%, 75% and 50% linear pixel scale.
4. Choose **A/A noise check**, run it, then save the JSON. Repeat with **A/B comparison** at the same scale. Each short test takes about 48 seconds. Leave the preview visible.
5. Compare the exports with [the protocol](docs/protocol.md). The first desktop run produced the same median p95 scheduling interval for both methods. Panel results remain open.
6. Follow [Build a GUI](docs/gui.md) to make the control your own. Start with simulated feedback before connecting any equipment.

## Start a development session

Give an assistant the entire extracted folder, including hidden files. [AGENTS.md](AGENTS.md) provides the project context. The five skills are ordinary Markdown with optional Codex metadata. They work as instructions in another editor too. For tools that require explicit selection, open the linked files.

| Goal | Skill | Example request |
| --- | --- | --- |
| Package a panel | [ch5-project](.agents/skills/ch5-project/SKILL.md) | Use $ch5-project to adapt and rebuild the touchscreen application. |
| Plan processor feedback | [ch5-signals](.agents/skills/ch5-signals/SKILL.md) | Use $ch5-signals to plan a qualified lighting contract. |
| Review a panel | [ch5-motion-review](.agents/skills/ch5-motion-review/SKILL.md) | Use $ch5-motion-review to assess standby, reduced motion and touch behavior. |
| New GUI | [touchpanel-gui](.agents/skills/touchpanel-gui/SKILL.md) | Use $touchpanel-gui to add three lighting scenes with pending, confirmed and offline feedback. Keep the existing renderer test intact. |
| Performance work | [motion-benchmark](.agents/skills/motion-benchmark/SKILL.md) | Use $motion-benchmark to compare these two JSON exports. Check for invalid windows and explain what still needs physical testing. |

Read [Field findings](docs/findings.md) for earlier TS-770 measurements, [Glass study](docs/glass.md) for the new experiment, and [Sharing](docs/sharing.md) for distributing a clean copy.

## Developer checks

With Node.js 20 or later, run from this folder.

```sh
node --test tests/lab.cjs
node tools/compare.cjs glass-aa.json glass-ab.json
```

The second command expects the two exported files in the working directory. You can pass other paths. For optional browser regression checks, make `playwright-core` available to Node, install Chrome with WebGL 2 support, then run `node tests/browser.cjs`. The browser test reads local files. The browser preview runs without an install. See [CH5 build and test commands](docs/ch5.md) for the complete project.

## Scope

This is an original browser starter with a simulated transport. Live processor bindings, licensed templates, deployment tools and private measurements are outside the distribution. Keep local deployment configuration and test footage separate. See [usage](USAGE.md) for reuse.
