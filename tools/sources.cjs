const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>{
  const bytes=fs.readFileSync(path.join(root,file));
  return file.startsWith('node_modules/')?bytes:Buffer.from(bytes.toString().replace(/\r\n/g,'\n'));
};
const webFiles=['index.html','app.js','control.js','metrics.js','glass.js','style.css','meter-renderer.js','meters.js','meters.css'];
function inputs(){
  const sources=new Map(webFiles.map(file=>[file,read('web/'+file)]));
  const html=sources.get('index.html').toString()
    .replace('<head>', '<head>\n<script src="./cr-com-lib.js"></script>\n<script src="./ch5-components.js"></script>')
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'')
    .replace('<body>', '<body>\n<div id="authtoken-alert" show="false" hidden></div>\n<div role="alert" id="panel-error" hidden>Panel runtime error. Verify the package and reload.</div>')
    .replace('id="save"', 'id="save" disabled');
  // The device owns its bridge and the runtime may inject styles. The file preview CSP is browser-only.
  sources.set('index.html',Buffer.from(html));
  for(const file of ['ch5-components.js','Apache-2.0.txt']) sources.set(file,read('panel/'+file));
  sources.set('appui/manifest',Buffer.from(read('panel/appui/manifest').toString().trim()));
  const base='node_modules/@crestron/ch5-crcomlib/';
  for(const file of ['cr-com-lib.js','cr-com-lib.js.LICENSE.txt']) sources.set(file,read(base+'build_bundles/umd/'+file));
  sources.set('CrComLib-LICENSE.txt',read(base+'LICENSE.txt'));
  return sources;
}
module.exports={webFiles,read,inputs};
