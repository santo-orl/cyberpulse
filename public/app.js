
const icons={pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',shield:'<path d="M12 3 21 7v5c0 5-5 8-9 10-4-2-9-5-9-10V7z"/><path d="M12 8v5m0 4h.01"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',chart:'<path d="M3 19V5m0 14h18M6 15l4-5 4 3 7-8"/>',bell:'<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>'};const I=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||icons.info}</svg>`;const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const D=window.CYBERPULSE_DATA||{vulnerabilities:[],sources:{}};
const vulns=Array.isArray(D.vulnerabilities)?D.vulnerabilities:[], ready=Boolean(D.updatedAt);
const $=id=>document.getElementById(id);
const navs=[['home','home','Home'],['vulnerabilities','shield','Vulnerabilità'],['news','news','Threat News'],['italy','globe','Focus Italia']];
let page='home',selected=null,query='',sev='Tutte',sort='priorita',cvePage=1;
const PAGE_SIZE=50;
const fmt=x=>x==null?'N/D':String(x);
const pct=x=>x==null?'N/D':(x*100).toFixed(2)+'%';
const date=x=>x?new Date(x).toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'medium',timeStyle:'short'}):'N/D';
const color=s=>s==='Critica'?'var(--red)':s==='Alta'?'var(--amber)':s==='Media'?'#e9cc6c':s==='Bassa'?'var(--green)':'#a5b8ca';
const tag=(s,c)=>'<span class="tag" style="--tag:'+(c||color(s))+'">'+esc(s)+'</span>';
const head=(title,sub,extra='')=>'<div class="hero"><div class="eyebrow">CYBER INTELLIGENCE</div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p>'+(extra?'<p class="small">'+esc(extra)+'</p>':'')+'</div>';
const panelhead=(title,icon,action='')=>'<div class="panelhead"><h2>'+I(icon)+esc(title)+'</h2>'+action+'</div>';
const link=(text,p)=>'<button class="link" data-page="'+esc(p)+'">'+esc(text)+' →</button>';
const kpi=(title,n,desc,icon,c)=>'<div class="panel kpi" style="--accent:'+c+'"><div class="kpihead">'+I(icon)+esc(title)+'</div><div class="number">'+esc(n)+'</div><div class="trend">'+esc(desc)+'</div></div>';
const btn=(v)=>'<button class="link" data-id="'+esc(v.id)+'">'+esc(v.id)+'</button>';
const empty=msg=>'<div class="empty">'+esc(msg)+'</div>';
const sources='<div class="sourcefoot"><a href="https://nvd.nist.gov/developers/vulnerabilities" target="_blank" rel="noopener noreferrer">NIST NVD</a><a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener noreferrer">CISA KEV</a><a href="https://www.first.org/epss/data" target="_blank" rel="noopener noreferrer">FIRST EPSS</a></div>';
const priority=v=>v.kev===true?0:v.severity==='Critica'?1:v.epss!=null&&v.epss>=0.5?2:v.severity==='Alta'?3:4;
const ranked=rows=>[...rows].sort((a,b)=>priority(a)-priority(b)||(b.epss??-1)-(a.epss??-1)||(b.cvss??-1)-(a.cvss??-1));
const stats=()=>({critical:vulns.filter(v=>v.severity==='Critica').length,kev:vulns.filter(v=>v.kev===true).length,high:vulns.filter(v=>v.epss!=null&&v.epss>=.5).length});
function go(p,keep=false){if(!navs.some(n=>n[0]===p))return;page=p;selected=null;cvePage=1;if(!keep){query='';sev='Tutte';sort='priorita';$('globalInput').value=''}$('sidebar').classList.remove('open');render();window.scrollTo(0,0)}
function detail(id){selected=vulns.find(v=>v.id===id);if(selected){page='vulnerabilities';render();window.scrollTo(0,0)}}
function status(){return '<section class="panel statusline">'+(ready?'<b>Ultima acquisizione:</b> '+esc(date(D.updatedAt))+' · finestra NVD: '+esc(D.windowDays)+' giorni. Sono inclusi anche i record del catalogo KEV.<div class="small">EPSS: '+esc(D.sources?.epss?.scoreDate||'data non dichiarata')+' · KEV: '+esc(D.sources?.kev?.catalogVersion||'N/D')+'</div>':'<b>In attesa della prima acquisizione.</b> Nessun indicatore viene simulato nella modalità dati ufficiali. L’aggiornamento automatico del catalogo non è ancora disponibile.')+'</section>'}
function trend(){if(!ready)return empty('Il grafico sarà disponibile dopo la prima acquisizione.');let days=Array.from({length:14},(_,i)=>new Date(Date.parse(D.updatedAt)-(13-i)*86400000).toISOString().slice(0,10));let vals=days.map(d=>vulns.filter(v=>v.published?.startsWith(d)).length),max=Math.max(1,...vals),x=i=>40+i*35,y=v=>150-v/max*125;return '<svg viewBox="0 0 520 185" width="100%" role="img" aria-label="CVE pubblicate per giorno negli ultimi 14 giorni UTC">'+[0,.25,.5,.75,1].map(k=>'<line x1="40" y1="'+y(k*max)+'" x2="500" y2="'+y(k*max)+'" stroke="#25394b"/><text x="33" y="'+(y(k*max)+4)+'" fill="#91a7bb" font-size="10" text-anchor="end">'+Math.round(k*max)+'</text>').join('')+vals.map((v,i)=>'<rect x="'+x(i)+'" y="'+y(v)+'" width="24" height="'+(150-y(v))+'" rx="3" fill="#31e2dc"><title>'+esc(days[i])+': '+v+'</title></rect>'+((i%3===0||i===13)?'<text x="'+(x(i)+12)+'" y="168" fill="#91a7bb" font-size="10" text-anchor="middle">'+days[i].slice(5)+'</text>':'')).join('')+'</svg><div class="small">Pubblicazioni NVD, non numero di attacchi. Giorni UTC; ultimo giorno parziale.</div>'}
const N=window.CYBERPULSE_NEWS||{sources:{}};
const NEWS_SOURCES=[
  {id:'bleeping',name:'BleepingComputer',group:'news',url:'https://www.bleepingcomputer.com/'},
  {id:'sans',name:'SANS Internet Storm Center',group:'news',url:'https://isc.sans.edu/'},
  {id:'csirt',name:'CSIRT Italia / ACN',group:'italy',url:'https://www.acn.gov.it/portale/csirt-italia/alert-e-bollettini'}
];
function safeNewsUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
function dateNews(x){return x&&Number.isFinite(Date.parse(x))?date(x):'Data non disponibile'}
function newsItems(group){
  const rows=NEWS_SOURCES.filter(s=>s.group===group).flatMap(s=>(N.sources?.[s.id]?.items||[]).map(n=>({...n,source:s.name})));
  return rows.filter(n=>safeNewsUrl(n.url)&&typeof n.title==='string').sort((a,b)=>(Date.parse(b.published)||0)-(Date.parse(a.published)||0));
}
function newsTitleLink(n){return '<a class="news-title" target="_blank" rel="noopener noreferrer" href="'+esc(safeNewsUrl(n.url))+'">'+esc(n.title)+'</a>'}
function newsPage(group){
  const italy=group==='italy', rows=newsItems(group), labels=NEWS_SOURCES.filter(s=>s.group===group);
  const sourceState=labels.map(s=>{const st=N.sources?.[s.id];return '<div class="feed-state"><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.name)+'</a><span class="small">'+(st?.status==='ok'?'Aggiornato: '+esc(dateNews(st.fetchedAt))+(st.method==='telegram'?' · Canale Telegram ufficiale':''):st?.fetchedAt?'Dati precedenti · ultimo successo: '+esc(dateNews(st.fetchedAt)):'Feed non disponibile / in attesa di acquisizione')+'</span></div>'}).join('');
  const articles=rows.map((n,i)=>'<article class="panel feed-card"><div class="feed-meta">'+tag(n.source,'var(--cyan)')+' <span class="small">'+esc(dateNews(n.published))+'</span></div><h2>'+newsTitleLink(n)+'</h2><a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(safeNewsUrl(n.url))+'">'+(italy?'Leggi avviso ufficiale':'Leggi articolo originale')+' ↗</a></article>').join('');
  return head(italy?'Focus Italia':'Threat News',italy?'Gli ultimi alert e bollettini pubblicati da CSIRT Italia, tramite RSS o canale Telegram ufficiale.':'Le principali notizie cyber e analisi tecniche, ordinate per data di pubblicazione.')+'<section class="panel statusline">'+panelhead('Fonti e aggiornamento','globe')+sourceState+(italy?'<div class="sourcefoot"><a href="https://telegram.me/s/CSIRT_italia" target="_blank" rel="noopener noreferrer">Canale Telegram ufficiale CSIRT Italia ↗</a></div>':'')+'</section>'+(rows.length?'<div class="news-list">'+articles+'</div>':'<section class="panel">'+empty('Nessun contenuto acquisito. I collegamenti alle fonti restano disponibili.')+'</section>')+'<div class="notice">'+I('info')+'<span>Titoli originali, fonte e data. Per il testo completo e le indicazioni operative consultare il sito dell’autore.</span></div>';
}
function vulnerabilityOverview(){const s=stats();return status()+'<div class="grid kpis">'+kpi('Record monitorati',ready?vulns.length:'—','NVD recente + catalogo KEV','grid','var(--cyan)')+kpi('CVSS critico',ready?s.critical:'—','CVSS ≥ 9','shield','var(--red)')+kpi('Presenti in CISA KEV',ready?s.kev:'—','Sfruttamento documentato','target','var(--amber)')+kpi('EPSS ≥ 50%',ready?s.high:'—','Probabilità a 30 giorni','bolt','var(--violet)')+'</div><div class="grid split"><section class="panel">'+panelhead('Nuove CVE · ultimi 14 giorni','chart')+trend()+'</section><section class="panel">'+panelhead('Alert prioritari','bell',link('Vedi tutti','vulnerabilities'))+(vulns.length?ranked(vulns).slice(0,5).map((v,i)=>'<div class="alertrow"><span class="rank">'+(i+1)+'</span><div class="grow">'+btn(v)+'<div class="itemsub">'+esc(v.title)+'</div></div>'+tag(v.kev?'KEV':v.severity,v.kev?'var(--red)':color(v.severity))+'</div>').join(''):empty('Nessun record caricato.'))+'</section></div>'}
const portals=[
  {page:'vulnerabilities',icon:'shield',title:'Vulnerabilità',description:'Ricerca CVE, gravità CVSS, probabilità EPSS e sfruttamento noto.',sources:'NIST NVD · CISA KEV · FIRST EPSS'},
  {page:'news',icon:'news',title:'Threat News',description:'Notizie di cybersecurity e analisi tecniche dal mondo.',sources:'BleepingComputer · SANS ISC'},
  {page:'italy',icon:'globe',title:'Focus Italia',description:'Avvisi, alert e bollettini nazionali di cybersecurity.',sources:'CSIRT Italia · ACN'}
];
function home(){
  return `<div class="home-screen">
    <section class="home-hero">
      <div class="home-grid" aria-hidden="true"></div>
      <div class="home-copy">
        <p class="home-kicker"><span class="home-cursor" aria-hidden="true"></span> CYBER THREAT INTELLIGENCE</p>
        <h1>Cyber<span>Pulse</span><span class="hero-period" aria-hidden="true">.</span></h1>
        <p class="home-subtitle">Il mondo cyber, in un unico punto.</p>
        <p class="home-intro">Vulnerabilità, notizie internazionali e avvisi ufficiali italiani. Tutto ciò che serve per restare informati.</p>
      </div>
      <div class="home-visual" aria-hidden="true">
        <div class="signal-orbit orbit-outer"></div><div class="signal-orbit orbit-middle"></div>
        <div class="signal-ring"><div class="signal-sweep"></div><div class="signal-axis"></div><div class="signal-core">${I('pulse')}</div><i class="signal-dot signal-dot-one"></i><i class="signal-dot signal-dot-two"></i><i class="signal-dot signal-dot-three"></i></div>
        <i class="orbit-point orbit-point-a"></i><i class="orbit-point orbit-point-b"></i>
        <span class="visual-corner corner-tl"></span><span class="visual-corner corner-br"></span>
      </div>
      <div class="home-scan" aria-hidden="true"></div>
    </section>
    <div class="home-portals">${portals.map(p=>`<button class="home-portal" data-page="${p.page}"><span class="portal-top"><span class="portal-icon">${I(p.icon)}</span><span class="portal-arrow" aria-hidden="true">↗</span></span><span class="portal-title">${p.title}</span><span class="portal-description">${p.description}</span><span class="portal-sources">${p.sources}</span></button>`).join('')}</div>
  </div>`;
}
function filtered(){const q=query.trim().toLowerCase();let rows=vulns.filter(v=>(!q||[v.id,v.title,v.vendor,v.product].join(' ').toLowerCase().includes(q))&&(sev==='Tutte'||v.severity===sev));return sort==='cvss'?rows.sort((a,b)=>(b.cvss??-1)-(a.cvss??-1)):sort==='epss'?rows.sort((a,b)=>(b.epss??-1)-(a.epss??-1)):ranked(rows)}
function tableRows(rows){return rows.length?rows.map(v=>'<tr><td>'+btn(v)+'</td><td style="white-space:normal;min-width:230px"><div class="itemtitle">'+esc(v.title)+'</div><div class="small">'+esc([v.vendor,v.product].filter(Boolean).join(' · '))+'</div></td><td>'+tag(v.severity)+' '+esc(fmt(v.cvss))+'</td><td>'+pct(v.epss)+'</td><td>'+tag(v.kev===true?'Presente':v.kev===false?'Non presente':'N/D',v.kev?'var(--red)':'#a5b8ca')+'</td></tr>').join(''):'<tr><td colspan="5" class="empty">Nessun risultato.</td></tr>'}
function pagination(rows){
  const total=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));
  cvePage=Math.min(Math.max(1,cvePage),total);
  const from=rows.length?(cvePage-1)*PAGE_SIZE+1:0,to=Math.min(cvePage*PAGE_SIZE,rows.length);
  return '<span class="small">'+from+'–'+to+' di '+rows.length+' risultati</span><div class="page-controls"><button class="control" data-cve-page="prev" '+(cvePage<=1?'disabled':'')+' aria-label="Pagina precedente">←</button><span class="small">Pagina '+cvePage+' / '+total+'</span><button class="control" data-cve-page="next" '+(cvePage>=total?'disabled':'')+' aria-label="Pagina successiva">→</button></div>';
}
function table(rows){
  const controls=pagination(rows), visible=rows.slice((cvePage-1)*PAGE_SIZE,cvePage*PAGE_SIZE);
  return '<div class="cve-pagination" id="pagination">'+controls+'</div><div class="tablewrap"><table><thead><tr><th>CVE</th><th>Vulnerabilità / Prodotto</th><th>CVSS</th><th>EPSS</th><th>CISA KEV</th></tr></thead><tbody id="rows">'+tableRows(visible)+'</tbody></table></div><div class="cve-pagination" id="paginationBottom">'+controls+'</div>';
}
function vulnerabilities(){const rows=filtered();return head('Vulnerability Intelligence','Ricerca, filtra e confronta le vulnerabilità.')+vulnerabilityOverview()+'<section class="panel"><div class="filters"><input id="q" placeholder="Cerca CVE, vendor o prodotto" aria-label="Filtra vulnerabilità" value="'+esc(query)+'"><select id="sev" aria-label="Severità">'+['Tutte','Critica','Alta','Media','Bassa','Nessuna','N/D'].map(s=>'<option '+(sev===s?'selected':'')+'>'+s+'</option>').join('')+'</select><select id="sort" aria-label="Ordina per">'+[['priorita','Priorità'],['cvss','CVSS'],['epss','EPSS']].map(([s,t])=>'<option value="'+s+'" '+(sort===s?'selected':'')+'>'+t+'</option>').join('')+'</select><button class="control" data-page="vulnerabilities">Azzera</button></div>'+panelhead('CVE Tracker','shield','<span class="small" id="count">'+rows.length+' risultati</span>')+table(rows)+'<div id="nvdFallback">'+nvdFallback()+'</div></section>'}
function nvdFallback(){return /^CVE-\d{4}-\d{4,}$/i.test(query.trim())?'<p><a target="_blank" rel="noopener noreferrer" href="https://nvd.nist.gov/vuln/detail/'+encodeURIComponent(query.trim().toUpperCase())+'">Consulta la scheda CVE su NVD ↗</a></p>':''}
function detailPage(v){return '<button class="link" data-page="vulnerabilities">← Torna alle vulnerabilità</button>'+head(v.id,v.title)+'<div class="grid kpis detail-kpis">'+kpi('CVSS',fmt(v.cvss),v.severity,'shield',color(v.severity))+kpi('EPSS',pct(v.epss),'Probabilità a 30 giorni','target','var(--amber)')+kpi('CISA KEV',v.kev?'Presente':'Non presente','Catalogo CISA','bolt','var(--violet)')+'</div><div class="grid detailgrid"><section class="panel"><h2>Descrizione dalla fonte</h2><p>'+esc(v.description||'Descrizione non disponibile.')+'</p><h2>Azioni indicate da CISA</h2><p>'+esc(v.requiredAction||'Nessuna azione CISA presente nel record; consultare l’avviso del produttore.')+'</p></section><section class="panel"><h2>Dettagli</h2><p>Vendor: '+esc(v.vendor||'N/D')+'<br>Prodotto: '+esc(v.product||'N/D')+'<br>Pubblicazione UTC: '+esc(v.published||'N/D')+'<br>Inserimento KEV: '+esc(v.dateAdded||'N/D')+'<br>Scadenza CISA: '+esc(v.dueDate||'N/D')+'</p><p><a target="_blank" rel="noopener noreferrer" href="https://nvd.nist.gov/vuln/detail/'+encodeURIComponent(v.id)+'">Apri scheda NVD</a></p>'+sources+'</section></div>'}
function render(){
  $('nav').innerHTML=navs.map(([p,i,t])=>'<button class="nav '+(page===p?'active':'')+'" data-page="'+p+'"'+(page===p?' aria-current="page"':'')+'>'+I(i)+esc(t)+'</button>').join('');
  const html=page==='vulnerabilities'?(selected?detailPage(selected):vulnerabilities()):page==='news'?newsPage('news'):page==='italy'?newsPage('italy'):home();
  const disclaimer=page==='vulnerabilities'?'<div class="notice">'+I('info')+'<span>EPSS misura la probabilità stimata di sfruttamento nei successivi 30 giorni; CVSS esprime la severità. L’assenza da KEV non dimostra l’assenza di sfruttamento. Priorità euristica, non valutazione del rischio aziendale.</span></div>':'';
  $('main').innerHTML='<div class="page-enter">'+html+disclaimer+'</div><div class="footer">CyberPulse · v0.5</div>';
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-page],[data-id],[data-cve-page]');if(!el)return;if(el.dataset.page)go(el.dataset.page);else if(el.dataset.id)detail(el.dataset.id);else if(el.dataset.cvePage){cvePage+=el.dataset.cvePage==='next'?1:-1;refreshRows();}});
function refreshRows(){const rows=filtered();const controls=pagination(rows);$('rows').innerHTML=tableRows(rows.slice((cvePage-1)*PAGE_SIZE,cvePage*PAGE_SIZE));$('count').textContent=rows.length+' risultati';$('pagination').innerHTML=controls;$('paginationBottom').innerHTML=controls;$('nvdFallback').innerHTML=nvdFallback()}
function updateFilters(){query=$('q').value;sev=$('sev').value;sort=$('sort').value;cvePage=1;refreshRows()}
document.addEventListener('input',e=>{if(e.target.id==='q')updateFilters()});document.addEventListener('change',e=>{if(['sev','sort'].includes(e.target.id))updateFilters()});
$('brand').innerHTML=I('pulse')+'CyberPulse';$('mobilebrand').innerHTML=I('pulse')+'CyberPulse';$('searchIcon').innerHTML=I('search');$('hamb').onclick=()=>$('sidebar').classList.toggle('open');$('globalInput').addEventListener('keydown',e=>{if(e.key==='Enter'){query=e.target.value.trim();sev='Tutte';sort='priorita';go('vulnerabilities',true)}});render();
