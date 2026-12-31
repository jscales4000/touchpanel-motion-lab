// Presentational room studio: seating plan, device overlay, program monitor and device
// settings. Everything shown comes from the host's RoomView; every change is a command.
// No timers, no switching logic and no equipment I/O live here.
import {useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode} from 'react';
import {defaultLayouts, type Camera, type Display, type Layout, type Mic, type Point} from './geometry';
import {roomSpring} from './motion';

/** What is on program (or being prepared): camera, the mic that triggered it, the framed seat. */
export type Program = {cameraId: number | null; micId: number | null; seatId: string | null; title: string};
/** The room as the host reports it. Cameras with id > cameraCount are not installed. */
export type RoomView = {
  layoutId: string;
  cameras: Camera[];
  cameraCount: number;
  mics: Mic[];
  displays: Display[];
  /** true: switching follows the microphones; false: manual camera control. */
  auto: boolean;
  activeMic: number | null;
  speakerSeat: string | null;
  /** Mic meter levels 0–1, in mics order. */
  levels: number[];
  program: Program;
  /** A shot being prepared while the current program holds. */
  pending: Program | null;
  /** Newest first; the first entry is shown as the latest event. */
  events: string[];
};
export type DeviceRef = {kind: 'camera' | 'mic' | 'display'; id: number};
type Patch<T, K extends keyof T> = Partial<Pick<T, K>>;
/** Requests from the studio to the host. The host applies them and passes back a new RoomView. */
export type RoomCommands = {
  onLayout: (id: string) => void;
  onCamera: (id: number, patch: Patch<Camera, 'name' | 'online' | 'framing'>) => void;
  onMic: (id: number, patch: Patch<Mic, 'name' | 'muted' | 'online' | 'gain' | 'cameraId'>) => void;
  onDisplay: (id: number, patch: Patch<Display, 'power' | 'source'>) => void;
  /** Manual take of a camera to program. */
  onTake: (cameraId: number) => void;
  /** Toggle automatic switching. Omit to hide the Auto switch button. */
  onAuto?: () => void;
  /** Simulation only: pretend speech at a mic. Omit to hide "Simulate speech". */
  onSpeak?: (micId: number | null) => void;
};
/** Wording that depends on what the host is (a simulation, a real room). */
export type StudioLabels = {eyebrow: string; title: string; badge: string; autoStatus: string; dialogNote: string; dialogFooter: string; micHelp: string};
export const defaultLabels: StudioLabels = {
  eyebrow: 'LIVE ROOM STUDIO',
  title: 'Room',
  badge: '',
  autoStatus: 'Automatic switching',
  dialogNote: 'Settings apply immediately.',
  dialogFooter: '',
  micHelp: 'If the preferred camera is unavailable, switching uses the first online camera.',
};

export const deviceCode = (prefix: string, id: number) => `${prefix}${String(id).padStart(2, '0')}`;
const spreads = {Wide: 115, Medium: 65, Tight: 35};
const visible = (room: RoomView) => room.cameras.filter(c => c.id <= room.cameraCount);

export function Icon({kind}: {kind: 'camera' | 'mic' | 'display' | 'play' | 'pause' | 'close' | 'settings'}) {
  const shapes = {
    camera: <><rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 6-4v12l-6-4"/></>,
    mic: <><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></>,
    display: <><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></>,
    play: <path d="m7 3 14 9-14 9z"/>,
    pause: <><path d="M8 4v16M16 4v16"/></>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    settings: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[kind]}</svg>;
}

/** Fixed table and seat slots (the most any layout needs), so a layout change moves the same
 *  elements and CSS transitions morph one arrangement into the next. Unused slots fade out. */
