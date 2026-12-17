// Local two-player practice table. Each command is a single undoable action.
(() => {
  'use strict';
  const { cards, thai } = window.FIGHT_DATA;
  const field = ['vg', 'f1', 'f2', 'b1', 'b2', 'b3'];
  const zoneNames = {
    vg:'แวนการ์ด', f1:'หน้าซ้าย', f2:'หน้าขวา', b1:'หลังซ้าย', b2:'หลังกลาง', b3:'หลังขวา',
    hand:'มือ', soul:'โซล', drop:'ดรอป', damage:'ดาเมจ', bind:'ไบน์ด', order:'ออร์เดอร์',
    guard:'การ์เดียน', ride:'ไรด์เด็ค', deck:'กอง', out:'นำออก', other:'การ์ดเสริม'
  };
  const zones = Object.keys(zoneNames);
  const triggers = { クリティカル:'critical', フロント:'front', ドロー:'draw', ヒール:'heal', オーバー:'over' };
  const copy = state => JSON.parse(JSON.stringify(state));
  const name = c => thai?.[c.id]?.name || cards[c.id].name;
  function requireValue(ok, message) {
    if (!ok) throw new Error(message);
  }
  function zone(p, z) {
    requireValue(p && zones.includes(z), 'ไม่พบโซนที่เลือก');
    return p[z];
  }
  function at(p, z, i = 0) {
    const pile = zone(p, z);
    requireValue(Number.isInteger(i) && pile[i], 'ไม่พบการ์ดที่เลือก');
    return pile[i];
  }
  function mix(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function reset(c) {
    c.rest = false;
    c.faceDown = false;
    c.crit = 1;
    c.buff = 0;
    return c;
  }
  function transfer(p, z, i, to, top = false) {
    const c = reset(p[z].splice(i, 1)[0]);
    if (top) p[to].unshift(c);
    else p[to].push(c);
    return c;
  }
  function handDraw(p) {
    requireValue(p.deck.length, 'กองการ์ดหมดแล้ว');
    return transfer(p, 'deck', 0, 'hand');
  }
  function charge(p, delta) {
    requireValue(Number.isSafeInteger(delta), 'ระบุจำนวนเอเนอร์จีเป็นตัวเลข');
    p.energy = Math.min(10, Math.max(0, p.energy + delta));
  }
  function makePlayer(d, side) {
    requireValue(d && Array.isArray(d.main) && Array.isArray(d.ride) && Array.isArray(d.other ?? []) &&
      d.main.length === 50 && d.ride.length === 5 && (d.other?.length || 0) <= 100 &&
      [...d.main, ...d.ride, ...(d.other || [])].every(id => typeof id === 'string' && Object.hasOwn(cards,id)) &&
      d.ride.includes('DZ-SS19/005') && d.ride.map(id => cards[id].grade).sort().join() === '-,0,1,2,3',
      'P' + (side+1) + ' ต้องมีเมน 50 ใบ ไรด์ G0–3 อย่างละใบ และ Energy Generator');
    const p = { name: String(d.name), energy: 0, crest: false, rideTurn: 0 };
    for (const z of zones) p[z] = [];
    let uid = side * 1000;
    const unit = id => reset({ id, uid: ++uid });
    p.deck = mix(d.main.map(unit));
    p.ride = d.ride.map(unit);
    p.other = (d.other || []).map(unit);
    p.hand = p.deck.splice(0, 5);
    transfer(p, 'ride', p.ride.findIndex(c => cards[c.id].grade === '0'), 'vg');
    return p;
  }
  function log(s, message) {
    s.log.unshift(message);
    if (s.log.length > 60) s.log.pop();
  }
  function beginTurn(s) {
    s.attack = null;
    s.turn++;
    s.phase = 0;
    const active = s.ps[s.side];
    for (const p of s.ps) {
      for (const z of field) for (const c of p[z]) {
        c.buff = 0;
        c.crit = 1;
        if (p === active) c.rest = false;
      }
    }
    handDraw(active);
    if (active.crest) charge(active, 3);
    log(s, 'เทิร์น ' + s.turn + ' · P' + (s.side+1) + ' จั่ว 1 ใบ' + (active.crest ? ' และชาร์จเอเนอร์จี' : ''));
  }
  function activateCrest(s, p) {
    if (p.crest) return;
    p.crest = true;
    if (s.ps[s.first] !== p) charge(p, 3);
  }
  function dropGuard(p) {
    while (p.guard.length) transfer(p, 'guard', 0, 'drop');
  }
  function fieldUnit(p, z, i = 0) {
    requireValue(field.includes(z), 'เลือกยูนิตในสนามก่อน');
    return at(p, z, i);
  }
  class Fight {
    constructor(deck0, deck1, first = 0) {
      requireValue(first === 0 || first === 1, 'เลือกฝ่ายที่เริ่มก่อน');
      this.s = { ps:[makePlayer(deck0,0), makePlayer(deck1,1)], first, side:first,
        turn:0, phase:0, mull:0, log:[], win:null };
      this.history = [];
    }
    static resume(state) {
      const invalid = 'ไฟท์ที่บันทึกไว้ไม่สมบูรณ์ กรุณาเริ่มไฟท์ใหม่';
      const s = typeof state === 'string' ? JSON.parse(state) : copy(state);
      requireValue(s && Array.isArray(s.ps) && s.ps.length === 2 && [0,1].includes(s.first) &&
        [0,1].includes(s.side) && [0,1,null].includes(s.win) && [0,1,2].includes(s.phase) &&
        Number.isSafeInteger(s.turn) && s.turn >= 0 && (s.turn ? s.mull === 2 : [0,1].includes(s.mull)) &&
        Array.isArray(s.log) && s.log.every(t => typeof t === 'string'), invalid);
      const seen = new Set();
      for (const p of s.ps) {
        requireValue(p && typeof p.name === 'string' && Number.isInteger(p.energy) && p.energy >= 0 &&
          p.energy <= 10 && p.vg?.length === 1, invalid);
        let count = 0;
        for (const z of zones) {
          requireValue(Array.isArray(p[z]) && (!field.includes(z) || p[z].length <= 1), invalid);
          for (const c of p[z]) {
            requireValue(c && Number.isSafeInteger(c.uid) && !seen.has(c.uid) &&
              typeof c.id === 'string' && Object.hasOwn(cards, c.id) && Number.isSafeInteger(c.buff) &&
              Number.isSafeInteger(c.crit) && typeof c.rest === 'boolean', invalid);
            seen.add(c.uid);
            count++;
          }
        }
        requireValue(count >= 55 && count <= 155, invalid);
      }
      const result = Object.create(Fight.prototype);
      result.s = s;
      result.history = [];
      return result;
    }
    static damageLimit(p) {
      const id=p.vg[0].id;
      return id==='DZ-SS22/075'||(id==='DZ-SS22/076'&&p.soul.some(c=>c.id===id)) ? 7 : 6;
    }
    static power(c) {
      return c ? (Number(cards[c.id].power) || 0) + c.buff : 0;
    }
    static trigger(c) {
      return c ? triggers[cards[c.id].trigger.split('トリガー')[0]] || '' : '';
    }
    _action(fn, mulligan = false) {
      requireValue(this.s.win === null, 'ไฟท์จบแล้ว ย้อนกลับเพื่อแก้ไข');
      requireValue(mulligan === (this.s.turn === 0), mulligan ? 'ผ่านช่วงเปลี่ยนมือแล้ว' : 'ยืนยันมือแรกทั้งสองฝั่งก่อน');
      // Work on a copy, so a rejected cost or target never consumes a card.
      const s = copy(this.s);
      fn(s);
      const lost = s.ps.findIndex(p => p.damage.length >= Fight.damageLimit(p) || !p.deck.length);
      if (lost >= 0) {
        s.win = 1-lost;
        log(s, 'P' + (s.win+1) + ' ชนะ · P' + (lost+1) +
          (!s.ps[lost].deck.length ? ' กองหมด' : ' ได้รับดาเมจครบ '+Fight.damageLimit(s.ps[lost])+' ใบ'));
      }
      this.history.push(this.s);
      if (this.history.length > 60) this.history.shift();
      return this.s = s;
    }
    canUndo() { return this.history.length > 0; }
    undo() {
      requireValue(this.canUndo(), 'ไม่มีรายการให้ย้อนกลับ');
      return this.s = this.history.pop();
    }
    mulligan(indexes = []) {
      return this._action(s => {
        const p = s.ps[s.standard ? s.first ^ s.mull : s.mull];
        const selected = new Set(indexes);
        for (const i of selected) at(p, 'hand', i);
        const back = p.hand.filter((_,i) => selected.has(i));
        p.hand = p.hand.filter((_,i) => !selected.has(i));
        for (let n = 0; n < back.length; n++) handDraw(p);
        p.deck.push(...back);
        if(back.length)mix(p.deck);
        log(s, 'P' + (s.mull+1) + ' เปลี่ยนมือ ' + back.length + ' ใบ');
        if (++s.mull === 2) beginTurn(s);
      }, true);
    }
    nextPhase() {
      return this._action(s => {
        requireValue(s.phase < 2, 'อยู่ในช่วงแบทเทิลแล้ว');
        log(s, ++s.phase === 1 ? 'เข้าสู่ช่วงเมน' : 'เข้าสู่ช่วงแบทเทิล');
      });
    }
    endTurn() {
      return this._action(s => {
        s.ps.forEach(dropGuard);
        s.side = 1-s.side;
        beginTurn(s);
      });
    }
    move(side, z, i, to, {discard, top = false} = {}) {
      return this._action(s => {
        const p = s.ps[side], c = at(p,z,i), d = cards[c.id];
        zone(p,to);
        requireValue(z !== to && z !== 'vg', 'ย้ายแวนการ์ดโดยไรด์ทับ หรือเลือกปลายทางใหม่');
        requireValue(c.id !== 'DZ-SS19/005', 'เครสต์ทำงานเมื่อไรด์ครั้งแรก');
        if (to === 'vg') {
          requireValue(z === 'ride' || z === 'hand', 'ไรด์จากมือหรือไรด์เด็ค');
          const vg = p.vg[0];
          if (z === 'ride') {
            requireValue(side === s.side && s.phase === 0 && p.rideTurn !== s.turn &&
              Number(d.grade) === Number(cards[vg.id].grade)+1 && d.power !== '-',
              'ไรด์จากไรด์เด็คได้ครั้งเดียวในช่วงไรด์ โดยเพิ่ม 1 เกรด');
            if (!(s.standard && c.id==='DZ-SS22/295' && vg.id==='DZ-SS22/308' && p.soul.some(x=>x.id==='DZ-SS22/324'))) {
            requireValue(Number.isInteger(discard) && p.hand[discard], 'เลือกการ์ดจากมือเพื่อทิ้ง 1 ใบ');
            transfer(p,'hand',discard,'drop');
            }
          }
          p.rideTurn = s.turn;
          transfer(p,'vg',0,'soul');
          activateCrest(s,p);
          if (side !== s.first && cards[vg.id].text === '【自】：このユニットがライドされた時、あなたが後攻なら、１枚引く。') {
            handDraw(p);
            log(s, 'ฝ่ายเล่นทีหลังจั่ว 1 ใบจากสกิลตัวเริ่ม');
          }
        } else if (field.includes(to) && p[to].length) {
          transfer(p,to,0,'drop');
        }
        if (field.includes(z) && field.includes(to)) {
          p[to].push(p[z].splice(i,1)[0]);
        } else transfer(p,z,i,to,top);
        if (z === 'ride' && to === 'soul' && c.id === 'DZ-SS22/422' && p.vg[0].id === 'DZ-SS22/416')
          activateCrest(s,p);
        log(s, 'P' + (side+1) + ' · ' + name(c) + ' → ' + (to==='deck' ? (top?'บนกอง':'ใต้กอง') : zoneNames[to]));
      });
    }
    rest(side,z,i = 0) {
      return this._action(s => {
        const c = at(s.ps[side],z,i);
        c.rest = !c.rest;
        if (z === 'damage') c.faceDown = c.rest;
        log(s, name(c) + ' · ' + (z === 'damage' ? (c.rest ? 'คว่ำ' : 'หงาย') : (c.rest ? 'เรสต์' : 'สแตนด์')));
      });
    }
    buff(side,z,i,delta) {
      return this._action(s => {
        const c = fieldUnit(s.ps[side],z,i);
        requireValue(Number.isSafeInteger(c.buff+delta), 'ระบุค่าพลังเป็นตัวเลข');
        c.buff += delta;
        log(s, name(c) + ' · พลัง ' + Fight.power(c));
      });
    }
    crit(side,z,i,delta) {
      return this._action(s => {
        const c = fieldUnit(s.ps[side],z,i);
        requireValue(Number.isSafeInteger(c.crit+delta) && c.crit+delta >= 0, 'คริติคอลต้องไม่น้อยกว่า 0');
        c.crit += delta;
        log(s, name(c) + ' · คริติคอล ' + c.crit);
      });
    }
    energy(side,delta) {
      return this._action(s => {
        charge(s.ps[side],delta);
        log(s, 'P' + (side+1) + ' · เอเนอร์จี ' + s.ps[side].energy);
      });
    }
    draw(side) {
      return this._action(s => { handDraw(s.ps[side]); log(s, 'P' + (side+1) + ' จั่ว 1 ใบ'); });
    }
    shuffle(side) {
      return this._action(s => { mix(s.ps[side].deck); log(s, 'P' + (side+1) + ' สับกอง'); });
    }
    clearGuard(side) {
      return this._action(s => { dropGuard(s.ps[side]); if (side!==s.side) s.attack=null; log(s, 'P' + (side+1) + ' เก็บการ์เดียนลงดรอป'); });
    }
    attack(z,boost = false) {
      return this._action(s => {
        requireValue(s.phase === 2 && s.turn > 1, 'โจมตีได้ในช่วงแบทเทิลตั้งแต่เทิร์นที่ 2');
        const p = s.ps[s.side], c = fieldUnit(p,z);
        requireValue(!c.rest, 'ยูนิตนี้เรสต์อยู่');
        c.rest = true;
        let power = Fight.power(c);
        s.attack = {z,uid:c.uid};
        if (boost) {
          const b = p[{ f1:'b1', vg:'b2', f2:'b3' }[z]]?.[0];
          requireValue(b && !b.rest, 'ไม่มียูนิตพร้อมบูสต์ในแนวนี้');
          b.rest = true;
          s.attack.booster=b.uid;
          power += Fight.power(b);
        }
        log(s, name(c) + ' โจมตี V · ' + power + ' ★' + c.crit + ' ก่อนเช็ก');
      });
    }
    peek(damage = false) {
      return this.s.ps[damage ? 1-this.s.side : this.s.side].deck[0];
    }
    check(damage = false, {power='vg',crit='vg',heal=0} = {}) {
      return this._action(s => {
        const side = damage ? 1-s.side : s.side, p = s.ps[side], c = at(p,'deck');
        const t = Fight.trigger(c);
        if (t === 'heal' && p.damage.length && p.damage.length >= s.ps[1-side].damage.length) {
          at(p,'damage',heal);
          transfer(p,'damage',heal,'drop');
        }
        transfer(p,'deck',0,t==='over' ? 'out' : damage ? 'damage' : 'hand');
        if ((t === 'draw' || t === 'over') && p.deck.length) handDraw(p);
        if (t === 'front') {
          for (const z of ['vg','f1','f2']) if (p[z].length) p[z][0].buff += 10000;
        } else if (t) {
          fieldUnit(p,power).buff += t === 'over' ? 100000000 : 10000;
          if (t === 'critical') fieldUnit(p,crit).crit++;
        }
        log(s, (damage ? 'ดาเมจ' : 'ไดรฟ์') + ' · ' + name(c) +
          (t === 'over' && !damage ? ' · ใช้ผลเพิ่มเติมเอง' : ''));
      });
    }
  }
  window.Fight = Fight;
})();
