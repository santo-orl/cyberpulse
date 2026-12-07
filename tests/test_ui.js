const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('public/app.js', 'utf8');
function init(data,news={sources:{}}) {
  const nodes = {};
  const get = id => nodes[id] ??= {innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){}};
  const storage = new Map();
  const sandbox = {URL,window:{CYBERPULSE_DATA:data,CYBERPULSE_NEWS:news,scrollTo(){}},document:{getElementById:get,addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  const context = vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('public/forensics.js','utf8'),context);
  vm.runInContext(app,context);
  return {get,run:expr=>vm.runInContext(expr,context)};
}
const empty = init({updatedAt:null,vulnerabilities:[]});
assert.doesNotMatch(fs.readFileSync('public/index.html','utf8'),/snapshotBadge|Apri il prototipo demo/i);
assert.match(empty.get('main').innerHTML,/Il tuo supporto per le attività durante le attività di Digital Forensics/);
assert.match(empty.get('main').innerHTML,/In attesa della prima acquisizione/);
const ui = init({updatedAt:'2099-01-02T00:00:00Z',windowDays:14,sources:{},vulnerabilities:[{id:'CVE-2099-0001',title:'Gateway <script>',vendor:'Example',description:'Fixture only',cvss:9.8,severity:'Critica',epss:.7,kev:true,published:'2099-01-01T00:00:00'},{id:'CVE-2099-0002',title:'Other',severity:'N/D',epss:null,cvss:null,kev:false}]});
assert.match(ui.get('main').innerHTML,/Digital Forensics Command Center/);
assert.doesNotMatch(ui.get('main').innerHTML,/Record monitorati|Nuove CVE/);
assert.ok(ui.get('main').innerHTML.indexOf('Forensic Reports') < ui.get('main').innerHTML.indexOf('Fonti ufficiali'));
ui.run("go('vulnerabilities')");
assert.match(ui.get('main').innerHTML,/Gateway &lt;script&gt;/);
ui.run("go('vulnerabilities'); query='gateway'; render()");
assert.match(ui.get('main').innerHTML,/1 risultati/);
ui.run("detail('CVE-2099-0001'); toggle('CVE-2099-0001'); go('watchlist')");
assert.match(ui.get('main').innerHTML,/CVE-2099-0001/);
assert.doesNotMatch(ui.get('main').innerHTML,/CVE-2099-0002/);
ui.run("go('briefing')");
assert.match(ui.get('main').innerHTML,/2 record monitorati/);
console.log('UI logic checks passed (mock DOM, not browser)');

const news = init({vulnerabilities:[]},{sources:{
  bleeping:{status:'ok',items:[{title:'News <script>',url:'https://www.bleepingcomputer.com/news/test/',published:'2026-12-07T12:00:00Z'},{title:'Unsafe',url:'javascript:alert(1)'}]},
  csirt:{status:'ok',items:[{title:'Avviso ufficiale',url:'https://www.acn.gov.it/portale/test',published:'2026-12-07T12:00:00Z'}]}
}});
news.run("go('news')");
assert.match(news.get('main').innerHTML,/News &lt;script&gt;/);
assert.doesNotMatch(news.get('main').innerHTML,/Unsafe|Avviso ufficiale/);
news.run("go('italy')");
assert.match(news.get('main').innerHTML,/Avviso ufficiale/);
assert.match(news.get('main').innerHTML,/alert-e-bollettini/);
news.run("go('briefing')");
assert.match(news.get('main').innerHTML,/News &lt;script&gt;/);
assert.match(news.get('main').innerHTML,/Avviso ufficiale/);

news.run("go('dashboard')");
assert.match(news.get('main').innerHTML,/News &lt;script&gt;/);
assert.match(news.get('main').innerHTML,/Avviso ufficiale/);
for(const t of ['ip','hash','domain','ioc','report']){news.run(`openTool('${t}')`);assert.match(news.get('main').innerHTML,/tool-result/);}
