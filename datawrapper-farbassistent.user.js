// ==UserScript==
// @name         Datawrapper – Farbassistent
// @namespace    https://datawrapper.de/
// @version      1.0.1
// @description  Interaktiver Farbkreis, Farbharmonien, Kontrastprüfung und kopierbare Hex-Codes.
// @match        https://app.datawrapper.de/*
// @match        https://app.datawrapper.com/*
// @run-at       document-idle
// @noframes
// @grant        GM_setClipboard
// @homepageURL  https://thisisbert.github.io/Spektrum-Userscripts/
// @supportURL   https://github.com/ThisIsBert/Spektrum-Userscripts/issues
// @updateURL    https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/datawrapper-farbassistent.user.js
// @downloadURL  https://raw.githubusercontent.com/ThisIsBert/Spektrum-Userscripts/main/datawrapper-farbassistent.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (document.getElementById('dw-farbassistent-host')) return;
  const KEY = 'dw-farbassistent-v1';
  const defaults = { hex: '#15607A', mode: 'complement', bg: '#FFFFFF', open: false, pos: null };
  const modes = {
    complement: ['Komplementär', 'Zwei gegenüberliegende Farbtöne (180°).\nFür zwei gegensätzliche Gruppen oder gezielte Hervorhebungen.', [0, 180]],
    split: ['Geteiltes Komplement', 'Zwei Nachbarn der Gegenfarbe (150° und 210°).\nFür eine Hauptfarbe und zwei etwas weniger harte Akzentfarben.', [0, 150, 210]],
    triad: ['Triade', 'Drei gleichmäßig verteilte Farbtöne (120°).\nFür drei gleichrangige Kategorien ohne natürliche Reihenfolge.', [0, 120, 240]],
    analogous: ['Analog', 'Drei benachbarte Farbtöne (±30°).\nFür verwandte Gruppen oder einen ruhigen Gesamteindruck.', [0, -30, 30]],
    tetrad: ['Tetrade (Rechteck)', 'Zwei Paare von Komplementärfarben.\nFür vier Kategorien, die sich in zwei Gegensatzpaare gliedern.', [0, 60, 180, 240]],
    square: ['Tetrade (Quadrat)', 'Vier Farbtöne im Abstand von 90°.\nFür vier gleichrangige Kategorien mit unterschiedlichen Farbtönen.', [0, 90, 180, 270]],
    mono: ['Monochrom', 'Fünf Helligkeitsstufen desselben Farbtons.\nFür geordnete Werte von niedrig bis hoch, etwa auf Choroplethenkarten.'],
    diverging: ['Divergierend', 'Zwei Gegenfarben mit heller, neutraler Mitte.\nFür Abweichungen von einem Referenzwert, etwa Gewinn und Verlust.'],
    contrast: ['Helligkeitskontrast', 'Gegenfarbe mit möglichst 3:1 Kontrast zur Basis, dazu Schwarz und Weiß.\nFür deutlich abgesetzte grafische Elemente oder Beschriftungen.']
  };
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const wrap = h => ((h % 360) + 360) % 360;
  function norm(v) {
    let x = String(v ?? '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(x)) x = x.split('').map(c => c+c).join('');
    return /^[0-9a-f]{6}$/i.test(x) ? '#' + x.toUpperCase() : null;
  }
  function rgb(hex) { return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255); }
  function toHsl(hex) {
    const [r,g,b] = rgb(hex), max = Math.max(r,g,b), min = Math.min(r,g,b), d = max-min;
    const l = (max+min)/2;
    let h = 0, s = 0;
    if (d) {
      s = d/(1-Math.abs(2*l-1));
      h = 60*(max===r ? (g-b)/d : max===g ? (b-r)/d+2 : (r-g)/d+4);
    }
    return [wrap(h),s*100,l*100];
  }
  function toHex(h,s,l) {
    h=wrap(h); s=clamp(s,0,100)/100; l=clamp(l,0,100)/100;
    const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
    const a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
    return '#'+a.map(v=>Math.round(clamp(v+m,0,1)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function lum(hex) {
    const [r,g,b]=rgb(hex).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function ratio(a,b) { const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
  function ink(hex) { return ratio(hex,'#000000')>=ratio(hex,'#FFFFFF')?'#000000':'#FFFFFF'; }
  function palette(base,hsl,mode) {
    const [h,s,l]=hsl;
    const shifted = (d,sl=s,ll=l)=>toHex(h+d,sl,ll);
    const entry=(hex,name,hue=null)=>({hex,name,hue});
    const first=entry(base,'Basis',h);
    if (mode==='mono') {
      const levels=[l*.35,l*.68,l,l+(100-l)*.33,l+(100-l)*.66];
      // For black/white distribute levels over the full range instead of repeating the extreme.
      if(l<1||l>99) return [0,25,50,75,100].map((v,i)=>entry(v===l?base:shifted(0,s,v),(i===0&&l<1)||(i===4&&l>99)?'Basis':'Stufe '+(i+1),h));
      return levels.map((v,i)=>i===2?first:entry(shifted(0,s,v),'Stufe '+(i+1),h));
    }
    if (mode==='diverging') {
      return [first,entry(shifted(0,s*.65,l+(100-l)*.55),'Hell',h),entry('#F2F2F2','Neutral'),entry(shifted(180,s*.65,l+(100-l)*.55),'Hell',wrap(h+180)),entry(shifted(180),'Gegenfarbe',wrap(h+180))];
    }
    if (mode==='contrast') {
      let best=shifted(180,Math.max(35,s)), distance=Infinity;
      for(let v=0;v<=100;v++) {
        const candidate=shifted(180,Math.max(35,s),v);
        if(ratio(base,candidate)>=3 && Math.abs(v-l)<distance) {best=candidate;distance=Math.abs(v-l);}
      }
      return [first,entry(best,'Kontrastfarbe',wrap(h+180)),entry('#000000','Schwarz'),entry('#FFFFFF','Weiß')];
    }
    return modes[mode][2].map((d,i)=>i===0?first:entry(shifted(d),mode==='complement'?'Gegenfarbe':`${d>0?'+':''}${d}°`,wrap(h+d)));
  }
  let saved={}; try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{}
  let state={...defaults,...saved};
  state.hex=norm(state.hex)||defaults.hex; state.bg=norm(state.bg)||defaults.bg;
  if(!Object.prototype.hasOwnProperty.call(modes,state.mode)) state.mode=defaults.mode;
  let hsl=toHsl(state.hex);
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}

  const host=document.createElement('div'); host.id='dw-farbassistent-host';
  Object.assign(host.style,{position:'fixed',zIndex:'2147483647',right:'20px',bottom:'20px',width:'max-content',maxWidth:'calc(100vw - 16px)'});
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`
  <style>
    :host{all:initial; color-scheme:light; font:13px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:#202a35}
    *,*:before,*:after{box-sizing:border-box} button,input,select{font:inherit;color:inherit} button{cursor:pointer} button:focus-visible,input:focus-visible,select:focus-visible,[tabindex]:focus-visible{outline:2px solid #087caa;outline-offset:3px}
    [hidden]{display:none!important} #shell{width:350px;max-width:calc(100vw - 16px);background:#fff;border:1px solid #cbd5df;border-radius:12px;box-shadow:0 6px 26px #162b4430;overflow:hidden}
    #shell.closed{width:max-content} header{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#20384b;color:white;cursor:grab;touch-action:none;user-select:none} header:active{cursor:grabbing} header strong{font-size:13px;letter-spacing:.015em} header .spacer{flex:1} header button{border:0;background:#ffffff20;color:white;border-radius:5px;width:28px;height:25px;font-size:17px;line-height:1} header button:hover{background:#ffffff40}
    #body{padding:12px;overflow:auto;max-height:calc(100vh - 66px);display:flex;flex-direction:column;gap:11px}
    .label{font-size:11px;font-weight:650;color:#536273;display:block;margin-bottom:4px} .line{display:flex;align-items:center;gap:7px} input[type=text],select{border:1px solid #b9c6d1;border-radius:5px;background:#fff;min-width:0;padding:6px 8px} input.hex{width:105px;font:13px ui-monospace,SFMono-Regular,Consolas,monospace;text-transform:uppercase} input[aria-invalid=true]{border-color:#bd3434;background:#fff4f4} input[type=color]{padding:0;border:1px solid #b9c6d1;border-radius:5px;width:34px;height:32px;background:transparent;cursor:pointer} input[type=color]::-webkit-color-swatch-wrapper{padding:2px} input[type=color]::-webkit-color-swatch{border:0;border-radius:3px} input[type=color]::-moz-color-swatch{border:0;border-radius:3px}
    .small{border:1px solid #c5d0da;background:#f5f8fa;border-radius:5px;padding:6px 8px;font-size:12px;white-space:nowrap} .small:hover{background:#e8eff4} .grow{flex:1;min-width:0} select{width:100%} .hint{color:#5d6b79;font-size:11px;line-height:1.35;margin:0} .picker{display:flex;align-items:center;gap:13px}
    #wheel{flex:none;width:130px;height:130px;border-radius:50%;position:relative;cursor:crosshair;touch-action:none;background:conic-gradient(#f00 0deg,#ff0 60deg,#0f0 120deg,#0ff 180deg,#00f 240deg,#f0f 300deg,#f00 360deg);box-shadow:inset 0 0 0 1px #0001} #wheel:before{content:'';position:absolute;inset:23%;background:#fff;border-radius:50%;box-shadow:0 0 0 1px #0001;pointer-events:none} #wheelcenter{position:absolute;inset:31%;border-radius:50%;box-shadow:0 0 0 1px #0002;pointer-events:none} #markers{position:absolute;inset:0;pointer-events:none} .dot{position:absolute;width:13px;height:13px;border:2px solid #fff;box-shadow:0 0 0 1px #0009;border-radius:50%;transform:translate(-50%,-50%)} .dot.base{width:17px;height:17px;border-width:3px;z-index:1}
    .sliders{flex:1;min-width:0;display:grid;gap:7px} .sliderlabel{display:flex;justify-content:space-between;font-size:11px;color:#536273} input[type=range]{width:100%;margin:2px 0;accent-color:#20384b;height:15px;cursor:pointer} .palette{display:grid;gap:6px} .swatchrow{display:grid;grid-template-columns:32px minmax(0,1fr) 64px 32px;gap:7px;align-items:center;border:1px solid #dfe5eb;border-radius:6px;padding:4px 5px} .chip{width:32px;height:32px;border:1px solid #0002;border-radius:4px;display:grid;place-items:center;font-size:14px;font-weight:700;cursor:pointer} .hexbutton{padding:0;text-align:left;background:none;border:0;display:block;font:12px ui-monospace,SFMono-Regular,Consolas,monospace;white-space:nowrap} .hexbutton:hover{text-decoration:underline} .name{display:block;color:#637180;font-size:10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .copy{padding:3px 4px;font-size:15px} .contrast{font-size:11px;line-height:1.25;color:#455664;font-variant-numeric:tabular-nums;white-space:nowrap} .contrast.low{color:#a03928} #preview{height:25px;border:1px solid #0002;border-radius:4px;display:flex;overflow:hidden} #preview button{flex:1;border:0;min-width:0} #desc{white-space:pre-line;font-size:12px;line-height:1.4;min-height:4.2em} #status{min-height:16px;color:#28644a;font-size:11px;overflow-wrap:anywhere} .divider{border-top:1px solid #e1e6eb;padding-top:9px} .bghex{width:93px!important} .bgline{flex-wrap:wrap} #legend{font-size:10px;color:#637180}
  </style>
  <section id="shell" aria-label="Datawrapper Farbassistent">
    <header id="header" title="Zum Verschieben ziehen"><span aria-hidden="true">◉</span><strong>Farbassistent</strong><span class="spacer"></span><button id="toggle" type="button" aria-label="Farbassistent öffnen" aria-expanded="false">+</button></header>
    <div id="body" hidden>
      <div><label class="label" for="base">Basisfarbe</label><div class="line"><input id="basePicker" type="color" aria-label="Basisfarbe auswählen"><input class="hex" id="base" type="text" spellcheck="false" maxlength="7" aria-label="Hex-Code der Basisfarbe"><button id="copyBase" class="small" type="button">Kopieren</button></div></div>
      <div class="picker"><div id="wheel" title="Farbton auswählen"><div id="wheelcenter"></div><div id="markers"></div></div><div class="sliders">
        <div><label class="sliderlabel" for="hue">Farbton <span id="hueVal"></span></label><input id="hue" type="range" min="0" max="359" step="1"></div>
        <div><label class="sliderlabel" for="sat">Sättigung <span id="satVal"></span></label><input id="sat" type="range" min="0" max="100" step="1"></div>
        <div><label class="sliderlabel" for="light">Helligkeit (HSL) <span id="lightVal"></span></label><input id="light" type="range" min="0" max="100" step="1"></div>
      </div></div>
      <div><label class="label" for="mode">Farbharmonie</label><select id="mode"></select><p class="hint" id="desc" style="margin-top:5px"></p></div>
      <div id="preview" aria-label="Palettenvorschau"></div>
      <div class="palette" id="palette"></div>
      <div class="divider"><div class="line bgline"><label for="bg" class="grow label" style="margin:0">Diagrammhintergrund</label><input id="bgPicker" type="color" aria-label="Hintergrundfarbe auswählen"><input class="hex bghex" id="bg" type="text" spellcheck="false" maxlength="7" aria-label="Hex-Code des Hintergrunds"></div><p class="hint" style="margin-top:6px">Kontrastwerte: HG = Hintergrund, B = Basisfarbe. 3:1 als Richtwert für relevante grafische Elemente, 4,5:1 für normalen Text. Keine Prüfung auf Farbfehlsichtigkeit.</p></div>
      <div id="status" role="status" aria-live="polite"></div>
    </div>
  </section>`;
  (document.body||document.documentElement).append(host);
  const $=id=>root.getElementById(id);
  const el=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n;};
  Object.entries(modes).forEach(([v,[label]])=>{const o=el('option');o.value=v;o.textContent=label;$('mode').append(o);});
  let statusTimer;
  function status(msg,error=false){$('status').textContent=msg;$('status').style.color=error?'#a03928':'#28644a';clearTimeout(statusTimer);statusTimer=setTimeout(()=>{$('status').textContent='';},3500);}
  async function copy(value) {
    try {
      if(typeof GM_setClipboard==='function') {await GM_setClipboard(value,'text');}
      else if(navigator.clipboard?.writeText) {await navigator.clipboard.writeText(value);}
      else throw new Error('Clipboard unavailable');
      status(value+' kopiert.');
    } catch {
      const temp=el('textarea');temp.value=value;temp.style.cssText='position:fixed;left:8px;top:8px;opacity:0.01';root.append(temp);temp.focus();temp.select();
      try{if(!document.execCommand('copy'))throw Error();status('Kopiert.');}catch{status('Kopieren nicht möglich. Hex-Code bitte manuell kopieren.',true);}finally{temp.remove();}
    }
  }
  function setBase(value){const hex=norm(value);if(!hex)return false;const prev=hsl;state.hex=hex;hsl=toHsl(hex);if(hsl[1]===0)hsl[0]=prev[0];render();return true;}
  function fromSliders(){state.hex=toHex(...hsl);render();}
  function render(){
    $('base').value=state.hex;$('base').removeAttribute('aria-invalid');$('basePicker').value=state.hex;
    $('bg').value=state.bg;$('bg').removeAttribute('aria-invalid');$('bgPicker').value=state.bg;
    const [h,s,l]=hsl;
    $('hue').value=Math.floor(h);$('sat').value=Math.round(s);$('light').value=Math.round(l);
    $('hueVal').textContent=Math.round(h)%360+'°';$('satVal').textContent=Math.round(s)+'%';$('lightVal').textContent=Math.round(l)+'%';
    $('wheelcenter').style.background=state.hex;$('mode').value=state.mode;$('desc').textContent=modes[state.mode][1];
    const current=palette(state.hex,hsl,state.mode);$('palette').replaceChildren();$('preview').replaceChildren();$('markers').replaceChildren();
    const drawn=new Set();
    for(const item of current){
      const {hex,name,hue}=item;
      const row=el('div','swatchrow'),chip=el('button','chip');chip.type='button';chip.style.background=hex;chip.style.color=ink(hex);chip.textContent=name==='Basis'?'•':'';chip.title=hex+' als neue Basis verwenden';chip.setAttribute('aria-label',chip.title);chip.addEventListener('click',()=>setBase(hex));row.append(chip);
      const text=el('div'),code=el('button','hexbutton');code.type='button';code.textContent=hex;code.title=hex+' kopieren';code.addEventListener('click',()=>copy(hex));const sub=el('span','name');sub.textContent=name;text.append(code,sub);row.append(text);
      const cr=el('div','contrast');const rbg=ratio(hex,state.bg),rb=ratio(hex,state.hex);cr.title='Kontrast zum Hintergrund und zur Basisfarbe';if(rbg<3)cr.classList.add('low');cr.append(document.createTextNode('HG '+rbg.toFixed(2)),el('br'),document.createTextNode(name==='Basis'?'B —':'B '+rb.toFixed(2)));row.append(cr);
      const c=el('button','small copy');c.type='button';c.textContent='⧉';c.title=hex+' kopieren';c.setAttribute('aria-label',c.title);c.addEventListener('click',()=>copy(hex));row.append(c);$('palette').append(row);
      const p=el('button');p.type='button';p.style.background=hex;p.title=hex+' kopieren';p.setAttribute('aria-label',p.title);p.addEventListener('click',()=>copy(hex));$('preview').append(p);
      if(hue!==null&&!drawn.has(hue)){drawn.add(hue);const dot=el('span','dot'+(name==='Basis'?' base':''));const angle=hue*Math.PI/180;dot.style.left=(50+38*Math.sin(angle))+'%';dot.style.top=(50-38*Math.cos(angle))+'%';dot.style.background=hex;$('markers').append(dot);}
    }
    save();
  }
  function wireHex(id,apply){const input=$(id);input.addEventListener('input',()=>{const v=input.value.trim();if(/^#?[0-9a-f]{6}$/i.test(v))apply(v);else input.setAttribute('aria-invalid','true');});input.addEventListener('change',()=>{if(input.getAttribute('aria-invalid')==='true'||norm(input.value)!==input.value){if(!apply(input.value))input.setAttribute('aria-invalid','true');}});input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!apply(input.value))status('Bitte einen gültigen Hex-Code eingeben.',true);}else if(e.key==='Escape'){e.preventDefault();render();}});}
  wireHex('base',setBase);wireHex('bg',v=>{const hex=norm(v);if(!hex)return false;state.bg=hex;render();return true;});
  $('basePicker').addEventListener('input',e=>setBase(e.target.value));$('bgPicker').addEventListener('input',e=>{state.bg=norm(e.target.value);render();});
  ['hue','sat','light'].forEach((id,i)=>$(id).addEventListener('input',e=>{hsl[i]=Number(e.target.value);fromSliders();}));
  $('mode').addEventListener('change',e=>{state.mode=e.target.value;render();});$('copyBase').addEventListener('click',()=>copy(state.hex));
  function wheelChange(e){const r=$('wheel').getBoundingClientRect();const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;if(Math.hypot(dx,dy)<8)return;hsl[0]=wrap(Math.atan2(dx,-dy)*180/Math.PI);fromSliders();}
  $('wheel').addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();$('wheel').setPointerCapture(e.pointerId);wheelChange(e);});$('wheel').addEventListener('pointermove',e=>{if($('wheel').hasPointerCapture(e.pointerId))wheelChange(e);});
  function place(left,top){const w=host.offsetWidth,h=host.offsetHeight;const x=clamp(left,8,Math.max(8,innerWidth-w-8));const y=clamp(top,8,Math.max(8,innerHeight-h-8));Object.assign(host.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto'});state.pos={left:x,top:y};}
  function show(open){state.open=open;$('body').hidden=!open;$('shell').classList.toggle('closed',!open);$('toggle').textContent=open?'−':'+';$('toggle').setAttribute('aria-expanded',String(open));$('toggle').setAttribute('aria-label',open?'Farbassistent einklappen':'Farbassistent öffnen');if(state.pos)place(state.pos.left,state.pos.top);save();}
  $('toggle').addEventListener('click',()=>show(!state.open));
  let drag=null;
  $('header').addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const r=host.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};$('header').setPointerCapture(e.pointerId);});
  $('header').addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<4)return;drag.moved=true;place(drag.left+dx,drag.top+dy);});
  $('header').addEventListener('pointerup',e=>{if(!drag)return;if(!drag.moved)show(!state.open);drag=null;save();});$('header').addEventListener('pointercancel',()=>{drag=null;save();});
  window.addEventListener('resize',()=>{if(state.pos)place(state.pos.left,state.pos.top);save();});
  render();show(Boolean(state.open));
})();
