/* Swap the simulated transport for a processor adapter. Only feedback can
   commit a new state. A timed-out request must never confirm a newer one. */
function createControl(display, transport, timeoutMs=2500){
  let confirmed={on:true, level:75, tone:1};
  let pending=null, token=0, timer;
  function publish(message){display({...confirmed},pending&&{...pending},message);}
  function cancel(reason){
    token++;
    clearTimeout(timer);
    pending=null;
    publish(reason);
  }
  function request(delta){
    const id=++token;
    clearTimeout(timer);
    pending={...(pending||confirmed),...delta};
    publish('Waiting for feedback…');
    timer=setTimeout(()=>cancel('No response. Last confirmed settings restored.'),timeoutMs);
    transport({...pending},reply=>{
      if(id!==token) return;
      if(!reply || typeof reply.on!=='boolean'|| !Number.isInteger(reply.level)||
         reply.level<1 || reply.level>100 || ![0,1,2].includes(reply.tone)){
        cancel('Invalid feedback. Check the connection.');
        return;
      }
      confirmed={on:reply.on,level:reply.level,tone:reply.tone};
      cancel('Settings confirmed.');
    });
  }
  publish('Commands wait for confirmation. Try a slow or offline connection.');
  return {request,cancel};
}
if(typeof module!=='undefined') module.exports=createControl;
