// Demo adapter: a simulated automated room (400 ms ticks, scripted speakers, delayed
// cuts). The presentational package (src/components/room-plan) only displays RoomView and
// sends commands; this reducer is what answers them in the gallery. Not real VX integration.
import {defaultCameras, defaultDisplays, defaultLayouts as layouts, defaultMics, type Camera, type Display, type Mic, type Seat} from '../components/room-plan/geometry.ts';
import type {Program, RoomView} from '../components/room-plan/RoomStudio.tsx';
export {layouts};
export type LayoutId = string;
export type Pending = Program & {ticks:number};
export type RoomState = RoomView & {running:boolean;tick:number;pending:Pending|null;hold:number};
export function initialRoom():RoomState{
 return {layoutId:'split',cameraCount:13,cameras:defaultCameras.map(c=>({...c})),mics:defaultMics.map(m=>({...m})),displays:defaultDisplays.map(d=>({...d})),running:false,auto:true,tick:0,activeMic:null,speakerSeat:null,levels:[0,0,0,0],program:{cameraId:13,micId:null,seatId:null,title:'Room overview'},pending:null,hold:0,events:['Simulation ready · room overview']};
}
export function visibleCameras(s:RoomState){return s.cameras.filter(c=>c.id<=s.cameraCount);}
function availableCamera(s:RoomState,id:number){return s.cameras.find(c=>c.id===id&&c.id<=s.cameraCount&&c.online);}
function overview(s:RoomState):Program{const c=availableCamera(s,13)||visibleCameras(s).find(c=>c.online);return {cameraId:c?.id??null,micId:null,seatId:null,title:c?'Room overview':'No camera available'};}
function log(s:RoomState,message:string){return {...s,events:[message,...s.events].slice(0,5)};}
export function speakerFor(s:RoomState,mic:Mic):Seat{
 const seats=layouts.find(l=>l.id===s.layoutId)!.seats;
 // Keep virtual-speaker highlights clear of ceiling-device touch targets.
 const clear=seats.filter(seat=>s.mics.every(m=>Math.hypot(seat.x-m.x,seat.y-m.y)>=65));
 return [...(clear.length?clear:seats)].sort((a,b)=>Math.hypot(a.x-mic.x,a.y-mic.y)-Math.hypot(b.x-mic.x,b.y-mic.y))[0];
}
function setSpeaker(s:RoomState,id:number|null):RoomState{
 const mic=s.mics.find(m=>m.id===id&&m.online&&!m.muted);
 const seat=mic?speakerFor(s,mic):null;
 let n={...s,activeMic:mic?.id??null,speakerSeat:seat?.id??null};
 if(!s.auto)return n;
 const camera=mic?(availableCamera(s,mic.cameraId)||visibleCameras(s).find(c=>c.online)):null;
 const next:Program=mic?{cameraId:camera?.id??null,micId:mic.id,seatId:seat?.id??null,title:camera?`${mic.name} · ${seat?.id}`:'No camera available'}:overview(s);
 if(next.cameraId===s.program.cameraId&&next.micId===s.program.micId&&next.seatId===s.program.seatId)return {...n,pending:null};
 return log({...n,pending:{...next,ticks:2}},mic?`M${mic.id} detected · preparing ${camera?`C${String(camera.id).padStart(2,'0')}`:'no camera'}`:'Room quiet · returning to overview');
}
function reconcile(s:RoomState):RoomState{
 let n=s;
 if(n.activeMic!==null&&!n.mics.some(m=>m.id===n.activeMic&&m.online&&!m.muted))n={...n,activeMic:null,speakerSeat:null,levels:[0,0,0,0]};
 if(n.program.cameraId!==null&&!availableCamera(n,n.program.cameraId))n=log({...n,program:overview(n),pending:null},'Program camera unavailable · fallback overview');
 // Device changes invalidate queued shots; reassess only using current state.
 n={...n,pending:null};
 if(n.auto)n=setSpeaker(n,n.activeMic);
 return n;
}
export type Action = {type:'tick'}|{type:'layout';id:LayoutId}|{type:'run'}|{type:'auto'}|{type:'speak';id:number|null}|{type:'next'}|{type:'count';count:number}|{type:'camera';id:number;patch:Partial<Pick<Camera,'name'|'online'|'framing'>>}|{type:'mic';id:number;patch:Partial<Pick<Mic,'name'|'muted'|'online'|'gain'|'cameraId'>>}|{type:'display';id:number;patch:Partial<Pick<Display,'power'|'source'>>}|{type:'take';id:number}|{type:'reset'};
export function roomReducer(s:RoomState,a:Action):RoomState{
 switch(a.type){
 case 'reset':return initialRoom();
 case 'layout':return log({...s,layoutId:a.id,tick:0,activeMic:null,speakerSeat:null,program:overview(s),pending:null,hold:0,levels:[0,0,0,0]},`${layouts.find(l=>l.id===a.id)!.name} layout selected`);
 case 'run':return {...s,running:!s.running,pending:null,activeMic:null,speakerSeat:null,levels:[0,0,0,0],hold:0,tick:0};
 case 'auto':return log({...s,auto:!s.auto,pending:null,program:s.auto?s.program:overview(s),activeMic:null,speakerSeat:null,tick:0,hold:0},s.auto?'Manual control · program held':'Auto switching enabled · overview');
 case 'count':return reconcile({...s,cameraCount:Math.max(1,Math.min(13,a.count))});
 case 'camera':return reconcile({...s,cameras:s.cameras.map(c=>c.id===a.id?{...c,...a.patch}:c)});
 case 'mic':return reconcile({...s,mics:s.mics.map(m=>m.id===a.id?{...m,...a.patch}:m)});
 case 'display':return {...s,displays:s.displays.map(d=>d.id===a.id?{...d,...a.patch}:d)};
 case 'take':{const c=availableCamera(s,a.id);return c?log({...s,auto:false,pending:null,program:{cameraId:c.id,micId:null,seatId:null,title:`Manual · ${c.framing.toLowerCase()} shot`}},`C${String(c.id).padStart(2,'0')} taken to program · manual`):s;}
 case 'speak':return {...setSpeaker(s,a.id),hold:14};
 case 'next':{const enabled=s.mics.filter(m=>m.online&&!m.muted);if(!enabled.length)return setSpeaker(s,null);const i=enabled.findIndex(m=>m.id===s.activeMic);return {...setSpeaker(s,enabled[(i+1)%enabled.length].id),hold:14};}
 case 'tick':{
   let n={...s};
   if(n.pending){const p=n.pending;if(p.ticks<=1)n=log({...n,program:{cameraId:p.cameraId,micId:p.micId,seatId:p.seatId,title:p.title},pending:null},p.cameraId?`C${String(p.cameraId).padStart(2,'0')} on program · ${p.title}`:'Program unavailable');else n={...n,pending:{...p,ticks:p.ticks-1}};}
   if(!n.running)return n;
   if(n.hold>0)n={...n,hold:n.hold-1};else if(n.tick%12===0){const sequence=[1,2,3,4,null];n=setSpeaker(n,sequence[Math.floor(n.tick/12)%sequence.length]);}
   n={...n,tick:n.tick+1,levels:n.mics.map((m,i)=>!m.online||m.muted?0:Math.max(0,Math.min(1,(m.id===n.activeMic? .63+.18*Math.sin(n.tick*1.7+i):.03)+m.gain/100)))};
   return n;
 }
 }
}
