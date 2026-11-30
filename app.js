import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,createUserWithEmailAndPassword} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot,runTransaction,serverTimestamp,query,where,getDocs,writeBatch,increment,orderBy,limit,getDoc,Timestamp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const OWNER='satveershivran@gmail.com';
const FB={
  apiKey:"AIzaSyDtbDMjyLSzK-ZgpYZCbqhHNMQNaRDyib8",
  authDomain:"ss-kirana-solution.firebaseapp.com",
  projectId:"ss-kirana-solution",
  storageBucket:"ss-kirana-solution.firebasestorage.app",
  messagingSenderId:"842790058671",
  appId:"1:842790058671:web:ab929d6990f55b6bc4325a"
};
const app=initializeApp(FB);
const auth=getAuth(app);
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const $=id=>document.getElementById(id);
let cfg={shop:'SS RETAIL SOLUTION',addr:'',ph:'',upi:'',foot:'Thank you, visit again!',low:5,pw:'58mm',snd:true,vib:true,gst:false,gstin:'',expd:30},cfgUnsub=null;
const applyCfg=()=>{document.documentElement.style.setProperty('--pw',cfg.pw||'58mm');drawUq()};
const hv=p=>{try{cfg.vib&&navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
let items={},unsub=null,editing=null,pend=null,paused=false,sups={},purchases=[],buy=[],supUnsub=null,buyUnsub=null,supEd=null,custs={},cuUnsub=null,cuEd=null,cuBill=false,pendCu=null,retB=null,weekB=[],lastHome=0,role='owner',stUnsub=null,staffMap={},secApp=null,repData=null,holds=(()=>{try{return JSON.parse(localStorage.getItem('holds')||'[]')}catch(e){return[]}})();

function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,2500)}
function beep(){hv(25);if(!cfg.snd)return;try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator();o.frequency.value=1000;o.connect(c.destination);o.start();setTimeout(()=>{o.stop();c.close()},120)}catch(e){}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Login ---------- */
onAuthStateChanged(auth,async u=>{
  $('login').hidden=!!u;$('app').hidden=!u;
  if(unsub){unsub();unsub=null}
  if(tdUnsub){tdUnsub();tdUnsub=null;tdDate=''}
  if(cfgUnsub){cfgUnsub();cfgUnsub=null}
  if(supUnsub){supUnsub();buyUnsub();supUnsub=buyUnsub=null}
  if(cuUnsub){cuUnsub();cuUnsub=null}
  if(stUnsub){stUnsub();stUnsub=null}
  if(u){
    const em=(u.email||'').toLowerCase();role=em===OWNER?'owner':'none';
    if(role==='none'){try{const sd=await getDoc(doc(db,'staff',em));if(sd.exists()&&sd.data().active)role='staff'}catch(e){}}
    if(role==='none'){$('app').hidden=true;$('login').hidden=false;$('lerr').textContent='No access. Ask the owner to add you as staff.';signOut(auth);return}
    document.body.classList.toggle('staff',role==='staff');
    if(role==='owner')stUnsub=onSnapshot(collection(db,'staff'),x=>{staffMap={};x.forEach(d=>staffMap[d.id]=d.data());drawStaff()});
  }
  if(u){showTab(role==='staff'?'bill':'home');cuUnsub=onSnapshot(collection(db,'customers'),x=>{custs={};x.forEach(d=>custs[d.id]=d.data());drawCus();if(curTab==='home')drawHome()});supUnsub=onSnapshot(collection(db,'suppliers'),x=>{sups={};x.forEach(d=>sups[d.id]=d.data());drawBuy()});buyUnsub=onSnapshot(query(collection(db,'purchases'),orderBy('ts','desc'),limit(30)),x=>{purchases=x.docs.map(d=>({id:d.id,...d.data()}));drawBuy()});cfgUnsub=onSnapshot(doc(db,'meta','settings'),x=>{if(x.exists())cfg={...cfg,...x.data()};applyCfg();render();fillSet()});watchToday();unsub=onSnapshot(collection(db,'items'),s=>{items={};s.forEach(d=>items[d.id]=d.data());render()},e=>toast('Could not load data: '+e.code))}
});
$('lbtn').onclick=async()=>{
  $('lerr').textContent='';
  try{await signInWithEmailAndPassword(auth,$('em').value.trim(),$('pw').value);log('Login','Signed in')}
  catch(e){$('lerr').textContent='Wrong email or password, or no internet.'}
};
$('out').onclick=()=>signOut(auth);

/* ---------- List ---------- */
function rowHtml(i){
  const h=[...i.name].reduce((a,c)=>a*31+c.charCodeAt(0),7)%360,u=i.unit==='kg'?'kg':'pcs',st=i.stock??0;
  const c=st<=0?'<span class="chip no">Out of stock</span>':st<=cfg.low?`<span class="chip lo">Low stock: ${st} ${u}</span>`:`<span class="chip">Stock ${st} ${u}</span>`;
  return `<div class="it" data-b="${esc(i.barcode)}"><i class="av" style="background:hsl(${h} 55% 45%/.18);color:hsl(${h} 60% 50%)">${esc(i.name[0]||'?').toUpperCase()}</i><div class="mid"><b>${esc(i.name)}</b><small>${esc(i.barcode)}${i.type==='loose'?' | loose':''}</small>${c}${expChip(i)}</div><span class="pr">₹${i.price}${i.unit==='kg'?'/kg':''}</span></div>`;
}
function render(){
  if(curTab==='home')drawHome();
  $('ctl').innerHTML=[...new Set(Object.values(items).map(i=>i.cat).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('');
  const q=$('q').value.trim().toLowerCase();
  const arr=Object.values(items).filter(i=>!q||i.name.toLowerCase().includes(q)||i.barcode.includes(q)||(i.cat||'').toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  $('cnt').textContent=Object.keys(items).length+' items'+(q?' | '+arr.length+' found':'');
  $('list').innerHTML=arr.length?arr.map(rowHtml).join(''):'<div class="empty"><i>📦</i>No items yet.<br>Tap "+ New item" below.</div>';
}
$('q').oninput=render;
$('list').onclick=e=>{const r=e.target.closest('.it');if(r)openForm(r.dataset.b)};

/* ---------- Form ---------- */
function setUnitLabels(){
  const u=$('ty').value.split('|')[1];
  $('prl').textContent=u==='kg'?'Rate per kg (₹)':'Selling price (₹)';
  $('stl').textContent=u==='kg'?'Stock (kg)':'Stock (piece)';
}
$('ty').onchange=setUnitLabels;
function fill(i){
  $('nm').value=i?i.name:'';$('mrp').value=i?.mrp??'';$('ct').value=i?.cat||'';$('gs').value=String(i?.gst??0);$('hs').value=i?.hsn||'';$('ex').value=i?.exp||'';$('co').value=i?.cost??'';$('pr').value=i?.price??'';$('st').value=i?.stock??'';
  $('ty').value=i?i.type+'|'+i.unit:'packed|pcs';setUnitLabels();
  $('del').hidden=$('prt').hidden=!i;
}
function openForm(code){
  const i=code?items[code]:null;editing=i?code:null;
  $('sh').textContent=i?'Edit item':'New item';
  $('bc').value=code||'';fill(i);$('sheet').hidden=false;
  if(code&&!i)toast('New barcode. Fill in the item details.');
}
$('add').onclick=()=>openForm();
$('close').onclick=()=>{pend=null;$('sheet').hidden=true};
$('bc').onchange=()=>{const c=$('bc').value.trim();if(items[c]){editing=c;fill(items[c]);$('sh').textContent='Edit item';toast('This item already exists')}};
$('bscan').onclick=()=>scan(c=>{$('bc').value=c;$('bc').onchange()});
$('scBtn').onclick=()=>scan(c=>openForm(c));

$('gen').onclick=async()=>{
  if(!navigator.onLine){toast('Internet is needed to generate a barcode');return}
  try{
    const ref=doc(db,'meta','counter');
    const n=await runTransaction(db,async t=>{const s=await t.get(ref);const v=(s.exists()?s.data().n:0)+1;t.set(ref,{n:v});return v});
    $('bc').value=String(2000000+n);toast('Barcode created: '+$('bc').value);
  }catch(e){toast('Could not create barcode: '+e.code)}
};

$('save').onclick=()=>{
  const bc=$('bc').value.trim(),nm=$('nm').value.trim(),pr=parseFloat($('pr').value);
  if(!bc)return toast('Enter or generate a barcode');
  if(/[\/\s]/.test(bc))return toast('Barcode cannot contain spaces or /');
  if(!nm)return toast('Enter the item name');
  if(!(pr>0))return toast('Enter the selling price');
  const [type,unit]=$('ty').value.split('|');
  const data={barcode:bc,name:nm,type,unit,mrp:parseFloat($('mrp').value)||0,cost:parseFloat($('co').value)||0,cat:$('ct').value.trim(),gst:parseInt($('gs').value)||0,hsn:$('hs').value.trim(),exp:$('ex').value,price:pr,stock:parseFloat($('st').value)||0,updated:serverTimestamp()};
  const old=items[bc];let ch='';
  if(old){const p=[];if(old.price!==pr)p.push('price '+old.price+' → '+pr);if((old.stock??0)!==data.stock)p.push('stock '+(old.stock??0)+' → '+data.stock);if(old.name!==nm)p.push('renamed');ch=p.length?' ('+p.join(', ')+')':''}
  log('Item',(old?'Edited ':'Added ')+nm+ch);
  setDoc(doc(db,'items',bc),data,{merge:true}).catch(e=>toast('Could not save: '+e.code));
  $('sheet').hidden=true;toast('Saved');
  if(pend===bc){pend=null;addToBill({...data,barcode:bc});showTab('bill')}
};
$('del').onclick=()=>{
  if(!editing||!confirm('Delete this item?'))return;
  log('Item','Deleted '+(items[editing]?.name||editing));
  deleteDoc(doc(db,'items',editing)).catch(e=>toast('Could not delete: '+e.code));
  $('sheet').hidden=true;toast('Deleted');
};
$('prt').onclick=()=>{
  const bc=$('bc').value.trim();if(!bc)return;
  document.body.dataset.p='l';$('lname').textContent=$('nm').value;
  $('lprice').textContent='₹'+$('pr').value+($('ty').value.endsWith('kg')?' per kg':'');
  try{JsBarcode('#lsvg',bc,{format:'CODE128',height:55,fontSize:14,margin:4})}catch(e){return toast('Could not create label')}
  setTimeout(()=>window.print(),100);
};

/* ---------- Scanner ---------- */
let stream,timer,zx;
function stopScan(){clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(zx){try{zx.reset()}catch(e){}zx=null}paused=false;$('scan').hidden=true}
async function scan(cb,keep){
  let done=false,last='',lt=0;
  const finish=c=>{if(done)return;done=true;stopScan();if(c){beep();cb(c)}};
  const got=c=>{if(paused)return;if(!keep)return finish(c);const n=Date.now();if(c===last&&n-lt<1800){lt=n;return}last=c;lt=n;beep();cb(c)};
  $('sinfo').hidden=!keep;$('scan').hidden=false;$('scx').onclick=()=>finish(null);
  if('BarcodeDetector' in window){
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const v=$('vid');v.srcObject=stream;await v.play();
      const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128','code_39']});
      timer=setInterval(async()=>{try{const r=await det.detect(v);if(r.length)got(r[0].rawValue)}catch(e){}},180);
    }catch(e){finish(null);toast('Camera did not start. Please allow camera permission.')}
  }else{
    try{
      await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      zx=new ZXing.BrowserMultiFormatReader();
      zx.decodeFromVideoDevice(null,'vid',r=>{if(r)got(r.getText())});
    }catch(e){finish(null);toast('Scanner failed to load. Check your internet.')}
  }
}

/* ---------- Tabs ---------- */
let curTab='home';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function showTab(t){
  curTab=t;
  for(const k of ['Home','Items','Bill','Buy','Cash','Set','More','Cus','Rep'])$('v'+k).hidden=k.toLowerCase()!==t;
  const nt=['buy','cus','set','rep'].includes(t)?'more':t;
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===nt));
  const cur=$('v'+t[0].toUpperCase()+t.slice(1));cur.classList.remove('in');void cur.offsetWidth;cur.classList.add('in');
  $('add').hidden=t!=='items';
  if(t==='cash')loadCash();
  if(t==='set')fillSet();
  if(t==='home')drawHome();
  if(t==='cus')drawCus();
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)showTab(g.dataset.go)});
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)showTab(b.dataset.t)};