export function Seating({layout, slots, activeSeat, mini = false}: {layout: Layout; slots: {tables: number; seats: number}; activeSeat?: string | null; mini?: boolean}) {
  return <g className={mini ? 'rp-mini-seating' : 'rp-seating'}>
    {Array.from({length: slots.tables}, (_, i) => {
      const t = layout.tables[i], p = t ?? layout.tables[0];
      const style = {x: p.x, y: p.y, width: p.w, height: p.h, opacity: t ? 1 : 0} as CSSProperties;
      return <g key={`t${i}`}><rect className="rp-table-depth" style={{...style, y: p.y + 7}} rx={p.radius ?? 5}/><rect className="rp-table" style={style} rx={p.radius ?? 5}/></g>;
    })}
    {Array.from({length: slots.seats}, (_, i) => {
      const s = layout.seats[i], p = s ?? layout.seats[0];
      return <g key={`seat-${i}`} data-seat={s?.id} className={`rp-seat ${s && activeSeat === s.id ? 'rp-seat-active' : ''}`} style={{transform: `translate(${p.x}px, ${p.y}px) rotate(${p.angle}deg) scale(${s ? 1 : .6})`, opacity: s ? 1 : 0, '--rp-seat-order': i} as CSSProperties}>
        <rect className="rp-chair-depth" x="-14" y="-9" width="28" height="26" rx="7"/><rect className="rp-chair" x="-14" y="-13" width="28" height="26" rx="7"/><path className="rp-chair-back" d="M-12 10v5h24v-5"/><circle className="rp-student" cy="-1" r="7"/>
      </g>;
    })}
  </g>;
}

export const seatSlots = (layouts: Layout[]) => ({tables: Math.max(...layouts.map(l => l.tables.length)), seats: Math.max(...layouts.map(l => l.seats.length))});

function Cone({origin, target, preparing, spread = 65}: {origin: Point; target: Point; preparing?: boolean; spread?: number}) {
  const dx = target.x - origin.x, dy = target.y - origin.y, len = Math.hypot(dx, dy) || 1;
  return <g key={`${origin.x}-${origin.y}-${target.x}-${target.y}`} className={preparing ? 'rp-shot-cone rp-shot-preparing' : 'rp-shot-cone'}>
    <path className={preparing ? 'rp-cone rp-preparing' : 'rp-cone'} d={`M${origin.x} ${origin.y} L${target.x - dy / len * spread} ${target.y + dx / len * spread} Q${target.x + dx / len * 40} ${target.y + dy / len * 40} ${target.x + dy / len * spread} ${target.y - dx / len * spread} Z`}/>
    <path className="rp-shot-trace" pathLength="100" d={`M${origin.x} ${origin.y}L${target.x} ${target.y}`}/>
  </g>;
}

function DeviceButton({device, p, children, onOpen, status, label}: {device: DeviceRef; p: Point; children: ReactNode; onOpen: (d: DeviceRef) => void; status: string; label: string}) {
  return <button type="button" className={`rp-device rp-device-${device.kind} ${status}`} style={{left: `${p.x / 9.6}%`, top: `${p.y / 6}%`}} aria-label={label} title={label} onClick={() => onOpen(device)} data-device={`${device.kind}-${device.id}`}>
    <span className="rp-device-aura" aria-hidden="true"/><Icon kind={device.kind}/><span>{children}</span>
  </button>;
}

/** The 960 x 600 schematic floor with seating, shot cones, the speaking seat and an HTML
 *  overlay of device buttons (percent-positioned so they stay aligned at any size). */
