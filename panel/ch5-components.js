// Standalone visual lab. No Shell template, remote panel or equipment subscriptions.
(function(){
  function notify(){
    const warning=document.getElementById('panel-error');
    if(warning) warning.hidden=false;
  }
  window.addEventListener('error',notify);
  window.addEventListener('unhandledrejection',notify);
  const lib=window.CrComLib;
  if(!lib){
    document.addEventListener('DOMContentLoaded',notify);
    return;
  }
  for(const type of ['Boolean','Integer','String','Object']){
    const name='bridgeReceive'+type+'FromNative';
    if(typeof lib[name]==='function' && typeof window[name]!=='function') window[name]=lib[name];
  }
  document.documentElement.classList.add('panel');
})();