/* ---------- Billing ---------- */
let bill=[];
const R=x=>Math.round(x*100)/100,fm=x=>'₹'+R(x);
const fdate=d=>d.split('-').reverse().join('-');
const ftime=t=>{const [h,m]=t.split(':');return ((h%12)||12)+':'+m+(h>=12?' PM':' AM')};
function qtxt(r){return r.u==='kg'?(r.q<1?Math.round(r.q*1000)+' gm':R(r.q)+' kg'):R(r.q)+' pcs'}
function askQty(it,cur,cb){
  paused=true;$('qt').textContent=it.name;
  const kg=it.unit==='kg';$('qu').hidden=!kg;$('qu').value='g';
  $('qv').value=cur?(kg?Math.round(cur*1000):cur):'';
  $('qm').hidden=false;setTimeout(()=>$('qv').focus(),50);
  const end=()=>{$('qm').hidden=true;paused=false};
  $('qok').onclick=()=>{let v=parseFloat($('qv').value);if(!(v>0))return toast('Enter a valid quantity');if(kg&&$('qu').value==='g')v=v/1000;end();cb(v)};
  $('qno').onclick=end;
}
function popRow(c){const k=bill.findIndex(r=>r.b===c),e=$('blist').children[k];if(e){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
function bump(el){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
function info(it){$('sinfo').textContent=it.name+' added | Total '+fm(totals().tot)}
function addToBill(it){
  const row=bill.find(r=>r.b===it.barcode);
  if(it.type==='loose'){
    askQty(it,0,q=>{if(row)row.q=R(row.q+q);else bill.push({b:it.barcode,n:it.name,u:it.unit,r:it.price,q,loose:1});drawBill();popRow(it.barcode);info(it)});
  }else{
    if(row)row.q++;else bill.push({b:it.barcode,n:it.name,u:it.unit,r:it.price,q:1});
    drawBill();popRow(it.barcode);info(it);
  }
}
function totals(){
  const sub=R(bill.reduce((s,r)=>s+r.r*r.q,0));let d=0;
  if($('dcOn').checked){const v=parseFloat($('dcV').value)||0;d=$('dcT').value==='p'?sub*v/100:v}
  d=R(Math.min(Math.max(d,0),sub));
  return{sub,d,tot:R(sub-d)};
}
function drawBill(){
  $('blist').innerHTML=bill.length?bill.map((r,i)=>`<div class="bl"><div class="kv"><b>${esc(r.n)}</b><b>${fm(r.r*r.q)}</b></div><div class="kv"><small style="color:var(--mu)">${fm(r.r)}${r.u==='kg'?'/kg':''} x ${qtxt(r)}</small><div class="qc">${r.loose?`<button class="g" data-a="e" data-i="${i}" style="color:var(--ac)">Edit qty</button>`:`<button data-a="m" data-i="${i}">−</button><b>${r.q}</b><button data-a="p" data-i="${i}">+</button>`}<button class="g" data-a="x" data-i="${i}" style="color:var(--rd)">✕</button></div></div></div>`).join(''):'<p style="color:var(--mu);text-align:center">Bill is empty. Scan an item or search by name.</p>';
  const t=totals();$('bsub').textContent=fm(t.sub);$('btot').textContent=fm(t.tot);bump($('btot'));drawUq();
}
$('blist').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const i=+b.dataset.i,r=bill[i],a=b.dataset.a;
  if(a==='p')r.q++;
  else if(a==='m'){r.q--;if(r.q<=0)bill.splice(i,1)}
  else if(a==='x')bill.splice(i,1);
  else if(a==='e'){return askQty(items[r.b]||{name:r.n,unit:r.u},r.q,q=>{r.q=q;drawBill()})}
  drawBill();
};
$('dcOn').onchange=()=>{$('dcBox').hidden=!$('dcOn').checked;drawBill()};
$('dcT').onchange=$('dcV').oninput=drawBill;
$('pay').onchange=()=>{drawUq();cuToggle()};
$('live').onclick=()=>{
  $('sinfo').textContent='Keep scanning';
  scan(c=>{
    const it=items[c];
    if(!it){if(role==='staff'){toast('Item not found. Ask the owner to add it.');return}pend=c;stopScan();showTab('items');openForm(c);toast('New item: fill in the details');return}
    addToBill(it);
  },true);
};
$('bq').oninput=()=>{
  const q=$('bq').value.trim().toLowerCase();
  $('bres').innerHTML=q?Object.values(items).filter(i=>i.name.toLowerCase().includes(q)||i.barcode.includes(q)).slice(0,6).map(i=>`<div class="it" data-b="${esc(i.barcode)}"><b>${esc(i.name)}</b><span class="pr">${fm(i.price)}</span></div>`).join(''):'';
};
$('bres').onclick=e=>{const r=e.target.closest('.it');if(r){addToBill(items[r.dataset.b]);$('bq').value='';$('bres').innerHTML=''}};
$('bclr').onclick=()=>{if(bill.length&&!confirm('Clear this bill?'))return;resetBill()};
function resetBill(){bill=[];$('cuSel').value='';$('dcOn').checked=false;$('dcBox').hidden=true;$('dcV').value='';$('cmob').value='';drawBill()}

let todayBills=[],tdUnsub=null,tdDate='';
function watchToday(){
  const d=ymd(new Date());if(d===tdDate)return;
  tdDate=d;if(tdUnsub)tdUnsub();
  tdUnsub=onSnapshot(query(collection(db,'bills'),where('date','==',d)),s=>{
    todayBills=s.docs.map(x=>({id:x.id,...x.data()}));
    if(curTab==='cash'&&$('cd').value===tdDate)loadCash();
    if(curTab==='home')drawHome();
  },e=>toast('Could not load bills: '+e.code));
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth.currentUser)watchToday()});