export function FloorPlan({room: s, onOpen, coverage = false, layouts = defaultLayouts}: {room: RoomView; onOpen: (d: DeviceRef) => void; coverage?: boolean; layouts?: Layout[]}) {
  const layout = layouts.find(l => l.id === s.layoutId)!;
  const cam = s.cameras.find(c => c.id === s.program.cameraId);
  const prep = s.cameras.find(c => c.id === s.pending?.cameraId);
  const target = layout.seats.find(seat => seat.id === s.program.seatId) ?? {x: 480, y: 300};
  const nextTarget = layout.seats.find(seat => seat.id === s.pending?.seatId) ?? {x: 480, y: 300};
  const speaker = layout.seats.find(seat => seat.id === s.speakerSeat);
  const mic = s.mics.find(m => m.id === s.activeMic);
  return <div className="rp-map-scroll"><div className="rp-map" data-layout={s.layoutId}>
    <svg className="rp-floor" viewBox="0 0 960 600" role="img" aria-label={`${layout.name}, ${layout.seats.length} student seats, podium at the front right. Device controls overlay the plan.`}>
      <defs><pattern id="rp-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="currentColor" strokeWidth=".5"/></pattern><linearGradient id="rp-floor-gradient" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#15313e"/><stop offset="1" stopColor="#0b1825"/></linearGradient></defs>
      <path className="rp-slab-depth" d="M76 75v475h808V75L76 75Z"/>
      <rect className="rp-floor-fill" x="76" y="65" width="808" height="475" rx="10"/><rect x="76" y="65" width="808" height="475" rx="10" fill="url(#rp-grid)" className="rp-floor-grid"/>
      <path className="rp-wall" d="M160 540H76V65h808v475H225"/><path className="rp-door" d="M160 540v-65a65 65 0 0 1 65 65"/>
      <text className="rp-front-label" x="480" y="135" textAnchor="middle">FRONT OF ROOM</text>
      <g className="rp-podium"><rect x="746" y="108" width="65" height="45" rx="6"/><rect x="760" y="116" width="35" height="14" rx="2"/><text x="778" y="170" textAnchor="middle">PODIUM</text></g>
      {coverage && s.mics.map(m => <ellipse key={m.id} className="rp-coverage" cx={m.x} cy={m.y} rx="165" ry="100"/>)}
      {cam && <Cone origin={cam} target={target} spread={spreads[cam.framing]}/>}{prep && <Cone origin={prep} target={nextTarget} spread={spreads[prep.framing]} preparing/>}
      <Seating layout={layout} slots={seatSlots(layouts)} activeSeat={s.speakerSeat}/>
      {mic && speaker && <g key={`${mic.id}-${speaker.id}`}>
        <path className="rp-mic-beam" pathLength="100" d={`M${mic.x} ${mic.y}Q${mic.x} ${speaker.y} ${speaker.x} ${speaker.y}`}/>
        <circle className="rp-speaker-wave" cx={speaker.x} cy={speaker.y} r="23"/><circle className="rp-speaker-wave rp-wave-second" cx={speaker.x} cy={speaker.y} r="23"/><circle className="rp-speaker-ring" cx={speaker.x} cy={speaker.y} r="23"/>
        <text className="rp-speaker-label" x={speaker.x} y={speaker.y + 36} textAnchor="middle">{speaker.id} SPEAKING</text>
      </g>}
      <text className="rp-floor-note" x="850" y="516" textAnchor="end">SCHEMATIC · NOT TO SCALE</text>
    </svg>
    {visible(s).map(c => <DeviceButton key={`c${c.id}`} device={{kind: 'camera', id: c.id}} p={c} onOpen={onOpen} status={!c.online ? 'rp-offline' : s.program.cameraId === c.id ? 'rp-on-air' : s.pending?.cameraId === c.id ? 'rp-queued' : ''} label={`${deviceCode('C', c.id)} ${c.name} settings${s.program.cameraId === c.id ? ', on program' : ''}`}>{deviceCode('C', c.id)}</DeviceButton>)}
    {s.mics.map(m => <DeviceButton key={`m${m.id}`} device={{kind: 'mic', id: m.id}} p={m} onOpen={onOpen} status={!m.online ? 'rp-offline' : m.muted ? 'rp-muted' : s.activeMic === m.id ? 'rp-speaking' : ''} label={`${deviceCode('M', m.id)} ${m.name} microphone settings${m.muted ? ', muted' : ''}`}>{deviceCode('M', m.id)}</DeviceButton>)}
    {s.displays.map(d => <DeviceButton key={`d${d.id}`} device={{kind: 'display', id: d.id}} p={d} onOpen={onOpen} status={d.power ? '' : 'rp-offline'} label={`${deviceCode('D', d.id)} ${d.name} settings, ${d.power ? d.source : 'off'}`}>{deviceCode('D', d.id)}<small>{d.power ? d.source === 'Program' ? (s.program.cameraId ? deviceCode('C', s.program.cameraId) : 'NO SIGNAL') : d.source : 'OFF'}</small></DeviceButton>)}
  </div></div>;
}

/** Illustrated program output (no live video). The shot art remounts on every cut to replay
 *  the cut animation. */
