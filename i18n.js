/* ---------- Thai / English switch ----------
   index.html stays in English. i18n-th.js holds the Thai text, keyed by the English.
   A key is the text of one block; inline elements inside it are written <1>...</1>, <2/> in order of
   appearance, and the Thai text reuses the same numbers, so links, bold text and icons are kept.
   Content drawn later by scripts (filters, map, timeline...) is translated as it appears.
   English with no Thai entry simply stays in English: I18N.missing() in the console lists it. */
(function(){
  const DICT=window.I18N_TH||{}, ATTRS=['placeholder','aria-label','title','alt','data-cap'];
  /* never translated: Thai script, romanisation, and the English meaning on phrase cards */
  const SKIP='script,style,svg:not(.map svg):not(.map),iframe,[data-no-i18n],.ph .en,.ph .th,.ph .ro,.csw-photo .en,.csw-photo .th,.csw-photo .ro,.big-phrase .en,.big-phrase .th,.big-phrase .ro';
  const MON={Jan:'ม.ค.',Feb:'ก.พ.',Mar:'มี.ค.',Apr:'เม.ย.',May:'พ.ค.',Jun:'มิ.ย.',Jul:'ก.ค.',Aug:'ส.ค.',Sep:'ก.ย.',Sept:'ก.ย.',Oct:'ต.ค.',Nov:'พ.ย.',Dec:'ธ.ค.'};
  const M='(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)';
  const PAT=[
    [new RegExp('^(\\d+) '+M+'( \\d{4})?$'),m=>m[1]+' '+MON[m[2]]+(m[3]||'')],
    [new RegExp('^'+M+' (\\d{4})$'),m=>MON[m[1]]+' '+m[2]],
    [new RegExp('^'+M+' ’(\\d\\d)$'),m=>MON[m[1]]+' ’'+m[2]],
    [new RegExp('^'+M+' (\\d+(?:–\\d+)?)<1>(\\d{4})</1>$'),m=>m[2]+' '+MON[m[1]]+'<1>'+m[3]+'</1>'],
    [new RegExp('^'+M+' (\\d+) – '+M+' (\\d+)<1>(\\d{4})</1>$'),m=>m[2]+' '+MON[m[1]]+' – '+m[4]+' '+MON[m[3]]+'<1>'+m[5]+'</1>'],
    [new RegExp('^'+M+' · TBC<1>(\\d{4})</1>$'),m=>MON[m[1]]+' · รอยืนยัน<1>'+m[2]+'</1>'],
    [/^(\d+) days ago$/,m=>m[1]+' วันที่แล้ว'],
    [/^(\d+)<1>days<\/1>$/,m=>m[1]+'<1>วัน</1>'],
    [/^Version (.+)$/,m=>'เวอร์ชัน '+m[1]],
    [/^Copied: (.+)$/,m=>'คัดลอกแล้ว: '+m[1]],
    [/^Listen: (.+)$/,m=>'ฟังเสียง: '+m[1]],
    [/^Couldn’t play audio \((.+)\)$/,m=>'เล่นเสียงไม่ได้ ('+m[1]+')'],
    [/^until (.+) · (.+)$/,m=>'ถึง'+(look(m[1])||m[1])+' · '+(look(m[2])||m[2])],
    [/^([^<]+)<1>(\d+)<\/1>$/,m=>{const t=look(m[1]);return t&&t+'<1>'+m[2]+'</1>'}]
  ];
  const norm=s=>s.replace(/\s+/g,' ').trim(), LATIN=/[A-Za-z]{2}/;
  const seen=new Set();
  function look(k){
    if(Object.prototype.hasOwnProperty.call(DICT,k))return DICT[k];
    for(const[r,f]of PAT){const m=k.match(r);if(m){const t=f(m);if(t)return t}}
    if(!k.includes('<')&&k.includes(' · ')){const p=k.split(' · '),t=p.map(x=>LATIN.test(x)?look(x):x);if(t.every(Boolean))return t.join(' · ')}
    return null}
  function tr(k){const t=look(k);if(t==null&&LATIN.test(k))seen.add(k);return t}

  /* one block <-> its numbered text */
  function read(el){const nodes=[];
    const walk=n=>{let s='';for(const c of n.childNodes){
      if(c.nodeType===3)s+=c.data.replace(/\s+/g,' ');
      else if(c.nodeType===1){const i=nodes.push(c);
        const inner=c.matches('svg,img,br,input,iframe,[data-no-i18n]')?'':walk(c);s+=inner.trim()?`<${i}>${inner}</${i}>`:`<${i}/>`}}return s};
    return{key:norm(walk(el)),nodes}}
  function write(el,text,nodes){
    const re=/<(\d+)\/>|<(\d+)>|<\/(\d+)>|([^<]+)/g;let m;const root=document.createDocumentFragment(),st=[root],frag=new Map();
    while((m=re.exec(text))){const top=st[st.length-1];
      if(m[1])top.append(nodes[m[1]-1]);
      else if(m[2]){const f=document.createDocumentFragment();frag.set(nodes[m[2]-1],f);top.append(nodes[m[2]-1]);st.push(f)}
      else if(m[3])st.pop();
      else top.append(m[4])}
    frag.forEach((f,n)=>n.replaceChildren(f));el.replaceChildren(root)}

  let lang='en';const units=new Map(), attrs=new Map(); /* element -> {en,th} */
  const isUnit=el=>{for(const c of el.childNodes)if(c.nodeType===3&&c.data.trim())return true;return false};
  function unit(el){
    const r=read(el),u=units.get(el);
    if(u&&r.key===u.shown)return;
    if(!LATIN.test(r.key)){units.delete(el);return}
    const t=tr(r.key);if(t==null){units.delete(el);return}
    const n={en:r.key,th:t,shown:r.key};units.set(el,n);
    if(lang==='th'){write(el,t,r.nodes);n.shown=read(el).key;n.nodes=r.nodes}}
  function attr(el){for(const a of ATTRS){if(!el.hasAttribute(a))continue;const v=el.getAttribute(a);let m=attrs.get(el);
    if(m&&m[a]&&m[a].th===v)continue;if(!LATIN.test(v))continue;
    const t=tr(norm(v));if(t==null)continue;if(!m)attrs.set(el,m={});m[a]={en:v,th:t};if(lang==='th')el.setAttribute(a,t)}}
  function scan(el){
    if(el.nodeType!==1||el.closest(SKIP))return;
    if(isUnit(el)){attr(el);el.querySelectorAll('*').forEach(e=>e.closest(SKIP)||attr(e));unit(el);return}
    attr(el);for(const c of [...el.children])scan(c)}
  const top=el=>{let t=el;for(let p=el;p&&p!==document.body;p=p.parentElement)if(isUnit(p))t=p;return t};
  const opts={childList:true,subtree:true,attributes:true,attributeFilter:ATTRS};
  const mo=new MutationObserver(list=>{const s=new Set(),at=new Set();
    for(const r of list){if(r.type==='attributes'){at.add(r.target)}else if(r.target.isConnected&&r.target.nodeType===1)s.add(r.target===document.body?null:top(r.target));
      if(r.target===document.body)r.addedNodes.forEach(n=>n.nodeType===1&&s.add(n))}
    s.delete(null);s.forEach(scan);at.forEach(e=>e.closest(SKIP)||attr(e));mo.takeRecords()});
  const META={title:document.title,desc:document.querySelector('meta[name=description]').content};

  function set(l,save=true){
    lang=l==='th'?'th':'en';document.documentElement.lang=lang;
    mo.disconnect();
    if(lang==='th')scan(document.body);
    else{units.forEach((u,el)=>{if(!u.nodes)return;if(el.isConnected&&read(el).key===u.shown)write(el,u.en,u.nodes)});units.clear();
      attrs.forEach((m,el)=>{for(const a in m)if(el.getAttribute(a)===m[a].th)el.setAttribute(a,m[a].en)});attrs.clear()}
    document.title=lang==='th'?look(META.title)||META.title:META.title;
    document.querySelector('meta[name=description]').content=lang==='th'?look(META.desc)||META.desc:META.desc;
    if(lang==='th')mo.observe(document.body,opts);
    document.querySelectorAll('#langBtn [data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));
    if(save)try{localStorage.setItem('tbr-lang',lang)}catch(e){}
    document.dispatchEvent(new Event('langchange'))}
  window.I18N={set,get lang(){return lang},missing:()=>[...seen],
    /* English + Thai of a string, for searching in either language */
    both:s=>lang==='th'&&s?s+' '+(look(s)||''):s||'',t:s=>lang==='th'&&look(s)||s};
  let l=null;try{const q=location.search.match(/[?&]lang=(th|en)\b/);l=q?q[1]:localStorage.getItem('tbr-lang')}catch(e){}
  document.getElementById('langBtn').addEventListener('click',()=>set(lang==='th'?'en':'th'));
  set(l||'en',false);
})();