function upiUrl(amt,no){return 'upi://pay?pa='+encodeURIComponent(cfg.upi)+'&pn='+encodeURIComponent(cfg.shop)+(amt?'&am='+Number(amt).toFixed(2):'')+'&cu=INR'+(no?'&tn='+encodeURIComponent('Bill '+no):'')}
function qrSvg(t){try{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){return ''}}
function rcQ(b){return `<div class="rc-q">${qrSvg(upiUrl(b.total,b.no))}<div><b>Scan to pay (UPI)</b></div><div>${esc(cfg.upi)}</div></div>`}
function drawUq(){
  const el=$('uq'),on=cfg.upi&&bill.length&&$('pay').value==='UPI';
  el.hidden=!on;
  if(on)el.innerHTML=qrSvg(upiUrl(totals().tot))+`<div><b>${fm(totals().tot)}</b><small>Scan to pay</small><small>${esc(cfg.upi)}</small></div>`;
}
function billText(b){
  const L='━━━━━━━━━━━━━━━';
  return ['🛒 *'+cfg.shop+'*',...(cfg.addr?['📍 '+cfg.addr]:[]),...(cfg.ph?['📞 '+cfg.ph]:[]),...(b.gst?['GSTIN: '+(b.gstin||'-'),'*TAX INVOICE*']:[]),L,
    '🧾 Bill: *'+b.no+'*','📅 '+fdate(b.date)+'  ⏰ '+ftime(b.time),L,
    ...b.items.map((i,n)=>`${n+1}. *${i.n}*\n     ${qtxt(i)} × ₹${R(i.r)} = *${fm(i.a)}*`),L,
    'Subtotal: '+fm(b.sub),...(b.disc?['🎁 Discount: -'+fm(b.disc)]:[]),...(b.gst?['Taxable value: '+fm(b.taxable),'CGST: '+fm(b.cgst),'SGST: '+fm(b.sgst)]:[]),'💰 *TOTAL: '+fm(b.total)+'*',
    '💳 '+(b.pay==='Credit'?'On credit (pay later)':'Paid by '+b.pay)+(b.pay==='UPI'&&cfg.upi?' ('+cfg.upi+')':''),L,'🙏 '+(cfg.foot||'Thank you, visit again!')].join('\n');
}
function waSend(b,mob){window.open('https://wa.me/'+(mob?'91'+mob:'')+'?text='+encodeURIComponent(billText(b)),'_blank')}
function prSend(b){
  const L=b.items.map((i,n)=>`<div><b>${n+1}. ${esc(i.n)}</b></div><div class="rc-r"><span>${qtxt(i)} x ${R(i.r)}</span><span>${R(i.a)}</span></div>`).join('');
  $('rcpt').innerHTML=`<div class="rc-h">${esc(cfg.shop)}</div>${cfg.addr?`<div class="rc-s">${esc(cfg.addr)}</div>`:''}${cfg.ph?`<div class="rc-s">Ph: ${esc(cfg.ph)}</div>`:''}${b.gst?`<div class="rc-s">GSTIN: ${esc(b.gstin||'-')}</div><div class="rc-s"><b>TAX INVOICE</b></div>`:''}<div class="rc-d"></div><div class="rc-r"><span>Bill ${b.no}</span><span>${fdate(b.date)}</span></div><div class="rc-r"><span>Time ${ftime(b.time)}</span><span>${b.pay}</span></div><div class="rc-d"></div>${L}<div class="rc-d"></div><div class="rc-r"><span>Subtotal</span><span>${fm(b.sub)}</span></div>${b.disc?`<div class="rc-r"><span>Discount</span><span>-${fm(b.disc)}</span></div>`:''}${b.gst?`<div class="rc-r"><span>Taxable</span><span>${fm(b.taxable)}</span></div><div class="rc-r"><span>CGST</span><span>${fm(b.cgst)}</span></div><div class="rc-r"><span>SGST</span><span>${fm(b.sgst)}</span></div>`:''}<div class="rc-t"><span>TOTAL</span><span>${fm(b.total)}</span></div>${cfg.upi?rcQ(b):''}<div class="rc-s">${b.items.length} item(s) | ${esc(cfg.foot||'Thank you, visit again!')}</div>`;
  document.body.dataset.p='r';setTimeout(()=>window.print(),100);
}
function showOk(no,tot,low){$('okt').textContent=fm(tot);$('oks').textContent='Bill '+no+' saved'+(low?' | '+low+' item(s) went below zero stock':'');$('okb').hidden=false;hv([18,40,18]);clearTimeout(showOk.h);showOk.h=setTimeout(()=>$('okb').hidden=true,1500)}
function saveBill(act){
  if(!bill.length)return toast('Bill is empty');
  const mob=$('cmob').value.replace(/\D/g,'');
  if(act==='wa'&&mob&&mob.length!==10)return toast('Mobile number must be 10 digits');
  watchToday();
  const cid=$('pay').value==='Credit'?$('cuSel').value:'';
  if($('pay').value==='Credit'&&!cid)return toast('Select a customer for a credit bill');
  const now=new Date(),t=totals();
  const pre=String(now.getDate()).padStart(2,'0')+String(now.getMonth()+1).padStart(2,'0')+'-'+devCode()+'-';
  const no=pre+String(todayBills.filter(x=>(x.no||'').startsWith(pre)).length+1).padStart(3,'0');
  const its=bill.map(r=>({b:r.b,n:r.n,u:r.u,r:r.r,q:r.q,a:R(r.r*r.q),k:items[r.b]?.cost||0,g:items[r.b]?.gst||0,h:items[r.b]?.hsn||''}));
  const b={no,date:ymd(now),time:now.toTimeString().slice(0,5),ts:serverTimestamp(),items:its,sub:t.sub,disc:t.d,total:t.tot,profit:R(t.tot-bill.reduce((s,r)=>s+(items[r.b]?.cost||0)*r.q,0)),pay:$('pay').value,mob,cid,cname:cid?custs[cid].name:'',...(cfg.gst?{gst:1,gstin:cfg.gstin||'',...calcTax(its,t.sub?t.tot/t.sub:1)}:{})};
  const bt=writeBatch(db);
  bt.set(doc(collection(db,'bills')),b);
  if(cid)bt.update(doc(db,'customers',cid),{due:increment(t.tot)});
  bill.forEach(r=>{if(items[r.b])bt.update(doc(db,'items',r.b),{stock:increment(-r.q)})});
  bt.commit().catch(e=>toast('Could not save bill: '+e.code));
  log('Bill','Bill '+no+' saved: '+fm(t.tot)+' | '+b.items.length+' item(s) | '+b.pay);
  const low=bill.filter(r=>items[r.b]&&(items[r.b].stock??0)-r.q<0).length;
  if(act==='wa')waSend(b,mob);
  if(act==='pr')prSend(b);
  resetBill();
  showOk(no,t.tot,low);
}
$('bwa').onclick=()=>saveBill('wa');$('bpr').onclick=()=>saveBill('pr');$('bsv').onclick=()=>saveBill('');

