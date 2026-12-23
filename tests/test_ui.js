const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('public/app.js', 'utf8');
function init(data,news={sources:{}}) {
  const nodes = {};
  const get = id => nodes[id] ??= {innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){}};
  const sandbox = {URL,window:{CYBERPULSE_DATA:data,CYBERPULSE_NEWS:news,scrollTo(){}},document:{getElementById:get,addEventListener(){}}};
  const context = vm.createContext(sandbox);
  vm.runInContext(app,context);
  return {get,run:expr=>vm.runInContext(expr,context)};
}
const index = fs.readFileSync('public/index.html','utf8');
assert.doesNotMatch(index,/forensics\.js|snapshotBadge|Apri il prototipo demo/i);
const css = fs.readFileSync('public/styles.css','utf8');
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(css,/@keyframes signal-scan/);
const empty = init({updatedAt:null,vulnerabilities:[]});
assert.match(empty.get('main').innerHTML,/Cyber<span>Pulse/);
assert.match(empty.get('main').innerHTML,/home-visual/);
assert.match(empty.get('main').innerHTML,/data-page="vulnerabilities"/);
assert.match(empty.get('main').innerHTML,/data-page="news"/);
assert.match(empty.get('main').innerHTML,/data-page="italy"/);
assert.doesNotMatch(empty.get('main').innerHTML,/Digital Forensics|Watchlist|Daily Briefing|Record monitorati|Nuove CVE|Fonti ufficiali/);
assert.doesNotMatch(empty.get('nav').innerHTML,/Watchlist|Daily Briefing|Dashboard/);
assert.equal((empty.get('nav').innerHTML.match(/data-page=/g)||[]).length,4);
empty.run("go('vulnerabilities')");
assert.match(empty.get('main').innerHTML,/In attesa della prima acquisizione/);
assert.match(empty.get('main').innerHTML,/colspan="5"/);
const ui = init({updatedAt:'2099-01-02T00:00:00Z',windowDays:14,sources:{},vulnerabilities:[{id:'CVE-2099-0001',title:'Gateway <script>',vendor:'Example',description:'Fixture only',cvss:9.8,severity:'Critica',epss:.7,kev:true,published:'2099-01-01T00:00:00'},{id:'CVE-2099-0002',title:'Other',severity:'N/D',epss:null,cvss:null,kev:false}]});
ui.run("go('vulnerabilities')");
assert.match(ui.get('main').innerHTML,/Gateway &lt;script&gt;/);
assert.doesNotMatch(ui.get('main').innerHTML,/data-save|<th>Salva<\/th>|Watchlist/);
ui.run("query='gateway'; render()");
assert.match(ui.get('main').innerHTML,/1 risultati/);
ui.run("detail('CVE-2099-0001')");
assert.match(ui.get('main').innerHTML,/Fixture only/);
assert.doesNotMatch(ui.get('main').innerHTML,/Watchlist|data-save/);
assert.match(ui.get('main').innerHTML,/nvd.nist.gov\/vuln\/detail\/CVE-2099-0001/);
ui.run("go('home')");
assert.match(ui.get('main').innerHTML,/home-hero/);
ui.run("go('watchlist')");
assert.match(ui.get('main').innerHTML,/home-hero/);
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
news.run("go('home')");
assert.doesNotMatch(news.get('main').innerHTML,/News &lt;script&gt;|Avviso ufficiale/);
assert.equal((news.get('main').innerHTML.match(/class="home-portal"/g)||[]).length,3);
console.log('UI logic checks passed');
