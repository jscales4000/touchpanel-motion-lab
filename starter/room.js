// Deliberately simulated. Replace with an authorized equipment adapter for live work.
const byId=id=>document.getElementById(id);
let lastRequest;
const room=createControl((confirmed,pending,message)=>{
  lastRequest=pending||confirmed;
  byId('power').setAttribute('aria-pressed',String(confirmed.on));
  byId('state').textContent=confirmed.on?'On':'Off';
  byId('level').value=lastRequest.level;
  byId('value').textContent=lastRequest.level+'%';
  byId('status').textContent=message.startsWith('Commands wait')?'Choose a scene or adjust brightness.':message;
},(request,respond)=>setTimeout(()=>respond(request),180));
byId('power').onclick=()=>room.request({on:!lastRequest.on});
byId('level').oninput=e=>room.request({level:Number(e.target.value),on:true});
for(const button of document.querySelectorAll('[data-level]')){
  button.onclick=()=>room.request({level:Number(button.dataset.level),on:true});
}