/* ---------- Cashbook ---------- */
let shown=[];
$('cd').value=ymd(new Date());$('cd').onchange=loadCash;
async function loadCash(){
  const d=$('cd').value||ymd(new Date());
  try{
    const g=c=>getDocs(query(collection(db,c),where('date','==',d))).then(q=>q.docs.map(x=>({id:x.id,...x.data()})));
    const pd=new Date(d+'T00:00:00');pd.setDate(pd.getDate()-1);
    const [bl,tx,pu,day,prev]=await Promise.all([d===tdDate?todayBills:g('bills'),g('txns'),g('purchases'),getDoc(doc(db,'days',d)),getDoc(doc(db,'days',ymd(pd)))]);
    drawCash(bl,tx,pu,day.exists()?day.data():null,prev.exists()?prev.data():null);
  }catch(e){toast('Could not load cashbook: '+e.code)}
}
let dcBase=0;
function drawCash(a,tx,pu,day,prev){
  shown=a.slice().sort((x,y)=>x.no<y.no?-1:1);
  const ok=a.filter(b=>!b.cancelled),net=b=>b.total-(b.retAmt||0),sum=k=>R(ok.reduce((s,b)=>s+(!k||b.pay===k?net(b):0),0));
  const pf=R(ok.reduce((s,b)=>s+(b.profit||0),0)),ds=R(ok.reduce((s,b)=>s+(b.disc||0),0));
  const tm=(ty,m)=>R(tx.filter(t=>t.type===ty&&(!m||t.mode===m)).reduce((s,t)=>s+t.amt,0));
  const pur=R(pu.reduce((s,p)=>s+(p.paid||0),0));
  const open=day&&day.open!==undefined?day.open:(prev?prev.counted||0:0);
  dcBase=R(sum('Cash')+tm('in','Cash')-tm('out','Cash')-pur);
  $('csum').innerHTML=`<div class="stg"><div class="st main"><small>Total sales</small><b>${fm(sum())}</b></div><div class="st"><small>Cash</small><b>${fm(sum('Cash'))}</b></div><div class="st"><small>UPI</small><b>${fm(sum('UPI'))}</b></div><div class="st"><small>Credit</small><b>${fm(sum('Credit'))}</b></div><div class="st"><small>Expenses</small><b>${fm(tm('out'))}</b></div><div class="st"><small>Bills</small><b>${ok.length}</b></div><div class="st"><small>Discount</small><b>${fm(ds)}</b></div><div class="st wide"><small>Profit (items with a purchase price)</small><b>${fm(pf)}</b></div></div>`;
  $('dclose').innerHTML=`<div class="kv"><span>Opening cash</span><input id="dcO" type="number" inputmode="decimal" value="${open}" style="width:120px;text-align:right"></div><div class="kv"><span>+ Cash sales</span><b>${fm(sum('Cash'))}</b></div><div class="kv"><span>+ Cash received / other income</span><b>${fm(tm('in','Cash'))}</b></div><div class="kv"><span>- Cash expenses and payments</span><b>${fm(tm('out','Cash'))}</b></div><div class="kv"><span>- Purchases paid</span><b>${fm(pur)}</b></div><div class="kv big"><span>Expected cash</span><b id="dcE"></b></div><div class="kv"><span>Counted cash</span><input id="dcC" type="number" inputmode="decimal" value="${day&&day.counted!==undefined?day.counted:''}" style="width:120px;text-align:right"></div><div class="kv"><span>Difference</span><b id="dcDf">-</b></div><button id="dcS" style="width:100%;margin-top:12px">Save day close</button>`;
  dcUpd();
  $('ctx').innerHTML=tx.map(t=>`<div class="it"><div class="mid"><b>${esc(t.cat)}${t.note?' | '+esc(t.note):''}</b><small>${t.mode}</small></div><b style="color:${t.type==='in'?'var(--ok)':'var(--rd)'}">${t.type==='in'?'+':'-'}${fm(t.amt)}</b>${['Customer payment','Supplier payment'].includes(t.cat)?'':`<button class="g" data-id="${t.id}" style="padding:2px 10px;color:var(--rd)">✕</button>`}</div>`).join('')||'<p class="empty" style="margin-top:10px">No entries.</p>';
  $('cbills').innerHTML=shown.map((b,i)=>`<details class="bl${b.cancelled?' cx':''}"><summary>${b.no} | ${b.time} | <b>${fm(net(b))}</b> | ${b.pay}${b.cancelled?' | CANCELLED':''}</summary>${b.items.map(it=>`<div style="font-size:14px;color:var(--mu)">${esc(it.n)}: ${qtxt(it)} = ${fm(it.a)}${it.rq?' (returned '+R(it.rq)+')':''}</div>`).join('')}${b.disc?'<div style="font-size:14px">Discount '+fm(b.disc)+'</div>':''}${b.cname?'<div style="font-size:14px">Customer: '+esc(b.cname)+'</div>':''}${b.mob?'<div style="font-size:14px">Mobile '+esc(b.mob)+'</div>':''}${b.retAmt?'<div style="font-size:14px">Returned: '+fm(b.retAmt)+'</div>':''}${b.cancelled?'':`<div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="g" data-a="p" data-i="${i}">Print</button><button class="g" data-a="w" data-i="${i}">WhatsApp</button><button class="g" data-a="r" data-i="${i}">Return</button><button class="g" data-a="c" data-i="${i}" style="color:var(--rd)">Cancel</button></div>`}</details>`).join('')||'<p class="empty" style="margin-top:10px">No bills on this day.</p>';
}
function dcUpd(){
  const e=R((parseFloat($('dcO').value)||0)+dcBase),c=$('dcC').value,df=$('dcDf');
  $('dcE').textContent=fm(e);
  if(c===''){df.textContent='-';df.className='';return}
  const x=R((parseFloat(c)||0)-e);df.textContent=x===0?'Matched':(x<0?'Short ':'Excess ')+fm(Math.abs(x));df.className=x===0?'good':x<0?'bad':'good';
}
$('dclose').oninput=dcUpd;
$('dclose').onclick=e=>{
  if(e.target.id!=='dcS')return;
  const d=$('cd').value||ymd(new Date()),o=parseFloat($('dcO').value)||0,c=parseFloat($('dcC').value);
  if(isNaN(c))return toast('Enter the counted cash');
  const ex=R(o+dcBase);
  setDoc(doc(db,'days',d),{date:d,open:o,counted:c,expected:ex,diff:R(c-ex),ts:serverTimestamp()},{merge:true}).catch(er=>toast('Could not save: '+er.code));
  log('Cashbook','Day close '+fdate(d)+': counted '+fm(c)+', difference '+fm(R(c-ex)));toast('Day close saved');
};
$('cbills').onclick=e=>{
  const x=e.target.closest('button');if(!x)return;
  const b=shown[+x.dataset.i],a=x.dataset.a;
  if(a==='p')prSend(b);else if(a==='w')waSend(b,b.mob);else if(a==='r')openRet(b);else if(a==='c')cancelBill(b);
};
$('ctx').onclick=e=>{
  const x=e.target.closest('button');if(!x||!confirm('Delete this entry?'))return;
  deleteDoc(doc(db,'txns',x.dataset.id)).catch(er=>toast('Could not delete: '+er.code));
  log('Cashbook','Entry deleted');setTimeout(loadCash,300);
};
const TXC={out:['Rent','Salary','Electricity','Transport','Tea & snacks','Packaging','Repair','Other expense'],in:['Other income','Owner deposit']};
function fillTxC(){$('txC').innerHTML=TXC[$('txT').value].map(c=>`<option>${c}</option>`).join('')}
$('txT').onchange=fillTxC;
$('newTx').onclick=()=>{fillTxC();$('txA').value='';$('txN').value='';$('txSheet').hidden=false};
$('txX').onclick=()=>$('txSheet').hidden=true;
$('txS').onclick=()=>{
  const a=parseFloat($('txA').value);if(!(a>0))return toast('Enter the amount');
  const d=$('cd').value||ymd(new Date());
  setDoc(doc(collection(db,'txns')),{date:d,ts:serverTimestamp(),type:$('txT').value,cat:$('txC').value,amt:a,mode:$('txM').value,note:$('txN').value.trim()}).catch(er=>toast('Could not save: '+er.code));
  log('Cashbook',($('txT').value==='in'?'Income ':'Expense ')+$('txC').value+' '+fm(a));
  $('txSheet').hidden=true;toast('Entry saved');setTimeout(loadCash,300);
};
function cancelBill(b){
  if(b.cancelled||!confirm('Cancel bill '+b.no+'? Stock will be restored.'))return;
  const bt=writeBatch(db);
  bt.update(doc(db,'bills',b.id),{cancelled:true});
  b.items.forEach(i=>{if(items[i.b])bt.update(doc(db,'items',i.b),{stock:increment(R(i.q-(i.rq||0)))})});
  if(b.pay==='Credit'&&b.cid)bt.update(doc(db,'customers',b.cid),{due:increment(-R(b.total-(b.retAmt||0)))});
  bt.commit().catch(e=>toast('Could not cancel: '+e.code));
  log('Bill','Bill '+b.no+' cancelled ('+fm(b.total)+')');toast('Bill cancelled');setTimeout(loadCash,400);
}
function openRet(b){
  retB=b;$('rtH').textContent='Return | Bill '+b.no;
  $('rtList').innerHTML=b.items.map((i,k)=>{const m=R(i.q-(i.rq||0));return `<div class="bl"><b>${esc(i.n)}</b><small style="display:block;color:var(--mu)">Sold ${qtxt(i)}${i.rq?' | returned '+R(i.rq):''}</small><label>Return qty (max ${m})</label><input type="number" inputmode="decimal" data-k="${k}" data-m="${m}" ${m<=0?'disabled':''}></div>`}).join('');
  updRet();$('retSheet').hidden=false;
}
function retCalc(){
  const b=retB,f=b.sub?b.total/b.sub:1;let amt=0,cost=0;const lines=[];
  $('rtList').querySelectorAll('input').forEach(inp=>{const q=Math.min(parseFloat(inp.value)||0,+inp.dataset.m),i=b.items[+inp.dataset.k];if(q>0){amt+=i.r*q;cost+=(i.k||0)*q;lines.push([+inp.dataset.k,q])}});
  return{amt:R(amt*f),cost:R(cost),lines};
}
function updRet(){$('rtT').textContent=fm(retCalc().amt)}
$('rtList').oninput=updRet;$('rtX').onclick=()=>$('retSheet').hidden=true;
$('rtS').onclick=()=>{
  const c=retCalc();if(!c.lines.length)return toast('Enter a return quantity');
  const b=retB,bt=writeBatch(db),its=b.items.map(i=>({...i}));
  c.lines.forEach(([k,q])=>{its[k].rq=R((its[k].rq||0)+q);if(items[its[k].b])bt.update(doc(db,'items',its[k].b),{stock:increment(q)})});
  bt.update(doc(db,'bills',b.id),{items:its,retAmt:increment(c.amt),profit:increment(-R(c.amt-c.cost))});
  if(b.pay==='Credit'&&b.cid)bt.update(doc(db,'customers',b.cid),{due:increment(-c.amt)});
  bt.commit().catch(e=>toast('Could not save return: '+e.code));
  log('Bill','Return on bill '+b.no+': refund '+fm(c.amt));$('retSheet').hidden=true;toast('Return recorded. Refund '+fm(c.amt));setTimeout(loadCash,400);
};

