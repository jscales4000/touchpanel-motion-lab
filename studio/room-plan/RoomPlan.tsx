// Gallery: the room studio package driven by the simulated room in ./model.
// The 400 ms simulation ticks only while running or a cut is pending, and never while hidden.
import {useEffect, useReducer, useState} from 'react';
import {RoomStudio, Icon, type RoomCommands} from '../components/room-plan';
import {initialRoom, roomReducer} from './model';

const demoLabels = {
  eyebrow: 'MOTION LAB / ROOM PLAN STUDIO',
  title: 'Room Plan Studio',
  badge: 'SIMULATED ROOM',
  autoStatus: 'Simulated camera switching',
  dialogNote: 'Demo settings apply immediately to the simulated room.',
  dialogFooter: 'SIMULATED · NO EQUIPMENT CONNECTED',
  micHelp: 'If the preferred camera is unavailable, the demo uses the first online camera. Gain affects the illustrative meter only.',
};

export default function RoomPlan() {
  const [s, dispatch] = useReducer(roomReducer, undefined, initialRoom);
  const [size, setSize] = useState<'small' | 'normal' | 'large' | 'xl'>('normal'), [hidden, setHidden] = useState(document.hidden), [expressive, setExpressive] = useState(true);
  const look = new URLSearchParams(location.search).get('look') === 'classic' ? 'classic' : 'signal';
  useEffect(() => { const change = () => setHidden(document.hidden); document.addEventListener('visibilitychange', change); return () => document.removeEventListener('visibilitychange', change); }, []);
  const ticking = s.running || s.pending !== null;
  useEffect(() => { if (hidden || !ticking) return; const timer = setInterval(() => dispatch({type: 'tick'}), 400); return () => clearInterval(timer); }, [hidden, ticking]);
  const commands: RoomCommands = {
    onLayout: id => dispatch({type: 'layout', id}),
    onAuto: () => dispatch({type: 'auto'}),
    onCamera: (id, patch) => dispatch({type: 'camera', id, patch}),
    onMic: (id, patch) => dispatch({type: 'mic', id, patch}),
    onDisplay: (id, patch) => dispatch({type: 'display', id, patch}),
    onTake: id => dispatch({type: 'take', id}),
    onSpeak: id => dispatch({type: 'speak', id}),
  };
  return <RoomStudio room={s} commands={commands} labels={demoLabels} look={look} defaultView={look === 'classic' ? 'plan' : 'spatial'} motion={expressive ? 'full' : 'calm'} textSize={size} running={s.running}
    sidebarStatus={s.running ? 'DEMO RUNNING' : 'DEMO PAUSED'}
    headerActions={<button className="rp-primary" onClick={() => dispatch({type: 'run'})}><Icon kind={s.running ? 'pause' : 'play'}/>{s.running ? 'Pause demo' : 'Run demo'}</button>}
    sidebarActions={<><button onClick={() => dispatch({type: 'next'})}>Next speaker →</button><button onClick={() => dispatch({type: 'speak', id: null})}>Room quiet</button></>}
    footer={<>
      <a href="./index.html">← Motion Lab</a>
      <label>Cameras<select aria-label="Camera count" value={s.cameraCount} onChange={e => dispatch({type: 'count', count: +e.target.value})}>{Array.from({length: 13}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
      <button aria-pressed={expressive} onClick={() => setExpressive(!expressive)}>Motion: {expressive ? 'Expressive' : 'Calm'}</button>
      <button onClick={() => dispatch({type: 'reset'})}>Reset room</button>
      <label className="rp-text-size">Text size<select aria-label="Text size" value={size} onChange={e => setSize(e.target.value as typeof size)}><option value="small">85%</option><option value="normal">100%</option><option value="large">115%</option><option value="xl">130%</option></select></label>
    </>}/>;
}