export function ProgramMonitor({room: s}: {room: RoomView}) {
  const camera = s.cameras.find(c => c.id === s.program.cameraId), wide = s.program.title === 'Room overview' || camera?.framing === 'Wide';
  return <div className="rp-monitor" data-program-camera={s.program.cameraId ?? 'none'}>
    <div className="rp-monitor-top"><span><i/>{s.program.cameraId ? 'PROGRAM' : 'NO SIGNAL'}</span><b>{camera ? deviceCode('C', camera.id) : '—'}</b></div>
    <div key={`${s.program.cameraId}-${s.program.seatId}`} className={`rp-shot-art ${wide ? 'rp-shot-wide' : ''}`} aria-hidden="true">
      <div className="rp-shot-wall"/>{[0, 1, 2].map(i => <div className={`rp-person rp-person-${i}`} key={i}><i/><b/></div>)}<div className="rp-shot-desk"/><div className="rp-viewfinder"/><div className="rp-cut-sweep"/>
    </div>
    <div className="rp-monitor-caption"><strong>{s.program.title}</strong><span>{camera ? `${camera.name} · ${camera.framing}` : 'Enable a camera to restore output'}</span><small>SHOT ILLUSTRATION · NO LIVE VIDEO</small></div>
  </div>;
}

/** Modal settings for one device. Escape, Done or a backdrop tap closes it; focus returns to
 *  the control that opened it. */
export function DeviceSettings({device, room: s, commands, labels: given, onClose}: {device: DeviceRef; room: RoomView; commands: RoomCommands; labels?: Partial<StudioLabels>; onClose: () => void}) {
  const labels = {...defaultLabels, ...given};
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; ref.current?.showModal(); return () => { previous?.focus(); }; }, []);
  const c = device.kind === 'camera' ? s.cameras.find(c => c.id === device.id) : undefined;
  const m = device.kind === 'mic' ? s.mics.find(m => m.id === device.id) : undefined;
  const d = device.kind === 'display' ? s.displays.find(d => d.id === device.id) : undefined;
  const title = c?.name ?? m?.name ?? d?.name ?? 'Device';
  const programCode = s.program.cameraId ? deviceCode('C', s.program.cameraId) : null;
  return <dialog ref={ref} className="rp-dialog" aria-labelledby="rp-device-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}><div className="rp-dialog-inner">
    <header><div><span className="rp-eyebrow">{device.kind.toUpperCase()} / {deviceCode(device.kind === 'camera' ? 'C' : device.kind === 'mic' ? 'M' : 'D', device.id)}</span><h2 id="rp-device-title">{title}</h2></div><button className="rp-icon-button" aria-label="Close device settings" onClick={onClose} autoFocus><Icon kind="close"/></button></header>
    <p className="rp-dialog-note">{labels.dialogNote}</p>
    {c && <>
      <div className="rp-device-summary"><Icon kind="camera"/><div><strong>{s.program.cameraId === c.id ? 'Currently on program' : c.online ? 'Ready to frame' : 'Camera offline'}</strong><span>{c.framing} framing · position {c.x}, {c.y}</span></div></div>
      <label>Camera name<input value={c.name} maxLength={32} onChange={e => commands.onCamera(c.id, {name: e.target.value})}/></label>
      <div className="rp-setting-row"><span>Camera connection</span><button aria-pressed={c.online} onClick={() => commands.onCamera(c.id, {online: !c.online})}>{c.online ? 'Online' : 'Offline'}</button></div>
      <label>Framing<select value={c.framing} onChange={e => commands.onCamera(c.id, {framing: e.target.value as typeof c.framing})}>{['Wide', 'Medium', 'Tight'].map(x => <option key={x}>{x}</option>)}</select></label>
      <button className="rp-primary rp-wide-button" disabled={!c.online} onClick={() => commands.onTake(c.id)}>Take {deviceCode('C', c.id)} to program</button>
      <p className="rp-help">Taking a camera selects manual mode. Use Auto switch to return to microphone-driven shots.</p>
    </>}
    {m && <>
      <div className="rp-device-summary"><Icon kind="mic"/><div><strong>{!m.online ? 'Microphone offline' : m.muted ? 'Microphone muted' : s.activeMic === m.id ? 'Speech detected' : 'Listening'}</strong><span>Ceiling microphone · speaker position follows layout</span></div></div>
      <div className="rp-setting-row"><span>Microphone connection</span><button aria-pressed={m.online} onClick={() => commands.onMic(m.id, {online: !m.online})}>{m.online ? 'Online' : 'Offline'}</button></div>
      <div className="rp-setting-row"><span>Microphone mute</span><button aria-pressed={m.muted} onClick={() => commands.onMic(m.id, {muted: !m.muted})}>{m.muted ? 'Muted' : 'Unmuted'}</button></div>
      <label>Input gain · {m.gain > 0 ? '+' : ''}{m.gain} dB<input type="range" min="-12" max="12" value={m.gain} onChange={e => commands.onMic(m.id, {gain: +e.target.value})}/></label>
      <label>Preferred camera<select value={m.cameraId} onChange={e => commands.onMic(m.id, {cameraId: +e.target.value})}>{s.cameras.map(c => <option key={c.id} value={c.id}>{deviceCode('C', c.id)} · {c.name}{c.id > s.cameraCount ? ' (not installed)' : !c.online ? ' (offline)' : ''}</option>)}</select></label>
      {commands.onSpeak && <button className="rp-primary rp-wide-button" disabled={m.muted || !m.online} onClick={() => commands.onSpeak!(m.id)}>Simulate speech at {deviceCode('M', m.id)}</button>}
      <p className="rp-help">{labels.micHelp}</p>
    </>}
    {d && <>
      <div className="rp-device-summary"><Icon kind="display"/><div><strong>{d.power ? 'Display on' : 'Display off'}</strong><span>{d.source === 'Program' ? `Program · ${programCode ?? 'no signal'}` : d.source}</span></div></div>
      <div className="rp-setting-row"><span>Display power</span><button aria-pressed={d.power} onClick={() => commands.onDisplay(d.id, {power: !d.power})}>{d.power ? 'On' : 'Off'}</button></div>
      <label>Display source<select value={d.source} onChange={e => commands.onDisplay(d.id, {source: e.target.value as typeof d.source})}>{['Program', 'Laptop', 'Room overview'].map(x => <option key={x}>{x}</option>)}</select></label>
      <div className="rp-display-preview"><Icon kind="display"/><strong>{d.power ? d.source === 'Program' ? (programCode ? `${programCode} · ${s.program.title}` : 'No camera signal') : d.source : 'Display powered off'}</strong></div>
      <p className="rp-help">Program follows camera switching automatically. Laptop and room overview stay on their selected source.</p>
    </>}
    <footer><span>{labels.dialogFooter}</span><button onClick={onClose}>Done</button></footer>
  </div></dialog>;
}