/* ---------- Customers (credit ledger) ---------- */
function fillCuSel(){
  const cur=pendCu||$('cuSel').value;
  $('cuSel').innerHTML='<option value="">Select customer</option>'+Object.entries(custs).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,c])=>`<option value="${id}">${esc(c.name)}${c.due>0?' (due '+fm(c.due)+')':''}</option>`).join('');
  if(cur&&custs[cur]){$('cuSel').value=cur;if(cur===pendCu){pendCu=null;if(custs[cur].phone)$('cmob').value=custs[cur].phone}}
}
function cuToggle(){$('cuBox').hidden=$('pay').value!=='Credit';if(!$('cuBox').hidden)fillCuSel()}
$('cuSel').onchange=()=>{const c=custs[$('cuSel').value];if(c&&c.phone)$('cmob').value=c.phone};
function drawCus(){
  const q=($('cuQ').value||'').trim().toLowerCase();
  const a=Object.entries(custs).filter(([,c])=>!q||c.name.toLowerCase().includes(q)||(c.phone||'').includes(q)).sort((x,y)=>(y[1].due||0)-(x[1].due||0));
  $('cuTot').innerHTML=`<div class="st main" style="margin-top:12px"><small>Total receivable</small><b>${fm(Object.values(custs).reduce((s,c)=>s+(c.due>0?c.due:0),0))}</b></div>`;
  $('cuList').innerHTML=a.map(([id,c])=>`<div class="it" data-s="${id}"><i class="av" style="background:#e39a1426;color:#c07a00">${esc(c.name[0]||'?').toUpperCase()}</i><div class="mid"><b>${esc(c.name)}</b><small>${esc(c.phone||'')}</small></div><span class="chip ${c.due>0?'no':''}">${c.due>0?'Due '+fm(c.due):'Settled'}</span></div>`).join('')||'<p class="empty" style="margin-top:14px">No customers yet.</p>';
  fillCuSel();
}
$('cuQ').oninput=drawCus;
$('cuList').onclick=e=>{const r=e.target.closest('.it');if(r)openCus(r.dataset.s)};
function openCus(id,fb){
  cuEd=id||null;cuBill=!!fb;const c=id?custs[id]:null;
  $('cuH').textContent=c?'Edit customer':'New customer';$('cuN').value=c?.name||'';$('cuP').value=c?.phone||'';
  $('cuPay').hidden=!c;if(c){$('cuD').textContent=fm(c.due||0);$('cuA').value=''}
  $('cuSheet').hidden=false;
}
$('newCus').onclick=()=>openCus();$('cuNew').onclick=()=>openCus(null,true);$('cuX').onclick=()=>$('cuSheet').hidden=true;
$('cuS').onclick=()=>{
  const n=$('cuN').value.trim(),p=$('cuP').value.replace(/\D/g,'');
  if(!n)return toast('Enter the customer name');
  if(p&&p.length!==10)return toast('Mobile number must be 10 digits');
  const ref=cuEd?doc(db,'customers',cuEd):doc(collection(db,'customers'));
  if(cuBill)pendCu=ref.id;
  setDoc(ref,{name:n,phone:p,...(cuEd?{}:{due:0})},{merge:true}).catch(e=>toast('Could not save: '+e.code));
  log('Customer',(cuEd?'Edited ':'Added ')+n);$('cuSheet').hidden=true;toast('Customer saved');
};
$('cuR').onclick=()=>{
  const a=parseFloat($('cuA').value),c=custs[cuEd];if(!(a>0))return toast('Enter the payment amount');
  const bt=writeBatch(db);
  bt.update(doc(db,'customers',cuEd),{due:increment(-a)});
  bt.set(doc(collection(db,'txns')),{date:ymd(new Date()),ts:serverTimestamp(),type:'in',cat:'Customer payment',amt:a,mode:$('cuM').value,note:c.name});
  bt.commit().catch(e=>toast('Could not save: '+e.code));
  log('Customer','Received '+fm(a)+' from '+c.name);$('cuSheet').hidden=true;toast('Payment recorded');
};
$('cuW').onclick=()=>{
  const c=custs[cuEd];if(!c)return;
  const t=`Hello ${c.name}, your pending balance at ${cfg.shop} is ${fm(c.due||0)}. Please pay at your earliest convenience.`+(cfg.upi?` UPI: ${cfg.upi}.`:'')+' Thank you!';
  window.open('https://wa.me/'+(c.phone?'91'+c.phone:'')+'?text='+encodeURIComponent(t),'_blank');
};

/* ---------- Hold bills ---------- */
const svHolds=()=>{try{localStorage.setItem('holds',JSON.stringify(holds))}catch(e){}};
const drawHeld=()=>{$('bheld').textContent='Held ('+holds.length+')'};
function drawHoldList(){
  $('hdList').innerHTML=holds.map((h,i)=>`<div class="bl"><div class="kv"><b>${h.bill.length} item(s) | ${fm(h.bill.reduce((s,r)=>s+r.r*r.q,0))}</b><small>${new Date(h.t).toTimeString().slice(0,5)}</small></div><div class="row" style="margin-top:8px"><button data-a="r" data-i="${i}">Resume</button><button class="g" data-a="d" data-i="${i}" style="color:var(--rd)">Delete</button></div></div>`).join('')||'<p class="empty">No held bills.</p>';
}
$('bhold').onclick=()=>{
  if(!bill.length)return toast('Bill is empty');
  holds.push({t:Date.now(),bill,dc:$('dcOn').checked,dt:$('dcT').value,dv:$('dcV').value,mob:$('cmob').value,pay:$('pay').value});
  svHolds();resetBill();drawHeld();toast('Bill held');
};
$('bheld').onclick=()=>{drawHoldList();$('holdSheet').hidden=false};
$('hdX').onclick=()=>$('holdSheet').hidden=true;
$('hdList').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const i=+b.dataset.i,h=holds[i];
  if(b.dataset.a==='d')holds.splice(i,1);
  else{
    if(bill.length&&!confirm('Replace the current bill?'))return;
    bill=h.bill;$('dcOn').checked=h.dc;$('dcBox').hidden=!h.dc;$('dcT').value=h.dt;$('dcV').value=h.dv;$('cmob').value=h.mob;$('pay').value=h.pay;
    holds.splice(i,1);$('holdSheet').hidden=true;cuToggle();drawBill();
  }
  svHolds();drawHeld();drawHoldList();
};
drawHeld();

