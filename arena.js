'use strict';
(() => {
 const {$,make,btn,only,head,show,notify,image,name,inspect,tile,trigger,options,setup,pair}=View;
 const {cards}=FIGHT_DATA;
 const arena=$('arena'),sheet=$('sheet'),key='capri.fight.last.v1';
 const zones={vg:'แวนการ์ด',f1:'หน้าซ้าย',f2:'หน้าขวา',b1:'หลังซ้าย',b2:'หลังกลาง',b3:'หลังขวา',
  hand:'มือ',ride:'ไรด์เด็ค',guard:'การ์เดียน',soul:'โซล',drop:'ดรอป',damage:'ดาเมจ',order:'ออร์เดอร์',bind:'ไบน์ด',deck:'กอง',other:'การ์ดเสริม',out:'นำออก'};
 const field=['f1','vg','f2','b1','b2','b3'],phases=['ไรด์','เมน','แบทเทิล'];
 const sideName=i=>'P'+(i+1);
 const num=n=>n.toLocaleString('en-US');
 let game=null,storageWarning=false;
 try{const saved=localStorage.getItem(key);if(saved)game=Standard.resume(saved)}catch{notify('เปิดไฟท์เดิมไม่ได้ เริ่มไฟท์ใหม่ได้เลย')}
 function setResume(){
   $('resume-box').hidden=!game||game.s.win!==null;
   if(game)$('last-match').textContent=(game.s.turn?'เทิร์น '+game.s.turn:'เปลี่ยนมือแรก')+' · '+game.s.ps.map(p=>p.name).join(' vs ');
 }
 function save(){
   try{localStorage.setItem(key,JSON.stringify(game.s))}
   catch{if(!storageWarning){storageWarning=true;notify('บันทึกไฟท์ไม่ได้ กรุณาอย่ารีเฟรชระหว่างเล่น')}}
 }
 function message(e){
   if(!sheet.open){notify(e.message);return}
   sheet.querySelector('.error')?.remove();const alert=make('p','error',e.message);alert.role='alert';sheet.querySelector('.dialog-head').after(alert);sheet.scrollTop=0;
 }
 function run(fn){
   try{fn();sheet.close();save();render()}catch(e){message(e)}
 }
 function open(title,sub){
   head(sheet,title,sub);const body=make('div','sheet-body');sheet.append(body);show(sheet);return body;
 }
 function row(...items){const r=make('div','row');r.append(...items);return r}
 function confirmStep(title,description,label,fn){
   open(title).append(make('p','muted',description),row(btn('ยกเลิก',()=>sheet.close()),btn(label,fn,'cta')));
 }
 function home(){
   $('lobby').hidden=false;arena.hidden=true;document.body.classList.remove('playing');setup();setResume();window.scrollTo(0,0)
 }
 function play(){
   $('lobby').hidden=true;arena.hidden=false;document.body.classList.add('playing');window.scrollTo(0,0);render()
 }
 $('home').onclick=home;
 $('resume').onclick=play;
 $('go').onclick=()=>{
   const start=()=>{
     try{
       game=new ($('mode').value==='rules'?Standard:Fight)(...pair());sheet.close();save();play()
     }catch(e){message(e)}
   };
   if(game&&game.s.win===null)confirmStep('เริ่มไฟท์ใหม่?','ไฟท์ที่บันทึกอยู่จะถูกแทนที่','เริ่มใหม่',start);
   else start()
 };
 function undo(){
   const b=btn('ย้อนกลับ',()=>run(()=>game.undo()),'quiet','undo');b.disabled=!game.canUndo();return b;
 }
 function history(){
   const h=open('บันทึกไฟท์','ล่าสุดอยู่ด้านบน');
   for(const t of game.s.log)h.append(make('p','entry',t))
 }
 function mulligan(){
   const s=game.s,m=s.standard?s.first^s.mull:s.mull,p=s.ps[m],list=new Set(),box=make('section','mull'+(m?' rose':''));
   const hand=make('div','mull-cards'),accept=btn('เก็บทั้ง 5 ใบ',()=>run(()=>game.mulligan([...list])),'cta');
   box.append(make('div','eyebrow',sideName(m)+'  /  '+p.name),make('h1','','เลือกใบที่จะเปลี่ยน'),
     make('p','muted','แตะเพื่อเลือกหรือยกเลิก · '+sideName(s.first)+' เริ่มก่อน'));
   p.hand.forEach(({id},i)=>{
     const cell=make('div'),b=tile(id,()=>{
       if(list.has(i))list.delete(i);else list.add(i);
       b.setAttribute('aria-pressed',String(list.has(i)));accept.textContent=list.size?'เปลี่ยน '+list.size+' ใบ':'เก็บทั้ง 5 ใบ';
     },'G'+cards[id].grade);
     b.setAttribute('aria-pressed','false');cell.append(b,btn('อ่านสกิล',()=>inspect(id),'read'));hand.append(cell);
   });
   box.append(hand,row(btn('กลับ',home,'quiet'),undo(),accept));arena.append(box);
 }
 function chooseCard(body,items,fn){
   const g=make('div','lib');
   items.forEach((c,i)=>{
     const badge=c.faceDown?'คว่ำ':cards[c.id].grade==='-'?'เครสต์':'G'+cards[c.id].grade;
     const cell=make('div');cell.append(tile(c.id,()=>fn(i),badge),btn('อ่านสกิล',()=>inspect(c.id),'read'));g.append(cell)
   });
   body.append(g);
 }
 function pile(side,z){
   const p=game.s.ps[side],a=p[z],body=open(zones[z]+' · '+a.length+' ใบ',sideName(side)+' / '+p.name);
   body.append(btn('ทุกโซน',()=>allZones(side),'quiet','grid'));
   if(game.s.standard&&z==='deck'){body.append('ไม่สามารถเปิดดูกองในโหมดกติกาพื้นฐาน');return}
   if(game.s.standard&&side!==game.s.side&&(z==='ride'||z==='hand'&&game.s.attack?.stage!=='guard')){body.append('ข้อมูลของฝ่ายรับถูกซ่อนอยู่');return}
   if(z==='deck')body.append(row(btn('จั่ว 1',()=>run(()=>game.draw(side))),btn('สับกอง',()=>run(()=>game.shuffle(side)),'quiet','shuffle'),make('span','muted','ใบบนสุดอยู่ลำดับแรก')));
   if(!game.s.standard&&z==='guard'&&a.length)body.append(btn('เก็บการ์เดียน',()=>run(()=>game.clearGuard(side))));
   if(!a.length)body.append(make('p','muted','ยังไม่มีการ์ดในโซนนี้'));
   else chooseCard(body,a,i=>unit(side,z,i));
 }
 function allZones(side){
   const p=game.s.ps[side],body=open('โซนการ์ด',sideName(side)+' / '+p.name),grid=make('div','zone-menu');
   for(const z of Object.keys(zones).filter(z=>!field.includes(z))){
     const b=btn(zones[z],()=>pile(side,z));b.append(make('b','',p[z].length));grid.append(b)
   }
   if(game.s.standard)body.append(grid);else body.append(row(btn('จั่ว 1',()=>run(()=>game.draw(side))),btn('สับกอง',()=>run(()=>game.shuffle(side)),'quiet','shuffle'),energy(side)),grid);
 }
 function energy(side){if(game.s.standard)return make('b','metrics','EN '+game.s.ps[side].energy+' / 10');
   const b=row(btn('−',()=>run(()=>game.energy(side,-1))),make('b','','EN '+game.s.ps[side].energy),btn('+',()=>run(()=>game.energy(side,1))));
   b.classList.add('energy');b.children[0].title='ลดเอเนอร์จี';b.children[2].title='เพิ่มเอเนอร์จี';return b;
 }
 function move(side,z,i,to,top=false){
   const p=game.s.ps[side],c=p[z][i];
   if(game.s.standard&&z==='ride'&&to==='vg'&&c.id==='DZ-SS22/295'&&p.vg[0].id==='DZ-SS22/308'&&p.soul.some(x=>x.id==='DZ-SS22/324'))return run(()=>game.move(side,z,i,to));
   if(z==='ride'&&to==='vg'){
     const b=open('เลือกทิ้งจากมือ 1 ใบ','ไรด์ · '+name(c.id));
     if(!p.hand.length)b.append(make('p','muted','ไม่มีการ์ดในมือสำหรับจ่ายคอสต์'));
     chooseCard(b,p.hand,j=>run(()=>game.move(side,z,i,to,{discard:j})));return;
   }
   const commit=()=>run(()=>game.move(side,z,i,to,{top}));
   if(field.includes(to)&&to!=='vg'&&p[to].length){
     confirmStep('คอลทับยูนิตเดิม?',name(p[to][0].id)+' จะลงดรอป','คอลทับ',commit);return;
   }
   commit()
 }
 function unit(side,z,i=0){
   const s=game.s,p=s.ps[side],c=p[z][i],d=cards[c.id],on=field.includes(z);
   const b=open(name(c.id),sideName(side)+' / '+zones[z]+' · '+c.id);
   const pic=btn('',()=>inspect(c.id),'big-pic'),actions=make('div','actions');
   pic.append(image(c.id));const wrap=make('div','unit-wrap');wrap.append(pic,actions);b.append(wrap);
   const stats=['G'+d.grade,'พลัง '+num(Standard.power(c)),'ชิลด์ '+d.shield,trigger(c.id)].filter(Boolean).join(' · ');
   actions.append(make('b','metrics',stats),row(btn('อ่านสกิล',()=>inspect(c.id),'quiet','list'),btn('โซน'+zones[z],()=>on?allZones(side):pile(side,z),'quiet','grid')));
   if(c.id==='DZ-SS19/005'){actions.append(make('p','muted',p.crest?'เปิดใช้เครสต์แล้ว':'เปิดใช้เมื่อไรด์ครั้งแรก'));return}
   if(s.standard){
     const own=side===s.side,a=s.attack;
     if(z==='hand'&&((own&&s.phase===1&&c.id==='DZ-SS22/418')||(!own&&a?.stage==='guard'&&c.id==='DZ-SS22/423')))actions.append(btn('เล่น Regalis Piece',()=>run(()=>game.regalis(side,z,i)),'cta'));
     if(!own&&a?.stage==='guard'&&(z==='hand'||(['f1','f2'].includes(z)&&a.target!==z&&d.grade==='2'))){
       actions.append(btn(z!=='hand'?'อินเตอร์เซปต์':Standard.pg(c)?'เพอร์เฟกต์การ์ด':'การ์ด +'+d.shield,()=>{
         if(Standard.pg(c)&&p.hand.length>=3){
           const choices=p.hand.filter(x=>x!==c);
           chooseCard(open('ทิ้งอีก 1 ใบเพื่อป้องกัน'),choices,j=>run(()=>game.move(side,z,i,'guard',{discard:p.hand.indexOf(choices[j])})))
         }else run(()=>game.move(side,z,i,'guard'))
       },'cta'))
     }
     if(!own)return;
     if(!s.phase&&['hand','ride'].includes(z)&&p.rideTurn!==s.turn&&+d.power>0)actions.append(btn('ไรด์',()=>move(side,z,i,'vg'),'cta'));
     if(s.phase===1&&z==='hand'&&+d.power>0){
       const grid=make('div','positions');
       for(const k of field){const spot=btn(k==='vg'?'V':zones[k]+(p[k].length?' •':''),()=>move(side,z,i,k));spot.disabled=k==='vg';grid.append(spot)}
       actions.append('คอลลงช่องที่เลือก',grid)
     }
     const dest=({f1:'b1',f2:'b3',b1:'f1',b3:'f2'})[z];
     if(s.phase===1&&dest)actions.append(btn('สลับกับ'+zones[dest],()=>run(()=>game.move(side,z,i,dest))));
     if(s.phase===2&&!a&&!c.rest&&['vg','f1','f2'].includes(z)){
       const q=s.ps[1-side],target=options(make('select'),['vg','f1','f2'].filter(k=>q[k].length).map(k=>[k,zones[k]+' · '+name(q[k][0].id)]));
       target.style.maxWidth='100%';actions.append('เป้าหมาย',target,btn('โจมตี',()=>run(()=>game.attack(z,false,target.value)),'cta'));
       const rear=p[{vg:'b2',f1:'b1',f2:'b3'}[z]][0];
       if(Standard.boost(p,rear))actions.append(btn('โจมตี + บูสต์ '+num(Standard.power(c)+Standard.power(rear)),()=>run(()=>game.attack(z,true,target.value)),'bright'))
     }
     return
   }
   if(on){
     const controls=row(btn(c.rest?'สแตนด์':'เรสต์',()=>run(()=>game.rest(side,z,i))));
     if(side===s.side&&s.phase===2&&s.turn>1&&!c.rest){
       controls.prepend(btn('โจมตี V',()=>run(()=>game.attack(z)),'cta','swords'));
       const back=p[{vg:'b2',f1:'b1',f2:'b3'}[z]]?.[0];
       if(back&&!back.rest)controls.append(btn('โจมตี + บูสต์ '+num(Standard.power(c)+Standard.power(back)),()=>run(()=>game.attack(z,true)),'cta'));
     }
     const value=make('input');value.type='number';value.value='5000';value.step=1000;value.setAttribute('aria-label','เพิ่มหรือลดพลัง');value.className='amount';
     actions.append(controls,row(value,btn('ปรับพลัง',()=>run(()=>game.buff(side,z,i,value.valueAsNumber)))),
       row(btn('−',()=>run(()=>game.crit(side,z,i,-1))),make('b','','★ '+c.crit),btn('+',()=>run(()=>game.crit(side,z,i,1)))));
   }
   if(z==='vg')return;
   if(z==='damage')actions.append(btn(c.rest?'หงาย':'คว่ำ',()=>run(()=>game.rest(side,z,i))));
   const main=row();
   if((z==='ride'||z==='hand')&&d.power!=='-')main.append(btn('ไรด์',()=>move(side,z,i,'vg'),z==='ride'?'cta':'quiet'));
   if(z==='hand')main.append(btn('การ์ด +'+d.shield,()=>move(side,z,i,'guard'),side!==s.side?'cta':'quiet'));
   if(z==='ride'&&d.power==='-')main.append(btn('เข้าโซล',()=>move(side,z,i,'soul'),'cta'));
   actions.append(main);
   if(z!=='ride'){
     const positions=make('div','positions');
     for(const dest of field){
       const spot=btn(dest==='vg'?'V':zones[dest],()=>move(side,z,i,dest));
       spot.disabled=dest==='vg'||dest===z;if(p[dest].length&&dest!=='vg')spot.textContent+=' •';
       positions.append(spot)
     }
     actions.append(make('small','muted','เลือกช่องคอลหรือย้ายยูนิต · จุดแสดงช่องที่มีการ์ด'),positions);
   }
   const dest=make('select');dest.setAttribute('aria-label','ย้ายไปโซน');
   options(dest,Object.entries(zones).filter(([k])=>!field.includes(k)&&k!==z).map(([k,v])=>[k,k==='deck'?'ใต้กอง':v]));
   if(z!=='deck')dest.add(new Option('บนกอง','top'));
   dest.value=z==='drop'?'hand':z==='ride'?'soul':'drop';
   actions.append(row(dest,btn('ย้ายไปโซน',()=>move(side,z,i,dest.value==='top'?'deck':dest.value,dest.value==='top'))));
 }
 function check(damage){
   const s=game.s,side=damage?1-s.side:s.side,p=s.ps[side],c=game.peek(damage),t=Fight.trigger(c);
   const body=open(trigger(c.id)||'ไม่มีทริกเกอร์',sideName(side)+' · '+(damage?'ดาเมจเช็ก':'ไดรฟ์เช็ก'));
   const content=make('div','unit-wrap'),actions=make('div','actions');
   content.append(tile(c.id,()=>inspect(c.id)),actions);body.append(content);
   const picks={};
   function target(k,desc,items){
     const label=make('label','',desc),select=options(make('select'),items);picks[k]=select;label.append(select);actions.append(label)
   }
   const occupied=['vg','f1','f2','b1','b2','b3'].filter(z=>p[z].length).map(z=>[z,zones[z]+' · '+name(p[z][0].id)]);
   if(t&&t!=='front')target('power',t==='over'?'รับพลัง +100 ล้าน':'รับพลัง +10,000',occupied);
   if(s.standard&&!damage&&c.id==='DZ-SS22/417')target('extra','เลือกยูนิตรับพลังเพิ่มอีก 100 ล้าน',occupied);
   if(s.standard&&!damage&&c.id==='DZ-SS22/328')target('crit','เลือกยูนิตรับคริติคอล +1',occupied);
   if(t==='critical')target('crit','รับคริติคอล +1',occupied);
   if((t==='heal'||s.standard&&!damage&&c.id==='DZ-SS22/328')&&p.damage.length&&p.damage.length>=s.ps[1-side].damage.length)
     target('heal','เลือกใบที่จะฮีล',p.damage.map((v,i)=>[i,(i+1)+' · '+(v.rest?'คว่ำ · ':'')+name(v.id)]));
   if(t==='front')actions.append(make('p','','แถวหน้าทุกใบได้รับพลัง +10,000'));
   if(t==='over'||t==='draw')actions.append(make('p','','จั่วเพิ่ม 1 ใบ'+(t==='over'&&!damage&&!s.standard?' · จัดการผลเพิ่มเติมเอง':'')));
   actions.append(make('p','muted',t==='over'?'นำการ์ดใบนี้ออก':damage?'การ์ดใบนี้เข้าโซนดาเมจ':'การ์ดใบนี้ขึ้นมือ'),
     btn('ยืนยันผลเช็ก',()=>run(()=>game.check(damage,{extra:picks.extra?.value,power:picks.power?.value,crit:picks.crit?.value,heal:Number(picks.heal?.value||0)})),'cta'));
 }
 function mat(side){
   const s=game.s,p=s.ps[side],active=s.side===side;
   const panel=make('section','half'+(side?' rose':'')+(active?' own':' rival'));
   const stats=make('div','player-info'),identity=make('div','identity'),dots=btn('',()=>pile(side,'damage'),'dots');
   dots.setAttribute('aria-label','ดาเมจ '+p.damage.length+' จาก '+Fight.damageLimit(p));
   for(let i=0;i<Fight.damageLimit(p);i++)dots.append(make('i',p.damage[i]?.rest?'down':p.damage[i]?'hit':''));
   identity.append(make('strong','player',sideName(side)),make('b','',p.name));
   const hand=btn('มือ '+p.hand.length,()=>pile(side,'hand')),deck=btn('กอง '+p.deck.length,()=>pile(side,'deck'));
   stats.append(identity,dots,energy(side),row(hand,deck));
   const surface=make('div','surface');
   for(const z of active?field:[...field].reverse()){
     const c=p[z][0];
     if(!c){surface.append(make('div','empty',zones[z]));continue}
     const b=btn('',()=>unit(side,z),'placed'+(c.rest?' rest':'')+(z==='vg'?' vanguard':''));
     b.append(image(c.id),make('span','power',num(Standard.power(c))+' ★'+c.crit));
     b.title=zones[z]+' · '+name(c.id);surface.append(b)
   }
   const rack=make('div','rack');
   for(const z of ['ride','soul','drop','guard']){
     const b=btn(zones[z],()=>pile(side,z));b.append(make('b','',p[z].length));rack.append(b);
   }
   rack.append(btn('ทุกโซน',()=>allZones(side),'more-zones','grid'));
   panel.append(stats,surface,rack);return panel;
 }
 function commands(){
   const s=game.s,p=s.ps[s.side],q=s.ps[1-s.side],box=make('aside','commands');
   const phase=make('div','phase');
   phases.forEach((text,i)=>phase.append(make('span',s.phase===i?'current':'',text)));
   const next=btn(s.phase===2?'จบเทิร์น':'ไปช่วง'+phases[s.phase+1],()=>run(()=>s.phase===2?game.endTurn():game.nextPhase()),'cta','forward');
   box.append(phase);
   if(s.standard){
     const a=s.attack;
     if(a){
       const v=Standard.compare(s);
       box.append(make('b','',zones[a.target]+' · '+num(v.atk)+' vs '+(a.perfect?'PG':num(v.def))));
       if(a.stage==='guard'){
         const idx=q.drop.findIndex(c=>c.uid===a.fromDrop);
         if(idx>=0)box.append(btn('ใช้สกิล DZ-SS22/423 จากดรอป',()=>run(()=>game.regalis(1-s.side,'drop',idx))));
         box.append(btn('มือฝ่ายรับ · ป้องกัน',()=>pile(1-s.side,'hand'),'bright'));
         for(const z of ['f1','f2'])if(z!==a.target&&cards[q[z][0]?.id]?.grade==='2')box.append(btn('อินเตอร์เซปต์ '+zones[z],()=>run(()=>game.move(1-s.side,z,0,'guard'))));
         box.append(btn('จบการป้องกัน',()=>run(()=>game.pass()),'cta'));
       }else if(a.stage==='drive')box.append(btn('ไดรฟ์เช็ก · เหลือ '+a.drives,()=>check(false),'cta'));
       else box.append(btn('ดาเมจเช็ก · เหลือ '+a.remaining,()=>check(true),'danger'));
       return box
     }
     if(!s.phase){
       const i=p.ride.findIndex(c=>+cards[c.id].grade===+cards[p.vg[0].id].grade+1&&+cards[c.id].power>0);
       if(i>=0&&s.turn!==p.rideTurn)box.append(btn('ไรด์ G'+cards[p.ride[i].id].grade,()=>move(s.side,'ride',i,'vg'),'bright'));
       if(p.vg[0].id==='DZ-SS22/416')p.ride.forEach((v,j)=>{
         if(v.id==='DZ-SS19/005')return;
         box.append(btn('เข้าเมน + กอสเปล G'+cards[v.id].grade,()=>{
           if(p.gospels!==2)return run(()=>game.gospel(j));
           const b=open('ไรด์เซฟิโรกิลาและเลือกช่องวางมาร์กเกอร์');
           for(const k of field.filter(k=>k!=='vg'))b.append(btn(zones[k],()=>run(()=>game.gospel(j,k))));
           b.append(btn('ไม่ไรด์',()=>run(()=>game.gospel(j))))
         }))
       })
     }
     if(s.phase===1&&p.crest&&!p.generator&&p.energy>=7)box.append(btn('EN 7 · จั่ว 1',()=>run(()=>game.generator())));
     if(s.phase===1&&s.turn===1)box.append(btn('จบเทิร์นแรก',()=>run(()=>game.endTurn()),'cta'));else box.append(next);
     box.append(make('small','muted',['เลือกไรด์หรือเข้าเมน','แตะการ์ดในมือเพื่อคอล','เลือกยูนิตแถวหน้าเพื่อโจมตี'][s.phase]));
     return box
   }
   if(s.phase===0){
     const i=p.ride.findIndex(c=>+cards[c.id].grade===+cards[p.vg[0].id].grade+1&&cards[c.id].power!=='-');
     if(i>=0&&s.turn!==p.rideTurn)box.append(btn('ไรด์ G'+cards[p.ride[i].id].grade,()=>move(s.side,'ride',i,'vg'),'bright'));
     else box.append(btn('ดูไรด์เด็ค',()=>pile(s.side,'ride')));
   }
   if(s.phase===2&&s.turn>1){
     const a=s.attack,attacker=a&&p[a.z]?.[0];
     if(attacker&&attacker.uid===a.uid){
       const boost=field.map(z=>p[z][0]).find(c=>c&&c.uid===a.booster);
       const atk=Standard.power(attacker)+Standard.power(boost);
       const def=Standard.power(q.vg[0])+q.guard.reduce((v,c)=>v+(Number(cards[c.id].shield)||0),0);
       const vs=make('div','compare');
       vs.append(make('b','','โจมตี '+num(atk)+' ★'+attacker.crit),make('b','','ป้องกัน '+num(def)));
       box.append(vs);
     }
     box.append(btn('ไดรฟ์เช็ก',()=>check(false),'bright'),btn('ดาเมจคู่แข่ง',()=>check(true),'danger'),
        btn('มือคู่แข่ง · ป้องกัน',()=>pile(1-s.side,'hand')));
     if(q.guard.length)box.append(btn('เก็บการ์เดียน · '+num(q.guard.reduce((v,c)=>v+(+cards[c.id].shield||0),0)),()=>run(()=>game.clearGuard(1-s.side))));
   }else box.append(btn('จั่ว 1 ใบ',()=>run(()=>game.draw(s.side))));
   box.append(next);
   if(s.phase!==2)box.append(btn('จบเทิร์น',()=>confirmStep('จบเทิร์นเลยไหม?','ข้ามช่วงที่เหลือแล้วส่งต่อให้คู่แข่ง','จบเทิร์น',()=>run(()=>game.endTurn())),'quiet'));
   const advice=['กดไรด์แล้วเลือกการ์ดที่จะทิ้ง หรือไรด์จากมือ','เลือกใบในมือเพื่อคอลลงช่องที่ต้องการ',s.turn===1?'ผู้เล่นคนแรกโจมตีไม่ได้ในเทิร์นแรก':'เลือกยูนิตโจมตี แล้วเช็กและตัดสินผลเอง'];
   box.append(make('small','muted',advice[s.phase]));
   return box;
 }
 function render(){
   const s=game.s;arena.replaceChildren();
   if(!s.turn){mulligan();return}
   const bar=make('div','scorebar') ,p=s.ps[s.side];
   bar.append(only('กลับเลือกคู่ดวล',home,'home','quiet'),make('b','turn',(s.standard?'':'อิสระ · ')+'T'+s.turn+' · '+sideName(s.side)),btn(s.log[0],history,'shortlog'),only('ประวัติไฟท์',history,'list'),undo());
   arena.append(bar);
   if(s.win!==null){
     const end=make('div','outcome');end.append(make('h2','',sideName(s.win)+' ชนะ · '+s.ps[s.win].name),make('p','',s.log[0]),btn('เลือกคู่ดวลใหม่',home,'cta'));arena.append(end);return;
   }
   const layout=make('div','layout'),table=make('div','table'),hand=make('div','hand');
   table.append(mat(1-s.side),mat(s.side));
   layout.append(table,commands());
   p.hand.forEach((c,i)=>{
     const b=tile(c.id,()=>unit(s.side,'hand',i),'G'+cards[c.id].grade);hand.append(b);
   });
   const scroll=make('div','hand-wrap');
   scroll.append(btn('มือ '+sideName(s.side)+' · '+p.hand.length,()=>pile(s.side,'hand'),'my-hand'),hand);
   arena.append(layout,scroll);
 }
 setResume();
})();