function LayoutPreview({layout, slots}: {layout: Layout; slots: {tables: number; seats: number}}) {
  return <svg viewBox="130 150 700 360" aria-hidden="true"><Seating layout={layout} slots={slots} mini/></svg>;
}

const subscribeVisibility = (change: () => void) => { document.addEventListener('visibilitychange', change); return () => document.removeEventListener('visibilitychange', change); };

export type StudioProps = {
  room: RoomView;
  commands: RoomCommands;
  layouts?: Layout[];
  labels?: Partial<StudioLabels>;
  /** full: spring seating morphs, shot and speech motion. calm: state changes without movement. */
  motion?: 'full' | 'calm';
  look?: 'signal' | 'classic';
  /** Initial plan presentation; the user can switch with the view button. */
  defaultView?: 'spatial' | 'plan';
  textSize?: 'small' | 'normal' | 'large' | 'xl';
  /** Exposed as data-running for host styling (e.g. a running simulation). */
  running?: boolean;
  /** Right-hand text in the sidebar heading. */
  sidebarStatus?: string;
  headerActions?: ReactNode;
  sidebarActions?: ReactNode;
  footer?: ReactNode;
};

/** The whole studio screen: header, layout picker, floor plan, program monitor, mic activity,
 *  latest event and device settings. Full-screen: .rp-app is position: fixed; inset: 0. */