/* ---------- Dashboard ---------- */
async function drawHome(){
  const ok=todayBills.filter(b=>!b.cancelled),net=b=>b.total-(b.retAmt||0);
  const sales=R(ok.reduce((s,b)=>s+net(b),0)),pf=R(ok.reduce((s,b)=>s+(b.profit||0),0));
  const rec=R(Object.values(custs).reduce((s,c)=>s+(c.due>0?c.due:0),0)),pay=R(Object.values(sups).reduce((s,c)=>s+(c.due>0?c.due:0),0));
  const low=Object.values(items).filter(i=>(i.stock??0)<=cfg.low).sort((a,b)=>(a.stock??0)-(b.stock??0));
  $('hDate').textContent=fdate(ymd(new Date()));
  $('hStats').innerHTML=`<div class="stg"><div class="st main"><small>Today's sales</small><b>${fm(sales)}</b></div><div class="st"><small>Profit</small><b>${fm(pf)}</b></div><div class="st"><small>Bills</small><b>${ok.length}</b></div><div class="st"><small>To receive</small><b>${fm(rec)}</b></div><div class="st"><small>To pay</small><b>${fm(pay)}</b></div><div class="st"><small>Items</small><b>${Object.keys(items).length}</b></div><div class="st"><small>Low stock</small><b>${low.length}</b></div></div>`;
  const tp={};ok.forEach(b=>b.items.forEach(i=>{const t=tp[i.n]||(tp[i.n]={q:0,a:0,u:i.u});t.q+=i.q-(i.rq||0);t.a+=i.a}));
  $('hTop').innerHTML=Object.entries(tp).sort((a,b)=>b[1].a-a[1].a).slice(0,5).map(([n,t])=>`<div class="it"><div class="mid"><b>${esc(n)}</b><small>${qtxt({u:t.u,q:t.q})}</small></div><b>${fm(t.a)}</b></div>`).join('')||'<p class="empty" style="margin-top:10px">No sales yet today.</p>';
  const ed=cfg.expd||30,ex=Object.values(items).filter(i=>i.exp).map(i=>({i,d:dLeft(i.exp)})).filter(x=>x.d<=ed).sort((a,b)=>a.d-b.d);
  $('hExp').innerHTML=ex.slice(0,6).map(x=>`<div class="it"><div class="mid"><b>${esc(x.i.name)}</b><small>Expiry ${fdate(x.i.exp)} | stock ${x.i.stock??0}</small></div><span class="chip ${x.d<0?'no':'lo'}">${x.d<0?'Expired':x.d+' days left'}</span></div>`).join('')||'<p class="empty" style="margin-top:10px">Nothing expiring soon.</p>';
  const lb=+lsGet('lastBackup')||0;
  $('hBk').innerHTML=Date.now()-lb>6048e5?`<div class="bl warn"><b>Backup due</b><small style="display:block;color:var(--mu)">${lb?'Last backup: '+fdate(ymd(new Date(lb))):'No backup yet'}. Tap to download one now.</small></div>`:'';
  $('hLow').innerHTML=low.slice(0,6).map(i=>`<div class="it"><div class="mid"><b>${esc(i.name)}</b><small>${esc(i.barcode)}</small></div><span class="chip ${(i.stock??0)<=0?'no':'lo'}">${(i.stock??0)<=0?'Out of stock':'Left: '+i.stock+' '+(i.unit==='kg'?'kg':'pcs')}</span></div>`).join('')||'<p class="empty" style="margin-top:10px">All items are well stocked.</p>';
  if(Date.now()-lastHome>60000){
    lastHome=Date.now();
    try{const st=new Date();st.setDate(st.getDate()-6);weekB=(await getDocs(query(collection(db,'bills'),where('date','>=',ymd(st))))).docs.map(x=>x.data())}catch(e){}
  }
  const days=[...Array(7)].map((_,k)=>{const d=new Date();d.setDate(d.getDate()-6+k);return ymd(d)});
  const tot=days.map(d=>R(weekB.filter(b=>b.date===d&&!b.cancelled).reduce((s,b)=>s+net(b),0)));tot[6]=sales;
  const mx=Math.max(...tot,1);
  $('hChart').innerHTML='<div class="chart">'+tot.map((v,k)=>`<div><small>${v?Math.round(v):''}</small><i style="height:${Math.max(3,v/mx*90)}px"></i><small>${new Date(days[k]+'T00:00:00').toLocaleDateString('en',{weekday:'short'})}</small></div>`).join('')+'</div>';
}

function dl(name,rows){
  const c='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download=name;a.click();
}
$('cvb').onclick=()=>{const rows=[['Bill','Date','Time','Items','Subtotal','Discount','Total','Payment','Mobile']];shown.forEach(b=>rows.push([b.no,b.date,b.time,b.items.map(i=>i.n+' '+qtxt(i)).join('; '),b.sub,b.disc,b.total,b.pay,b.mob]));dl('bills-'+$('cd').value+'.csv',rows)};
$('cvi').onclick=()=>{const rows=[['Barcode','Name','Type','Unit','MRP','Price','Cost','Stock']];Object.values(items).forEach(i=>rows.push([i.barcode,i.name,i.type,i.unit,i.mrp,i.price,i.cost,i.stock]));dl('saman-backup.csv',rows)};
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('.it,summary'))hv(8);
  const b=e.target.closest('button');if(!b)return;
  hv(10);
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height),s=document.createElement('span');
  s.className='rp';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.appendChild(s);setTimeout(()=>s.remove(),520);
},{passive:true});
/* ---------- Purchase & Suppliers ---------- */
function drawBuy(){
  $('supList').innerHTML=Object.entries(sups).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,s])=>`<div class="it" data-s="${id}"><i class="av" style="background:#0d5c5420;color:var(--ac)">${esc(s.name[0]||'?').toUpperCase()}</i><div class="mid"><b>${esc(s.name)}</b><small>${esc(s.phone||'')}</small></div><span class="chip ${s.due>0?'no':''}">${s.due>0?'Due '+fm(s.due):'Settled'}</span></div>`).join('')||'<p class="empty" style="margin-top:14px">No suppliers yet.</p>';
  $('buyList').innerHTML=purchases.map(p=>`<details class="bl"><summary>${p.no} | ${esc(p.sup||'Cash purchase')} | <b>${fm(p.total)}</b>${p.due>0?' | due '+fm(p.due):''}</summary>${p.items.map(i=>`<div style="font-size:14px;color:var(--mu)">${esc(i.n)}: ${R(i.q)} x ${fm(i.c)} = ${fm(i.a)}</div>`).join('')}<div style="font-size:14px;color:var(--mu)">${fdate(p.date)}</div></details>`).join('')||'<p class="empty" style="margin-top:14px">No purchases yet.</p>';
}
$('supList').onclick=e=>{const r=e.target.closest('.it');if(r)openSup(r.dataset.s)};
function openSup(id){
  supEd=id||null;const s=id?sups[id]:null;
  $('supH').textContent=s?'Edit supplier':'New supplier';$('spN').value=s?.name||'';$('spP').value=s?.phone||'';
  $('spPay').hidden=!s;if(s){$('spD').textContent=fm(s.due||0);$('spA').value=''}
  $('supSheet').hidden=false;
}
$('newSup').onclick=()=>openSup();$('supX').onclick=()=>$('supSheet').hidden=true;
$('spS').onclick=()=>{
  const n=$('spN').value.trim();if(!n)return toast('Enter supplier name');
  const ref=supEd?doc(db,'suppliers',supEd):doc(collection(db,'suppliers'));
  setDoc(ref,{name:n,phone:$('spP').value.trim(),...(supEd?{}:{due:0})},{merge:true}).catch(e=>toast('Could not save: '+e.code));
  log('Supplier',(supEd?'Edited ':'Added ')+n);$('supSheet').hidden=true;toast('Supplier saved');
};
$('spR').onclick=()=>{
  const a=parseFloat($('spA').value),s=sups[supEd];if(!(a>0))return toast('Enter the payment amount');
  const sb=writeBatch(db);sb.update(doc(db,'suppliers',supEd),{due:increment(-a)});sb.set(doc(collection(db,'txns')),{date:ymd(new Date()),ts:serverTimestamp(),type:'out',cat:'Supplier payment',amt:a,mode:'Cash',note:s.name});sb.commit().catch(e=>toast('Could not save: '+e.code));
  log('Supplier','Paid '+fm(a)+' to '+s.name);$('supSheet').hidden=true;toast('Payment recorded');
};
function openBuy(){
  buy=[];$('byD').value=ymd(new Date());$('byP').value='';
  $('bySup').innerHTML='<option value="">Cash purchase (no supplier)</option>'+Object.entries(sups).map(([id,s])=>`<option value="${id}">${esc(s.name)}</option>`).join('');
  drawBy();$('buySheet').hidden=false;
}
$('newBuy').onclick=openBuy;$('buyX').onclick=()=>$('buySheet').hidden=true;
const byTot=()=>R(buy.reduce((s,r)=>s+r.q*r.c,0));
function updBy(){const t=byTot(),p=$('byP').value===''?t:parseFloat($('byP').value)||0;$('byT').textContent=fm(t);$('byDue').textContent=fm(Math.max(0,R(t-p)))}
function drawBy(){
  $('byList').innerHTML=buy.map((r,i)=>`<div class="bl"><div class="kv"><b>${esc(r.n)}</b><button class="g" data-i="${i}" style="color:var(--rd);padding:2px 10px">✕</button></div><div class="row"><div><label>Qty (${r.u==='kg'?'kg':'pcs'})</label><input type="number" inputmode="decimal" data-i="${i}" data-f="q" value="${r.q}"></div><div><label>Purchase price (₹)</label><input type="number" inputmode="decimal" data-i="${i}" data-f="c" value="${r.c||''}"></div></div></div>`).join('')||'<p class="empty" style="margin-top:14px">Scan or search items to add.</p>';
  updBy();
}
function addBuy(it){const r=buy.find(x=>x.b===it.barcode);if(r)r.q++;else buy.push({b:it.barcode,n:it.name,u:it.unit,q:1,c:it.cost||0});drawBy()}
$('byList').oninput=e=>{const f=e.target.dataset.f;if(f){buy[+e.target.dataset.i][f]=parseFloat(e.target.value)||0;updBy()}};
$('byList').onclick=e=>{const b=e.target.closest('button');if(b){buy.splice(+b.dataset.i,1);drawBy()}};
$('byP').oninput=updBy;
$('byScan').onclick=()=>{
  $('sinfo').textContent='Scan items to add';
  scan(c=>{const it=items[c];if(!it){toast('Item not found. Add it in Items first.');return}addBuy(it);$('sinfo').textContent=it.name+' added'},true);
};
$('byQ').oninput=()=>{
  const q=$('byQ').value.trim().toLowerCase();
  $('byRes').innerHTML=q?Object.values(items).filter(i=>i.name.toLowerCase().includes(q)||i.barcode.includes(q)).slice(0,6).map(i=>`<div class="it" data-b="${esc(i.barcode)}"><b>${esc(i.name)}</b><span class="pr">${fm(i.price)}</span></div>`).join(''):'';
};
$('byRes').onclick=e=>{const r=e.target.closest('.it');if(r){addBuy(items[r.dataset.b]);$('byQ').value='';$('byRes').innerHTML=''}};
$('byS').onclick=()=>{
  if(!buy.length)return toast('Add at least one item');
  if(buy.some(r=>!(r.q>0)||!(r.c>0)))return toast('Enter quantity and purchase price for every item');
  const t=byTot(),paid=$('byP').value===''?t:parseFloat($('byP').value)||0;
  if(paid>t)return toast('Paid amount cannot exceed the total');
  const sid=$('bySup').value,sup=sid?sups[sid].name:'',due=R(t-paid),d=$('byD').value||ymd(new Date());
  if(due>0&&!sid)return toast('Choose a supplier for a credit purchase');
  const no='P-'+d.slice(8)+d.slice(5,7)+'-'+String(purchases.filter(p=>p.date===d).length+1).padStart(3,'0');
  const bt=writeBatch(db);
  bt.set(doc(collection(db,'purchases')),{no,date:d,ts:serverTimestamp(),sid,sup,items:buy.map(r=>({b:r.b,n:r.n,u:r.u,q:r.q,c:r.c,a:R(r.q*r.c)})),total:t,paid,due});
  buy.forEach(r=>{if(items[r.b])bt.update(doc(db,'items',r.b),{stock:increment(r.q),cost:r.c})});
  if(sid&&due>0)bt.update(doc(db,'suppliers',sid),{due:increment(due)});
  bt.commit().catch(e=>toast('Could not save purchase: '+e.code));
  log('Purchase',no+' saved: '+fm(t)+' | '+buy.length+' item(s)'+(sup?' | '+sup:'')+(due?' | due '+fm(due):''));
  $('buySheet').hidden=true;hv([18,40,18]);toast('Purchase '+no+' saved. Stock updated.');
};

