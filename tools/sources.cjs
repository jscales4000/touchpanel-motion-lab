const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>{
  const bytes=fs.readFileSync(path.join(root,file));
  return file.startsWith('node_modules/')?bytes:Buffer.from(bytes.toString().replace(/\r\n/g,'\n'));
};
const webFiles=['index.html','app.js','control.js','metrics.js','glass.js','style.css','meter-renderer.js','meters.js','meters.css','effects.js','studio.html'];
function inputs(project){
  const files=project?['index.html','control.js','room.js','room.css']:[...webFiles,'studio.js','studio.css'];
  const folder=project?'projects/'+project+'/':'web/';
  const sources=new Map(files.map(file=>[file,read(folder+file)]));
  for(const name of files.filter(f=>f.endsWith('.html'))){
    // Keep the offline policy in front of every executable script.
    const policy="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
    const html=sources.get(name).toString()
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'')
    .replace('<head>', '<head>\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">\n<script src="./cr-com-lib.js"></script>\n<script src="./ch5-components.js"></script>')
    .replace('<body>', '<body>\n<div id="authtoken-alert" show="false" hidden></div>\n<div role="alert" id="panel-error" hidden>Panel runtime error. Verify the package and reload.</div>')
    .replace('id="save"', 'id="save" disabled');
    if(!html.includes(policy) || html.indexOf(policy)>html.indexOf('<script')) throw Error('Missing early offline policy');
    sources.set(name,Buffer.from(html));
  }
  for(const file of ['ch5-components.js','Apache-2.0.txt']) sources.set(file,read('panel/'+file));
  sources.set('appui/manifest',Buffer.from(read('panel/appui/manifest').toString().trim()));
  const base='node_modules/@crestron/ch5-crcomlib/';
  for(const file of ['cr-com-lib.js','cr-com-lib.js.LICENSE.txt']) sources.set(file,read(base+'build_bundles/umd/'+file));
  sources.set('CrComLib-LICENSE.txt',read(base+'LICENSE.txt'));
  return sources;
}
module.exports={webFiles,read,inputs};