export function RoomStudio({room: s, commands, layouts = defaultLayouts, labels: given, motion = 'full', look = 'signal', defaultView = 'spatial', textSize = 'normal', running = false, sidebarStatus = '', headerActions, sidebarActions, footer}: StudioProps) {
  const labels = {...defaultLabels, ...given};
  const [selected, setSelected] = useState<DeviceRef | null>(null), [coverage, setCoverage] = useState(false), [spatial, setSpatial] = useState(defaultView === 'spatial');
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden);
  const layout = layouts.find(l => l.id === s.layoutId)!, slots = seatSlots(layouts);
  const mic = s.mics.find(m => m.id === s.activeMic);
  return <main className="rp-app" data-look={look} data-view={spatial ? 'spatial' : 'plan'} data-motion={motion} data-running={running} data-text-size={textSize} data-hidden={hidden} style={{'--rp-spring': roomSpring, '--rp-tab': layouts.findIndex(l => l.id === s.layoutId)} as CSSProperties}>
    <header className="rp-header">
      <div className="rp-brand"><span className="rp-brand-mark">R<span>↗</span></span><div><span className="rp-eyebrow">{labels.eyebrow}</span><h1>{labels.title}</h1></div></div>
      {labels.badge && <span className="rp-demo-pill">{labels.badge}</span>}
      <div className="rp-header-actions">{commands.onAuto && <button className={s.auto ? 'rp-auto-active' : ''} aria-pressed={s.auto} onClick={commands.onAuto}>Auto switch <span>{s.auto ? 'On' : 'Off'}</span></button>}{headerActions}</div>
    </header>
    <nav className="rp-layouts" aria-label="Seating arrangements"><span className="rp-layout-glider" aria-hidden="true"/>{layouts.map(l => <button key={l.id} aria-pressed={s.layoutId === l.id} onClick={() => commands.onLayout(l.id)}><LayoutPreview layout={l} slots={slots}/><span><strong>{l.name}</strong><small>{l.seats.length} seats</small></span></button>)}</nav>
    <div className="rp-workspace">
      <section className="rp-plan-panel" aria-label="Interactive room layout">
        <div className="rp-plan-heading"><div><span className="rp-eyebrow">01 / ROOM STAGE</span><h2>{layout.name}<span>{layout.detail}</span></h2></div><div className="rp-plan-tools"><button aria-pressed={spatial} onClick={() => setSpatial(!spatial)}>{spatial ? 'Spatial view' : 'Plan view'} <span>↗</span></button><label className="rp-coverage-toggle"><input type="checkbox" checked={coverage} onChange={e => setCoverage(e.target.checked)}/> Mic zones</label></div></div>
        <FloorPlan room={s} onOpen={setSelected} coverage={coverage} layouts={layouts}/>
        <div className="rp-plan-legend"><span><i className="rp-legend-program"/>Program camera</span><span><i className="rp-legend-prepare"/>Preparing shot</span><span><i className="rp-legend-speech"/>Speech detected</span><span className="rp-tap-hint">Tap any device for settings</span></div>
      </section>
      <aside className="rp-sidebar">
        <div className="rp-sidebar-heading"><span className="rp-eyebrow">02 / LIVE ROOM</span><span>{sidebarStatus}</span></div>
        <ProgramMonitor room={s}/>
        <div className="rp-switch-status" role="status">{s.pending ? <><i className="rp-amber-dot"/>Preparing {s.pending.cameraId ? deviceCode('C', s.pending.cameraId) : 'fallback'} · holding program</> : <><i/>{s.auto ? labels.autoStatus : 'Manual camera control'}</>}</div>
        <div className="rp-mics-heading"><strong>Microphone activity</strong><span>{mic ? deviceCode('M', mic.id) : 'ROOM QUIET'}</span></div>
        <div className="rp-mic-list">{s.mics.map((m, i) => <button key={m.id} className={s.activeMic === m.id ? 'rp-mic-active' : ''} onClick={() => setSelected({kind: 'mic', id: m.id})} aria-label={`${deviceCode('M', m.id)} ${m.name} microphone controls`}><span className="rp-mic-id">{deviceCode('M', m.id)}</span><div><strong>{m.name}</strong><span className="rp-meter"><i style={{transform: `scaleX(${s.levels[i]})`} as CSSProperties}/></span></div><small>{!m.online ? 'OFFLINE' : m.muted ? 'MUTED' : s.activeMic === m.id ? 'SPEAKING' : 'IDLE'}</small></button>)}</div>
        {sidebarActions && <div className="rp-sim-actions">{sidebarActions}</div>}
        <div className="rp-event"><span className="rp-eyebrow">LATEST EVENT</span><p>{s.events[0]}</p></div>
      </aside>
    </div>
    {footer && <footer className="rp-footer">{footer}</footer>}
    {selected && <DeviceSettings device={selected} room={s} commands={commands} labels={labels} onClose={() => setSelected(null)}/>}
  </main>;
}