/* ---------- GST, expiry, helpers ---------- */
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
function devCode(){let c=lsGet('dev');if(!c){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';c=A[Math.random()*A.length|0]+A[Math.random()*A.length|0];try{localStorage.setItem('dev',c)}catch(e){}}return c}
function calcTax(its,f){let t=0,x=0;its.forEach(i=>{const a=i.a*f,r=i.g||0,tb=a/(1+r/100);t+=tb;x+=a-tb});return{taxable:R(t),cgst:R(x/2),sgst:R(x/2)}}
const dLeft=e=>Math.ceil((new Date(e+'T00:00:00')-new Date().setHours(0,0,0,0))/864e5);
function expChip(i){if(!i.exp)return'';const d=dLeft(i.exp);return d<0?'<span class="chip no">Expired</span>':d<=(cfg.expd||30)?`<span class="chip lo">Exp in ${d}d</span>`:''}

/* ---------- Reports ---------- */
$('rF').value=ymd(new Date(new Date().getFullYear(),new Date().getMonth(),1));$('rT').value=ymd(new Date());
$('rGo').onclick=async()=>{
  const f=$('rF').value,t=$('rT').value;if(!f||!t||f>t)return toast('Choose a valid date range');
  $('rOut').innerHTML='<p class="empty">Loading...</p>';
  try{
    const g=c=>getDocs(query(collection(db,c),where('date','>=',f),where('date','<=',t))).then(q=>q.docs.map(x=>x.data()));
    const [bl,pu,tx]=await Promise.all([g('bills'),g('purchases'),g('txns')]);
    drawRep(f,t,bl,pu,tx);
  }catch(e){$('rOut').innerHTML='<p class="empty">Could not load the report: '+esc(e.code||'')+'</p>'}
};
function drawRep(f,t,bl,pu,tx){
  const ok=bl.filter(b=>!b.cancelled),net=b=>b.total-(b.retAmt||0),sm=(a,fn)=>R(a.reduce((s,x)=>s+fn(x),0));
  const r={f,t,n:ok.length,sales:sm(ok,net),profit:sm(ok,b=>b.profit||0),disc:sm(ok,b=>b.disc||0),pur:sm(pu,p=>p.total),
    exp:sm(tx.filter(x=>x.type==='out'&&x.cat!=='Supplier payment'),x=>x.amt),inc:sm(tx.filter(x=>x.type==='in'&&x.cat!=='Customer payment'),x=>x.amt),cat:{},itm:{},day:{},pay:{},gst:{}};
  ok.forEach(b=>{
    const k=b.sub?b.total/b.sub:1;r.day[b.date]=(r.day[b.date]||0)+net(b);r.pay[b.pay]=(r.pay[b.pay]||0)+net(b);
    b.items.forEach(i=>{
      const q=i.q-(i.rq||0),a=i.r*q*k,c=items[i.b]?.cat||'Uncategorized';
      r.cat[c]=(r.cat[c]||0)+a;const m=r.itm[i.n]||(r.itm[i.n]={q:0,a:0,u:i.u});m.q+=q;m.a+=a;
      if(b.gst){const rt=i.g||0,g=r.gst[rt]||(r.gst[rt]={tb:0,tx:0}),tb=a/(1+rt/100);g.tb+=tb;g.tx+=a-tb}
    });
  });
  r.net=R(r.profit-r.exp+r.inc);repData=r;
  const tbl=(title,o,fn)=>{const e=Object.entries(o).sort((a,b)=>(b[1].a??b[1])-(a[1].a??a[1]));return e.length?`<div class="sh2">${title}</div><div class="bl">${e.map(([k,v])=>`<div class="kv"><span>${esc(k)}</span><b>${fn(v)}</b></div>`).join('')}</div>`:''};
  $('rOut').innerHTML=`<div class="bl" style="margin-top:14px"><b>${esc(cfg.shop)}</b><small style="display:block;color:var(--mu)">Report: ${fdate(f)} to ${fdate(t)}</small></div>
  <div class="stg"><div class="st main"><small>Net sales (${r.n} bills)</small><b>${fm(r.sales)}</b></div><div class="st"><small>Profit (gross)</small><b>${fm(r.profit)}</b></div><div class="st"><small>Discount</small><b>${fm(r.disc)}</b></div><div class="st"><small>Purchases</small><b>${fm(r.pur)}</b></div><div class="st"><small>Expenses</small><b>${fm(r.exp)}</b></div><div class="st wide"><small>Net profit (profit - expenses + other income)</small><b>${fm(r.net)}</b></div></div>`
  +tbl('Sales by category',r.cat,v=>fm(v))+tbl('Top items',Object.fromEntries(Object.entries(r.itm).sort((a,b)=>b[1].a-a[1].a).slice(0,10)),v=>qtxt({u:v.u,q:v.q})+' | '+fm(v.a))+tbl('Payment mode',r.pay,v=>fm(v))+tbl('Day-wise sales',Object.fromEntries(Object.entries(r.day).sort()),v=>fm(v))
  +(Object.keys(r.gst).length?`<div class="sh2">GST summary</div><div class="bl">${Object.entries(r.gst).map(([k,v])=>`<div class="kv"><span>${k}% | taxable ${fm(v.tb)}</span><b>CGST ${fm(v.tx/2)} + SGST ${fm(v.tx/2)}</b></div>`).join('')}</div>`:'');
}
$('rCsv').onclick=()=>{
  const r=repData;if(!r)return toast('Generate a report first');
  const o=e=>Object.entries(e);
  dl('report-'+r.f+'-to-'+r.t+'.csv',[[cfg.shop,'Report',r.f,r.t],[],['Summary'],['Bills',r.n],['Net sales',r.sales],['Gross profit',r.profit],['Discount',r.disc],['Purchases',r.pur],['Expenses',r.exp],['Other income',r.inc],['Net profit',r.net],[],['Category','Sales'],...o(r.cat).map(([k,v])=>[k,R(v)]),[],['Item','Qty','Sales'],...o(r.itm).map(([k,v])=>[k,R(v.q),R(v.a)]),[],['Date','Sales'],...o(r.day).sort().map(([k,v])=>[k,R(v)]),[],['GST %','Taxable','CGST','SGST'],...o(r.gst).map(([k,v])=>[k,R(v.tb),R(v.tx/2),R(v.tx/2)])]);
};
$('rPdf').onclick=()=>{if(!repData)return toast('Generate a report first');document.body.dataset.p='x';setTimeout(()=>window.print(),100)};

/* ---------- Staff ---------- */
function drawStaff(){
  $('stList').innerHTML=Object.entries(staffMap).map(([e,s])=>`<div class="kv" style="padding:6px 0"><div><b>${esc(s.name||e)}</b><small style="display:block;color:var(--mu)">${esc(e)} | ${s.active?'Active':'Disabled'}</small></div><div class="qc"><button class="g" data-e="${esc(e)}" data-a="t" style="padding:6px 10px;font-size:13px">${s.active?'Disable':'Enable'}</button><button class="g" data-e="${esc(e)}" data-a="r" style="padding:6px 10px;font-size:13px">Reset password</button></div></div>`).join('')||'<small style="color:var(--mu)">No staff added yet.</small>';
}
$('stList').onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;const em=b.dataset.e;
  if(b.dataset.a==='t'){setDoc(doc(db,'staff',em),{active:!staffMap[em].active},{merge:true}).catch(er=>toast('Could not save: '+er.code));log('Staff',(staffMap[em].active?'Disabled ':'Enabled ')+em)}
  else{try{await sendPasswordResetEmail(auth,em);toast('Reset link sent to '+em)}catch(er){toast('Could not send: '+er.code)}}
};
$('stA').onclick=async()=>{
  const n=$('stN').value.trim(),em=$('stE').value.trim().toLowerCase(),pw=$('stP').value;
  if(!n||!/^\S+@\S+\.\S+$/.test(em))return toast('Enter the staff name and a valid email');
  if(pw.length<6)return toast('Password must be at least 6 characters');
  const done=m=>{setDoc(doc(db,'staff',em),{name:n,email:em,active:true}).catch(()=>{});log('Staff','Added '+n+' ('+em+')');['stN','stE','stP'].forEach(i=>$(i).value='');toast(m)};
  try{secApp=secApp||initializeApp(FB,'sec');const a2=getAuth(secApp);await createUserWithEmailAndPassword(a2,em,pw);await signOut(a2);done('Staff added')}
  catch(er){if(er.code==='auth/email-already-in-use')done('This email already had an account. Access granted.');else toast('Could not add staff: '+(er.code||''))}
};

/* ---------- Backup and restore ---------- */
const COLS=['items','customers','suppliers','purchases','bills','txns','days','meta'];
function bkInfo(){const lb=+lsGet('lastBackup')||0;$('bkInfo').textContent=lb?'Last backup downloaded: '+fdate(ymd(new Date(lb))):'No backup downloaded yet. Please take one regularly.'}
async function doBackup(){
  toast('Preparing backup...');
  try{
    const out={app:'SS RETAIL SOLUTION',at:new Date().toISOString(),data:{}};
    for(const c of COLS){const q=await getDocs(collection(db,c));out.data[c]=q.docs.map(d=>{const x={id:d.id,...d.data()};Object.keys(x).forEach(k=>{if(x[k]&&x[k].toMillis)x[k]={__t:x[k].toMillis()}});return x})}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='ss-retail-backup-'+ymd(new Date())+'.json';a.click();
    try{localStorage.setItem('lastBackup',Date.now())}catch(e){}
    log('Backup','Full backup downloaded');$('hBk').innerHTML='';bkInfo();toast('Backup downloaded');
  }catch(e){toast('Backup failed: '+(e.code||e.message))}
}
$('bkNow').onclick=doBackup;$('hBk').onclick=doBackup;
$('bkRes').onclick=()=>$('bkFile').click();
$('bkFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const j=JSON.parse(await f.text());if(!j.data)throw new Error('bad file');
    const n=COLS.reduce((s,c)=>s+(j.data[c]||[]).length,0);
    if(!confirm('Restore '+n+' records from this backup? Matching records will be overwritten.'))return;
    let bt=writeBatch(db),k=0,done=0;
    for(const c of COLS)for(const rec of (j.data[c]||[])){
      const {id,...v}=rec;Object.keys(v).forEach(key=>{if(v[key]&&v[key].__t)v[key]=Timestamp.fromMillis(v[key].__t)});
      bt.set(doc(db,c,id),v);k++;done++;
      if(k>=400){await bt.commit();bt=writeBatch(db);k=0;toast('Restoring '+done+' of '+n)}
    }
    await bt.commit();log('Backup','Restored '+n+' records');toast('Restore complete');
  }catch(er){toast('Could not restore: invalid file or no internet')}
};

