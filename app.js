'use strict';
window.View = (() => {
  const {cards,decks,thai,labels}=window.FIGHT_DATA;
  const $=id=>document.getElementById(id);
  const make=(tag,cls='',text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  const paths={
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    deck:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
    help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    shuffle:'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3',
    forward:'M4 12h16m-7-7 7 7-7 7',left:'M15 5 8 12l7 7',right:'M9 5l7 7-7 7',
    swords:'M3 3l4 1 12 13-2 2L4 7zM14 20l6-6m-2 4 4 4M14 8l4-4 3-1-1 4-4 4M4 14l6 6m-8 2 7-7',
    undo:'M9 4 3 10l6 6M4 10h11a6 6 0 0 1 0 12h-4',
    list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
    x:'M6 6l12 12M18 6 6 18',search:'M17 10A7 7 0 1 1 3 10a7 7 0 1 1 14 0m-2 5 6 6',
    swap:'M4 8h16l-4-4M20 16H4l4 4',home:'M3 10 12 2l9 8v11h-6v-7H9v7H3z'
  };
  function icon(key){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[key]);svg.append(path);return svg;
  }
  document.querySelectorAll('[data-icon]').forEach(i=>i.replaceWith(icon(i.dataset.icon)));
  function btn(text,fn,cls='',key){
    const b=make('button',cls,text);b.type='button';b.onclick=fn;if(key)b.prepend(icon(key));return b;
  }
  function only(label,fn,key,cls=''){const b=btn('',fn,cls,key);b.title=label;b.setAttribute('aria-label',label);return b}
  function head(d,title,sub=''){
    const h=make('div','dialog-head'),t=make('div');
    if(sub)t.append(make('div','eyebrow',sub));
    t.append(make('h2','',title));h.append(t,only('ปิด',()=>d.close(),'x','cross'));d.replaceChildren(h);
  }
  function show(d){if(!d.open)d.showModal();d.scrollTop=0}
  for(const d of document.querySelectorAll('dialog:not(#builder)')){
    d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()})
  }
  let timer;
  function notify(text){
    const n=$('notice');clearTimeout(timer);n.textContent=text;n.hidden=false;
    timer=setTimeout(()=>n.hidden=true,3800);
  }
  const name=id=>thai[id]?.name||cards[id]?.name||id;
  const nation={'リリカルモナステリオ':'Lyrical Monasterio','ドラゴンエンパイア':'Dragon Empire','ダークステイツ':'Dark States','ブラントゲート':'Brandt Gate','ストイケイア':'Stoicheia','ケテルサンクチュアリ':'Keter Sanctuary'};
  const trigger=id=>({critical:'คริติคอล',front:'ฟรอนต์',over:'โอเวอร์',draw:'ดรอว์',heal:'ฮีล'}[Fight.trigger({id})]||'');
  function image(id){
    const a=new Image();a.alt=name(id);a.loading='lazy';a.decoding='async';a.referrerPolicy='no-referrer';
    a.onerror=()=>{a.onerror=null;a.classList.add('missing');a.src='mark.svg';a.title=id+' · '+name(id)};
    a.src='https://cf-vanguard.com/wordpress/wp-content/images/cardlist/'+cards[id].picture;return a;
  }
  function ability(line){
    line=line.replace(/X-overDress/gi,'[X-overDress]');
    const p=make('p');let i=0;
    for(const m of line.matchAll(/\[(X-overDress|AUTO|ACT|CONT|VC|RC|GC|1PT|RIDE|DROP|DVS|CB|CC|SB|SC|EB|EC)(\d*)\]/g)){
      p.append(line.slice(i,m.index));const k=m[1];i=m.index+m[0].length;
      if(k==='RIDE'||k==='DROP'){p.append(k==='RIDE'?'(ไรด์เด็ค)':'(ดรอป)');continue}
      const sym=new Image();sym.alt=k;if(k!=='X-overDress')sym.src='data/icons/'+k+'.png';sym.className='symbol';if(k==='X-overDress'){sym.src='data/icons/X-overDress.svg';sym.className='xod-logo';sym.title=k;}p.append(sym);
      if(m[2])p.append(make('b','cost',m[2]));
    }
    p.append(line.slice(i));return p;
  }
  function inspect(id){
    const d=$('detail'),c=cards[id],t=thai[id];head(d,name(id),id);
    const content=make('div','detail-grid'),info=make('div'),pic=image(id);pic.loading='eager';
    info.append(make('div','metrics',['เกรด '+c.grade,'พลัง '+c.power,'ชิลด์ '+c.shield,trigger(id)].filter(Boolean).join('   ·   ')));
    for(const line of t.text)info.append(ability(line));
    if(!t.text.length)info.append(make('p','','ไม่มีข้อความความสามารถ'));
    info.append(make('small','muted',t.reviewed?'เทียบสกิลกับต้นฉบับญี่ปุ่นแล้ว'+(t.automatic?' · ชื่อแปลอัตโนมัติ':' · คำแปลแฟนไซต์'):t.automatic?'คำแปลอัตโนมัติ อาจคลาดเคลื่อน โปรดเทียบต้นฉบับ':'คำแปลเพื่อช่วยอ่าน'));
    const jp=make('details'),link=make('a','','เปิดการ์ดต้นฉบับ ↗');
    jp.append(make('summary','','ต้นฉบับญี่ปุ่น'),make('b','',c.name),make('p','jp',c.text.replace(/<br\s*\/?\s*>/gi,'\n')));
    link.href=c.source;link.target='_blank';link.rel='noopener noreferrer';info.append(jp,link);content.append(pic,info);d.append(content);show(d);
  }
  window.inspectCard=inspect;window.cardImage=image;
  function tile(id,fn=()=>inspect(id),badge=''){
    const b=btn('',fn,'tile');b.append(image(id),make('span','',name(id)));
    if(badge)b.append(make('strong','tag',badge));b.title=id+' · '+name(id);return b;
  }
  const starter=decks.map((d,i)=>Builder.template(i));
  let all=[],sel=[0,1],first='0';
  const requested=new URLSearchParams(location.search).get('deck');
  const selectedIndex=decks.findIndex(d=>d.id===requested);
  if(selectedIndex>=0)sel=[selectedIndex,selectedIndex===1?0:1];
  const leader=d=>d.ride.find(id=>cards[id].grade==='3')||d.main[0]||d.ride[0];
  const desc=i=>labels[i]?.[0]||'เด็คของฉัน';
  function options(select,items){
    for(const [v,label] of items)select.add(new Option(label,v));return select;
  }
  function browse(side=null){
    const picking=side!==null,d=$('browser');
    head(d,picking?'เลือกเด็คให้ P'+(side+1):'คลังการ์ด',picking?'DECK SELECT':'THE 26 VANGUARDS');
    const filters=make('div','filters'),q=make('input'),grade=make('select'),deck=make('select'),grid=make('div','lib'),more=btn('ดูเพิ่ม',append,'quiet'),n=make('span','muted');
    q.placeholder=picking?'ค้นหาเด็คหรือไฟท์เตอร์':'ค้นหาชื่อ รหัส หรือข้อความสกิล';q.type='search';q.setAttribute('aria-label',q.placeholder);
    filters.append(q);
    if(!picking){
      grade.setAttribute('aria-label','กรองเกรด');deck.setAttribute('aria-label','กรองเด็ค');
      options(grade,[['','ทุกเกรด'],...[0,1,2,3,4,10].map(x=>[x,'G'+x]),['-','เครสต์']]);
      options(deck,[['','ทุกเด็ค'],...starter.map((v,i)=>[i,v.name])]);filters.append(grade,deck);
    }
    filters.append(n);d.append(filters,grid,more);
    let matches,pos;
    function append(){
      for(const i of matches.slice(pos,pos+30)){
        if(picking){
          const a=all[i],id=leader(a),b=btn('',()=>{sel[side]=i;setup();d.close()},'tile'+(sel[side]===i?' active':''));
          if(id)b.append(image(id));b.append(make('span','',a.name),make('small','',desc(i)));grid.append(b);
        }else grid.append(tile(i,undefined,'G'+cards[i].grade));
      }
      pos+=30;more.hidden=pos>=matches.length;
    }
    function filter(){
      grid.replaceChildren();pos=0;const val=q.value.trim().toLowerCase();
      matches=picking?all.map((_,i)=>i).filter(i=>[all[i].name,desc(i),decks[i]?.id,leader(all[i])].join(' ').toLowerCase().includes(val)):
      Object.keys(cards).filter(id=>(!deck.value||decks[deck.value].cards.some(x=>x.id===id))&&(!grade.value||grade.value===cards[id].grade)&&[id,name(id),cards[id].name,...thai[id].text].join(' ').toLowerCase().includes(val));
      n.textContent=matches.length+' รายการ';append();
    }
    q.oninput=grade.onchange=deck.onchange=filter;filter();show(d);
  }
  function deckView(i){
    const a=all[i],d=$('browser');head(d,a.name,desc(i));
    for(const [k,title] of [['ride','ชุดไรด์'],['main','เมนเด็ค'],['other','การ์ดเสริม']]){
      const ids=a[k];if(!ids?.length)continue;
      const g=make('div','lib');d.append(make('h3','section-name',title+' · '+ids.length),g);
      for(const id of new Set(ids))g.append(tile(id,undefined,'×'+ids.filter(x=>x===id).length));
    }show(d);
  }
  function setup(){
    all=[...starter,...Builder.list()];
    for(const side of [0,1]){
      if(!all[sel[side]])sel[side]=side;
      const i=sel[side],a=all[i],id=leader(a),panel=$(side?'two':'one');
      const move=n=>{sel[side]=(i+n+all.length)%all.length;setup()};
      const top=make('div','player-row'),art=btn('',()=>browse(side),'art'),controls=make('div','picks');
      top.append(make('b','player','P'+(side+1)),make('span','nation',nation[cards[id]?.nation]||desc(i)),make('small','counter',String(i+1).padStart(2,'0')+' / '+all.length));
      art.setAttribute('aria-label','เลือกเด็ค P'+(side+1));
      const others=a.ride.filter(c=>['1','2'].includes(cards[c].grade));
      for(const [j,c] of [others[0],others[1],id].entries()){
        if(!c)continue;const im=image(c);im.loading='eager';im.className='fan fan'+j;art.append(im);
      }
      const middle=make('div','middle');
      middle.append(only('เด็คก่อนหน้า',()=>move(-1),'left','step'),art,only('เด็คถัดไป',()=>move(1),'right','step'));
      controls.append(btn('เปลี่ยนเด็ค',()=>browse(side),'change','swap'),btn('ดูการ์ด',()=>deckView(i),'view','list'));
      panel.replaceChildren(top,middle,make('h2','',a.name),make('p','fighter-name',desc(i)),controls);
    }
  }
  $('browse').onclick=()=>browse();$('edit').onclick=()=>Builder.open();$('help').onclick=()=>show($('guide'));
  $('expand').hidden=!document.fullscreenEnabled;
  $('expand').onclick=()=> (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('อุปกรณ์นี้เปิดเต็มจอไม่ได้'));
  $('randomize').onclick=()=>{sel[0]=Math.floor(Math.random()*all.length);sel[1]=(sel[0]+1+Math.floor(Math.random()*(all.length-1)))%all.length;setup()};
  const settings=[...document.querySelectorAll('[data-first]')];
  for(const b of settings)b.onclick=()=>{first=b.dataset.first;settings.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))};
  window.addEventListener('deckschange',setup);
  setup();
  if(location.hash==='#builder')Builder.open();
  if(location.hash==='#cards')browse();
  return {$,make,btn,only,head,show,notify,image,name,inspect,tile,trigger,options,setup,
    pair:()=>[all[sel[0]],all[sel[1]],first==='random'?Math.floor(Math.random()*2):Number(first)]};
})();
