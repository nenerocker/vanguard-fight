(()=>{
'use strict';
const Base=window.Fight,{cards}=window.FIGHT_DATA,front=['f1','vg','f2'],back=['b1','b2','b3'];
const grade=c=>Number(cards[c.id].grade),unit=c=>Number(cards[c.id].power)>0;
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
const log=(s,msg)=>{s.log.unshift(msg);s.log.length=Math.min(60,s.log.length)};
const pg=c=>cards[c.id].text.startsWith('【永】：守護者');
const draw=p=>{if(p.deck.length)p.hand.push(p.deck.shift())};
function validate(d){
 const ids=[...d.main,...d.ride],names=new Map(),types={};
 let sent=0,legal=0;
 const countries=new Set();
 for(const id of ids){
  const card=cards[id],t=Base.trigger({id});
  ensure(!id.includes('/T')&&(!d.main.includes(id)||card.grade!=='-'),'ห้ามใส่โทเคนหรือเครสต์ในเมน');
  names.set(card.name,(names.get(card.name)||0)+1);
  ensure(names.get(card.name)<=(id==='DZ-SS22/145'?16:4),'ใส่การ์ดชื่อเดียวกันเกินกำหนด · '+id);
  if(t)types[t]=(types[t]||0)+1;
  if(pg({id}))sent++;
  if(card.text.startsWith('【レガリスピース】'))legal++;
  if(card.nation&&card.nation!=='-'&&id!=='DZ-SS22/413')countries.add(card.nation);
 }
 ensure(countries.size<=1,'ตรวจเนชันของการ์ดในเด็ค');
 ensure(sent<=4&&legal<=1,'เซนติเนลไม่เกิน 4 และ Regalis Piece ไม่เกิน 1 ใบ');
 ensure(d.ride.every(id=>!Base.trigger({id})&&(id==='DZ-SS19/005'||unit({id})||(['419','421','422'].includes(id.slice(-3))&&d.ride.includes('DZ-SS22/416')))),'ตรวจชุดไรด์ ต้องใช้ยูนิตปกติ G0–3 หรือชุดกอสเปล');
 ensure(Object.values(types).reduce((a,b)=>a+b,0)===16&&Object.values(types).every(n=>n<=8)&&!(types.heal>4||types.over>1),'ใช้ทริกเกอร์ 16 ใบ ประเภทละไม่เกิน 8 ฮีลไม่เกิน 4 โอเวอร์ไม่เกิน 1');
}
function update(p){
 for(const z of [...front,...back])for(const c of p[z]){
  c.aura=front.includes(z)?(p.persona?10000:0):0;
  if(p.active&&p.rearBonus&&z!=='vg')c.aura+=10000;
  if(p.active&&p.vgBonus&&z==='vg')c.aura+=10000;
  if(p.active&&p.marker===z)c.aura+=5000;
  if(c.id==='DZ-SS22/416')c.aura+=(p.gospels||0)*2000;
 }
}
function finish(s,msg){
 const q=s.ps[1-s.side];q.drop.push(...q.guard.splice(0));s.attack=null;log(s,msg);
}
function resolve(s){
 const a=s.attack,p=s.ps[s.side],q=s.ps[1-s.side];
 if(a.drives){a.stage='drive';return}
 const {atk,def}=Standard.compare(s);
 if(a.perfect||atk<def)return finish(s,'ป้องกันสำเร็จ · '+atk+' / '+def);
 if(a.target!=='vg'){q.drop.push(...q[a.target].splice(0));return finish(s,'โจมตีฮิต · รีไทร์เรียร์การ์ด')}
 a.remaining=p[a.z][0].crit;
 if(!a.remaining)return finish(s,'ฮิต · ไม่มีดาเมจ');
 a.stage='damage';log(s,'ฮิต · รับ '+a.remaining+' ดาเมจ');
}
class Standard extends Base{
 constructor(a,b,first){super(a,b,first);validate(a);validate(b);this.s.standard=true}
 static resume(s){const game=Base.resume(s);if(game.s.standard)Object.setPrototypeOf(game,Standard.prototype);return game}
 static power(c){return Base.power(c)+(c?.aura||0)}
 static compare(s){
  const a=s.attack,p=s.ps[s.side],q=s.ps[1-s.side],b=back.map(z=>p[z][0]).find(c=>c&&c.uid===a.booster);
  return {atk:this.power(p[a.z][0])+this.power(b),def:this.power(q[a.target][0])+(a.shield||0)+q.guard.reduce((sum,c)=>sum+(+cards[c.id].shield||0),0)}
 }
 static pg=pg;
 static boost(p,c){return c&&!c.rest&&(grade(c)<=1||c.id==='DZ-SS22/145'&&p.vg[0].id==='DZ-SS22/141')}
 _action(fn,m=false){return super._action(s=>{fn(s);s.ps.forEach((p,i)=>{p.active=i===s.side;update(p)})},m)}
 endTurn(){
  ensure(!this.s.attack,'ต้องจบแบทเทิลก่อน');
  const r=super.endTurn();for(const p of r.ps){p.persona=false;p.generator=false;p.rearDrive=false;if(p.active&&p.vgBonus)p.vg[0].crit++;update(p)}return r;
 }
 nextPhase(){
  ensure(!(this.s.turn===1&&this.s.phase===1),'เทิร์นแรกไม่มีแบทเทิล');
  return super.nextPhase()
 }
 gospel(i,slot){
  return this._action(s=>{
   const p=s.ps[s.side],c=p.ride[i];
   ensure(!s.phase&&p.vg[0].id==='DZ-SS22/416'&&['419','421','422'].includes(c?.id.slice(-3)),'เลือกกอสเปลตอนเข้าเมน');
   p.soul.push(...p.ride.splice(i,1));p.gospels=(p.gospels||0)+1;s.phase=1;
   if(p.gospels===1){p.crest=true;if(s.first!==s.side)p.energy=3}
   if(p.gospels===3&&slot){
    ensure([...back,'f1','f2'].includes(slot),'เลือกช่องมาร์กเกอร์');
    const find=a=>a.findIndex(v=>v.id==='DZ-SS22/414'),pile=find(p.hand)>=0?p.hand:p.deck;
    if(find(pile)>=0){
     p.soul.push(p.vg.pop());p.vg.push(...pile.splice(find(pile),1));p.marker=slot;
     if(pile===p.deck)for(let n=pile.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[pile[n],pile[j]]=[pile[j],pile[n]]}
    }
   }
   log(s,'เข้าเมน · เก็บกอสเปล '+p.gospels+' ใบ')
  })
 }
 regalis(side,z,i){
  return this._action(s=>{
   const p=s.ps[side],c=p[z]?.[i],a=s.attack;
   ensure(c&&['hand','drop'].includes(z),'เลือกการ์ดจากมือหรือดรอป');
   if(c.id==='DZ-SS22/423'&&z==='drop'){
    ensure(side!==s.side&&a?.stage==='guard'&&a.fromDrop===c.uid,'ใช้จากดรอปเมื่อถูกโจมตีเท่านั้น');
    a.shield=(a.shield||0)+5000*grade(p[a.target][0]);p.out.push(...p.drop.splice(i,1));log(s,'นำการ์ดออกจากดรอปเพื่อเพิ่มพลังป้องกัน');return
   }
   ensure(z==='hand'&&!p.regalis&&grade(p.vg[0])>=grade(c),'ตรวจเกรดและการใช้ Regalis Piece ไฟท์ละครั้ง');
   if(c.id==='DZ-SS22/418'){
    ensure(s.phase===1&&side===s.side&&grade(p.vg[0])===3&&p.rideTurn!==s.turn,'ใช้ในเมนเมื่อแวนการ์ด G3 และยังไม่ได้ไรด์เทิร์นนี้');
    p.persona=true;draw(p);log(s,'เพอร์โซนาไรด์ · จั่ว 1 แถวหน้า +10,000')
   }else{
    ensure(c.id==='DZ-SS22/423'&&side!==s.side&&a?.stage==='guard','ใช้เมื่อป้องกันเท่านั้น');
    a.shield=(a.shield||0)+10000;log(s,'พลังป้องกัน +10,000')
   }
   p.regalis=true;p.drop.push(...p.hand.splice(i,1))
  })
 }
 generator(){return this._action(s=>{
  const p=s.ps[s.side];ensure(p.crest&&s.phase===1&&!p.generator&&p.energy>=7,'ใช้ได้ครั้งเดียวในเมนเมื่อมี EN 7');
  p.energy-=7;p.generator=true;draw(p);log(s,'Energy Blast 7 · จั่ว 1 ใบ')
 })}
 move(side,z,i,to,opt={}){
  const s=this.s,p=s.ps[side],c=p[z]?.[i],v=p.vg[0],g=v.id==='DZ-SS22/416'?p.gospels||0:grade(v);
  ensure(c&&unit(c),'เลือกยูนิตสำหรับคำสั่งนี้');
  if(to==='guard')return this._action(r=>{
   const q=r.ps[side],a=r.attack;
   ensure(side!==r.side&&a?.stage==='guard','ป้องกันได้เฉพาะช่วงการ์ดของฝ่ายรับ');
   ensure(z==='hand'||(['f1','f2'].includes(z)&&z!==a.target&&grade(c)===2),'อินเตอร์เซปต์ด้วย G2 แถวหน้าที่ไม่ถูกโจมตี');
   if(pg(c)){
    if(q.hand.length>=3){
     ensure(Number.isInteger(opt.discard)&&q.hand[opt.discard]&&opt.discard!==i,'เลือกทิ้งการ์ดอื่น 1 ใบ');
     q.drop.push(...q.hand.splice(opt.discard,1));if(opt.discard<i)i--;
    }
    a.perfect=true;
   }
   q.guard.push(...q[z].splice(i,1));log(r,pg(c)?'เพอร์เฟกต์การ์ด':'เพิ่มการ์เดียน')
  });
  ensure(side===s.side,'ยังไม่ใช่เทิร์นของฝ่ายนี้');
  if(to==='vg'){
   ensure(!s.phase&&p.rideTurn!==s.turn&&(z==='hand'||z==='ride')&&(grade(c)===g||grade(c)===g+1),'ไรด์ครั้งเดียวในช่วงไรด์ เกรดเท่าเดิมหรือสูงขึ้น 1');
   ensure(c.id!=='DZ-SS22/075'||['DZ-SS22/075','DZ-SS22/076'].includes(v.id),'ต้องไรด์ทับกรีดอน G3');
   const r=super.move(side,z,i,to,opt),q=r.ps[side];
   if(q.vgBonus)q.vg[0].crit++;
   if(z==='hand'&&g===3&&cards[c.id].name===cards[v.id].name){q.persona=true;draw(q);update(q);log(r,'เพอร์โซนาไรด์ · จั่ว 1 แถวหน้า +10,000')}
   return r
  }
  ensure(s.phase===1&&['f1','f2',...back].includes(to),'คอลหรือสลับช่องในเมนเฟสเท่านั้น');
  if(z==='hand'){ensure(grade(c)<=g,'เกรดสูงกว่าแวนการ์ด');return super.move(side,z,i,to)}
  ensure(({f1:'b1',b1:'f1',f2:'b3',b3:'f2'})[z]===to,'สลับได้เฉพาะหน้าและหลังในแนวเดียวกัน');
  return this._action(r=>{const q=r.ps[side];[q[z],q[to]]=[q[to],q[z]];log(r,'สลับตำแหน่งเรียร์การ์ด')})
 }
 attack(z,boost=false,target='vg'){
  const s=this.s,p=s.ps[s.side],q=s.ps[1-s.side];
  ensure(!s.attack&&front.includes(z)&&front.includes(target)&&q[target].length,'เลือกยูนิตแถวหน้าและจบแบทเทิลเดิมก่อน');
  ensure(!boost||Standard.boost(p,p[back[front.indexOf(z)]][0]),'ยูนิตนี้บูสต์ไม่ได้');
  const r=super.attack(z,boost),g=grade(p[z][0]);
  Object.assign(r.attack,{target,fromDrop:q.drop.find(c=>c.id==='DZ-SS22/423')?.uid,stage:'guard',drives:z!=='vg'&&!p.rearDrive?0:g===4?3:g>=3?2:1});
  r.log[0]=FIGHT_DATA.thai[p[z][0].id].name+' โจมตี '+FIGHT_DATA.thai[q[target][0].id].name;
  return r
 }
 pass(){return this._action(s=>{ensure(s.attack?.stage==='guard','ยังไม่ถึงช่วงการ์ด');log(s,'จบการป้องกัน');resolve(s)})}
 peek(damage=false){
  ensure(this.s.attack?.stage===(damage?'damage':'drive'),'ยังเช็กไม่ได้');return super.peek(damage)
 }
 check(damage=false,opt={}){
  const card=this.peek(damage);const s=super.check(damage,opt),a=s.attack;
  if(s.win!==null)return s;
  if(!damage&&Base.trigger(card)==='over'){
   const p=s.ps[s.side],q=s.ps[1-s.side],v=p.vg[0];
   switch(card.id.slice(-3)){
    case '055':v.rest=false;break;
    case '121':p.vgBonus=true;v.crit++;break;
    case '188':for(const z of front){const c=p[z][0];if(c){c.buff+=Standard.power(c);c.crit*=2}}break;
    case '258':p.rearDrive=true;break;
    case '328':draw(p);p[opt.crit||'vg'][0].crit++;for(const z of front)if(p[z].length)p[z][0].buff+=10000;
     if(p.damage.length&&p.damage.length>=q.damage.length)p.drop.push(...p.damage.splice(opt.heal||0,1));break;
    case '417':p[opt.extra||'vg'][0].buff+=100000000;break;
    default:p.rearBonus=true;
   }
   update(p);s.log[0]=s.log[0].replace('ใช้ผลเพิ่มเติมเอง','ใช้ผลเพิ่มเติมแล้ว');
   if(!p.deck.length){s.win=1-s.side;log(s,'กองหมด');return s}
  }
  if(damage){if(!--a.remaining)finish(s,'รับดาเมจครบแล้ว')}
  else{a.drives--;resolve(s)}
  return s
 }
 deny(){throw Error('คำสั่งนี้ใช้ได้ในโต๊ะอิสระเท่านั้น')}
}
for(const k of ['energy','draw','shuffle','rest','buff','crit','clearGuard'])Standard.prototype[k]=Standard.prototype.deny;
window.Standard=Standard;
})();