/* ---------- Settings ---------- */
function fillSet(){
  $('sShop').value=cfg.shop||'';$('sAddr').value=cfg.addr||'';$('sPh').value=cfg.ph||'';$('sUpi').value=cfg.upi||'';$('sFoot').value=cfg.foot||'';
  $('sLow').value=cfg.low;$('sGst').checked=!!cfg.gst;$('sGstin').value=cfg.gstin||'';$('sExp').value=cfg.expd??30;bkInfo();$('sPw').value=cfg.pw||'58mm';$('sSnd').checked=!!cfg.snd;$('sVib').checked=!!cfg.vib;
}
$('sSave').onclick=()=>{
  const up=$('sUpi').value.trim();
  if(up&&!/^[\w.\-]{2,}@[\w.\-]{2,}$/.test(up))return toast('Enter a valid UPI ID, like name@bank');
  const gs=$('sGstin').value.trim().toUpperCase();
  if($('sGst').checked&&gs&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(gs))return toast('Enter a valid 15-character GSTIN');
  const d={gst:$('sGst').checked,gstin:gs,expd:Math.max(1,parseInt($('sExp').value)||30),shop:$('sShop').value.trim()||'SS RETAIL SOLUTION',addr:$('sAddr').value.trim(),ph:$('sPh').value.trim(),upi:$('sUpi').value.trim(),foot:$('sFoot').value.trim(),low:Math.max(0,parseInt($('sLow').value)||0),pw:$('sPw').value,snd:$('sSnd').checked,vib:$('sVib').checked};
  setDoc(doc(db,'meta','settings'),d,{merge:true}).catch(e=>toast('Could not save: '+e.code));
  cfg={...cfg,...d};applyCfg();render();log('Settings','Settings updated');toast('Settings saved');
};
$('pwBtn').onclick=async()=>{
  try{await sendPasswordResetEmail(auth,auth.currentUser.email);toast('Reset link sent to '+auth.currentUser.email)}
  catch(e){toast('Could not send: '+e.code)}
};

/* ---------- Activity log ---------- */
function log(act,detail){
  try{setDoc(doc(collection(db,'logs')),{ts:serverTimestamp(),user:auth.currentUser?.email||'',act,detail}).catch(()=>{})}catch(e){}
}
const LI={Bill:'🧾',Item:'📦',Settings:'⚙️',Login:'🔐',Purchase:'📥',Supplier:'🏭',Customer:'👥',Cashbook:'📒',Staff:'👤',Backup:'💾'};
$('logBtn').onclick=async()=>{
  $('logSheet').hidden=false;$('logList').innerHTML='<p class="empty">Loading...</p>';
  try{
    const q=await getDocs(query(collection(db,'logs'),orderBy('ts','desc'),limit(100)));
    $('logList').innerHTML=q.docs.length?q.docs.map(d=>{const x=d.data(),t=x.ts?x.ts.toDate():new Date();return `<div class="lg"><i>${LI[x.act]||'•'}</i><div><b>${esc(x.detail)}</b><small>${esc(x.act)} | ${fdate(ymd(t))} ${ftime(t.toTimeString().slice(0,5))}</small></div></div>`}).join(''):'<p class="empty">No activity yet.</p>';
  }catch(e){$('logList').innerHTML='<p class="empty">Could not load log: '+esc(e.code||'')+'</p>'}
};
$('logX').onclick=()=>$('logSheet').hidden=true;
$('logClr').onclick=async()=>{
  if(!confirm('Delete logs older than 90 days?'))return;
  try{
    const q=await getDocs(query(collection(db,'logs'),where('ts','<',new Date(Date.now()-90*864e5)),limit(400)));
    if(!q.size)return toast('No old logs found');
    const b=writeBatch(db);q.docs.forEach(d=>b.delete(d.ref));await b.commit();toast(q.size+' old log(s) deleted');
  }catch(e){toast('Could not delete: '+e.code)}
};

drawBill();

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
