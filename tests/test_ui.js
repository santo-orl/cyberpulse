const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('public/app.js', 'utf8');
function init(data) {
  const nodes = {};
  const get = id => nodes[id] ??= {innerHTML:'',textContent:'',value:'',classList:{remove(){},toggle(){}},addEventListener(){}};
  const storage = new Map();
  const sandbox = {window:{CYBERPULSE_DATA:data,scrollTo(){}},document:{getElementById:get,addEventListener(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
  const context = vm.createContext(sandbox);
  vm.runInContext(app,context);
  return {get,run:expr=>vm.runInContext(expr,context)};
}
const empty = init({updatedAt:null,vulnerabilities:[]});
assert.equal(empty.get('snapshotBadge').textContent,'DATI NON CARICATI');
assert.match(empty.get('main').innerHTML,/In attesa della prima acquisizione/);
const ui = init({updatedAt:'2099-01-02T00:00:00Z',windowDays:14,sources:{},vulnerabilities:[{id:'CVE-2099-0001',title:'Gateway <script>',vendor:'Example',description:'Fixture only',cvss:9.8,severity:'Critica',epss:.7,kev:true,published:'2099-01-01T00:00:00'},{id:'CVE-2099-0002',title:'Other',severity:'N/D',epss:null,cvss:null,kev:false}]});
assert.match(ui.get('main').innerHTML,/Gateway &lt;script&gt;/);
ui.run("go('vulnerabilities'); query='gateway'; render()");
assert.match(ui.get('main').innerHTML,/1 risultati/);
ui.run("detail('CVE-2099-0001'); toggle('CVE-2099-0001'); go('watchlist')");
assert.match(ui.get('main').innerHTML,/CVE-2099-0001/);
assert.doesNotMatch(ui.get('main').innerHTML,/CVE-2099-0002/);
ui.run("go('briefing')");
assert.match(ui.get('main').innerHTML,/2 record monitorati/);
console.log('UI logic checks passed (mock DOM, not browser)');
