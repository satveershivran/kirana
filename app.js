import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot,runTransaction,serverTimestamp,query,where,getDocs,writeBatch,increment} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app=initializeApp({
  apiKey:"AIzaSyDtbDMjyLSzK-ZgpYZCbqhHNMQNaRDyib8",
  authDomain:"ss-kirana-solution.firebaseapp.com",
  projectId:"ss-kirana-solution",
  storageBucket:"ss-kirana-solution.firebasestorage.app",
  messagingSenderId:"842790058671",
  appId:"1:842790058671:web:ab929d6990f55b6bc4325a"
});
const auth=getAuth(app);
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const $=id=>document.getElementById(id);
const hv=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
let items={},unsub=null,editing=null,pend=null,paused=false;

function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,2500)}
function beep(){hv(25);try{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator();o.frequency.value=1000;o.connect(c.destination);o.start();setTimeout(()=>{o.stop();c.close()},120)}catch(e){}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- Login ---------- */
onAuthStateChanged(auth,u=>{
  $('login').hidden=!!u;$('app').hidden=!u;
  if(unsub){unsub();unsub=null}
  if(tdUnsub){tdUnsub();tdUnsub=null;tdDate=''}
  if(u){watchToday();unsub=onSnapshot(collection(db,'items'),s=>{items={};s.forEach(d=>items[d.id]=d.data());render()},e=>toast('Data nahi aaya: '+e.code))}
});
$('lbtn').onclick=async()=>{
  $('lerr').textContent='';
  try{await signInWithEmailAndPassword(auth,$('em').value.trim(),$('pw').value)}
  catch(e){$('lerr').textContent='Email ya password galat hai, ya internet nahi hai.'}
};
$('out').onclick=()=>signOut(auth);

/* ---------- List ---------- */
function rowHtml(i){
  const h=[...i.name].reduce((a,c)=>a*31+c.charCodeAt(0),7)%360,u=i.unit==='kg'?'kg':'pcs',st=i.stock??0;
  const c=st<=0?'<span class="chip no">Stock khatam</span>':st<=5?`<span class="chip lo">Kam stock: ${st} ${u}</span>`:`<span class="chip">Stock ${st} ${u}</span>`;
  return `<div class="it" data-b="${esc(i.barcode)}"><i class="av" style="background:hsl(${h} 55% 45%/.18);color:hsl(${h} 60% 50%)">${esc(i.name[0]||'?').toUpperCase()}</i><div class="mid"><b>${esc(i.name)}</b><small>${esc(i.barcode)}${i.type==='loose'?' | loose':''}</small>${c}</div><span class="pr">₹${i.price}${i.unit==='kg'?'/kg':''}</span></div>`;
}
function render(){
  const q=$('q').value.trim().toLowerCase();
  const arr=Object.values(items).filter(i=>!q||i.name.toLowerCase().includes(q)||i.barcode.includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  $('cnt').textContent=Object.keys(items).length+' saman'+(q?' | '+arr.length+' mile':'');
  $('list').innerHTML=arr.length?arr.map(rowHtml).join(''):'<div class="empty"><i>📦</i>Abhi koi saman nahi hai.<br>Neeche "Naya saman" dabao.</div>';
}
$('q').oninput=render;
$('list').onclick=e=>{const r=e.target.closest('.it');if(r)openForm(r.dataset.b)};

/* ---------- Form ---------- */
function setUnitLabels(){
  const u=$('ty').value.split('|')[1];
  $('prl').textContent=u==='kg'?'Rate per kg (₹)':'Bechne ka rate (₹)';
  $('stl').textContent=u==='kg'?'Stock (kg)':'Stock (piece)';
}
$('ty').onchange=setUnitLabels;
function fill(i){
  $('nm').value=i?i.name:'';$('mrp').value=i?.mrp??'';$('pr').value=i?.price??'';$('st').value=i?.stock??'';
  $('ty').value=i?i.type+'|'+i.unit:'packed|pcs';setUnitLabels();
  $('del').hidden=$('prt').hidden=!i;
}
function openForm(code){
  const i=code?items[code]:null;editing=i?code:null;
  $('sh').textContent=i?'Saman badlo':'Naya saman';
  $('bc').value=code||'';fill(i);$('sheet').hidden=false;
  if(code&&!i)toast('Naya barcode hai, saman ki jaankari bharo');
}
$('add').onclick=()=>openForm();
$('close').onclick=()=>{pend=null;$('sheet').hidden=true};
$('bc').onchange=()=>{const c=$('bc').value.trim();if(items[c]){editing=c;fill(items[c]);$('sh').textContent='Saman badlo';toast('Ye saman pehle se hai')}};
$('bscan').onclick=()=>scan(c=>{$('bc').value=c;$('bc').onchange()});
$('scBtn').onclick=()=>scan(c=>openForm(c));

$('gen').onclick=async()=>{
  if(!navigator.onLine){toast('Barcode banane ke liye internet chahiye');return}
  try{
    const ref=doc(db,'meta','counter');
    const n=await runTransaction(db,async t=>{const s=await t.get(ref);const v=(s.exists()?s.data().n:0)+1;t.set(ref,{n:v});return v});
    $('bc').value=String(2000000+n);toast('Barcode ban gaya: '+$('bc').value);
  }catch(e){toast('Barcode nahi bana: '+e.code)}
};

$('save').onclick=()=>{
  const bc=$('bc').value.trim(),nm=$('nm').value.trim(),pr=parseFloat($('pr').value);
  if(!bc)return toast('Barcode daalo ya banao');
  if(/[\/\s]/.test(bc))return toast('Barcode me space ya / nahi hona chahiye');
  if(!nm)return toast('Saman ka naam likho');
  if(!(pr>0))return toast('Bechne ka rate daalo');
  const [type,unit]=$('ty').value.split('|');
  const data={barcode:bc,name:nm,type,unit,mrp:parseFloat($('mrp').value)||0,price:pr,stock:parseFloat($('st').value)||0,updated:serverTimestamp()};
  setDoc(doc(db,'items',bc),data,{merge:true}).catch(e=>toast('Save nahi hua: '+e.code));
  $('sheet').hidden=true;toast('Save ho gaya');
  if(pend===bc){pend=null;addToBill({...data,barcode:bc});showTab('bill')}
};
$('del').onclick=()=>{
  if(!editing||!confirm('Ye saman hata dein?'))return;
  deleteDoc(doc(db,'items',editing)).catch(e=>toast('Nahi hata: '+e.code));
  $('sheet').hidden=true;toast('Hata diya');
};
$('prt').onclick=()=>{
  const bc=$('bc').value.trim();if(!bc)return;
  document.body.dataset.p='l';$('lname').textContent=$('nm').value;
  $('lprice').textContent='₹'+$('pr').value+($('ty').value.endsWith('kg')?' per kg':'');
  try{JsBarcode('#lsvg',bc,{format:'CODE128',height:55,fontSize:14,margin:4})}catch(e){return toast('Label nahi bana')}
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
    }catch(e){finish(null);toast('Camera chalu nahi hua. Permission allow karo.')}
  }else{
    try{
      await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
      zx=new ZXing.BrowserMultiFormatReader();
      zx.decodeFromVideoDevice(null,'vid',r=>{if(r)got(r.getText())});
    }catch(e){finish(null);toast('Scanner load nahi hua. Internet check karo.')}
  }
}

/* ---------- Tabs ---------- */
let curTab='items';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function showTab(t){
  curTab=t;
  for(const k of ['Items','Bill','Cash'])$('v'+k).hidden=k.toLowerCase()!==t;
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const cur=$('v'+t[0].toUpperCase()+t.slice(1));cur.classList.remove('in');void cur.offsetWidth;cur.classList.add('in');
  $('add').hidden=t!=='items';
  if(t==='cash')loadCash();
}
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
  $('qok').onclick=()=>{let v=parseFloat($('qv').value);if(!(v>0))return toast('Sahi matra daalo');if(kg&&$('qu').value==='g')v=v/1000;end();cb(v)};
  $('qno').onclick=end;
}
function popRow(c){const k=bill.findIndex(r=>r.b===c),e=$('blist').children[k];if(e){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
function bump(el){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
function info(it){$('sinfo').textContent=it.name+' jud gaya | Kul '+fm(totals().tot)}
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
  $('blist').innerHTML=bill.length?bill.map((r,i)=>`<div class="bl"><div class="kv"><b>${esc(r.n)}</b><b>${fm(r.r*r.q)}</b></div><div class="kv"><small style="color:var(--mu)">${fm(r.r)}${r.u==='kg'?'/kg':''} x ${qtxt(r)}</small><div class="qc">${r.loose?`<button class="g" data-a="e" data-i="${i}" style="color:var(--ac)">Matra badlo</button>`:`<button data-a="m" data-i="${i}">−</button><b>${r.q}</b><button data-a="p" data-i="${i}">+</button>`}<button class="g" data-a="x" data-i="${i}" style="color:var(--rd)">✕</button></div></div></div>`).join(''):'<p style="color:var(--mu);text-align:center">Bill khali hai. Scan karo ya naam se khojo.</p>';
  const t=totals();$('bsub').textContent=fm(t.sub);$('btot').textContent=fm(t.tot);bump($('btot'));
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
$('live').onclick=()=>{
  $('sinfo').textContent='Scan karte jao';
  scan(c=>{
    const it=items[c];
    if(!it){pend=c;stopScan();showTab('items');openForm(c);toast('Naya saman: jaankari bharo');return}
    addToBill(it);
  },true);
};
$('bq').oninput=()=>{
  const q=$('bq').value.trim().toLowerCase();
  $('bres').innerHTML=q?Object.values(items).filter(i=>i.name.toLowerCase().includes(q)||i.barcode.includes(q)).slice(0,6).map(i=>`<div class="it" data-b="${esc(i.barcode)}"><b>${esc(i.name)}</b><span class="pr">${fm(i.price)}</span></div>`).join(''):'';
};
$('bres').onclick=e=>{const r=e.target.closest('.it');if(r){addToBill(items[r.dataset.b]);$('bq').value='';$('bres').innerHTML=''}};
$('bclr').onclick=()=>{if(bill.length&&!confirm('Bill saaf kar dein?'))return;resetBill()};
function resetBill(){bill=[];$('dcOn').checked=false;$('dcBox').hidden=true;$('dcV').value='';$('cmob').value='';drawBill()}

let todayBills=[],tdUnsub=null,tdDate='';
function watchToday(){
  const d=ymd(new Date());if(d===tdDate)return;
  tdDate=d;if(tdUnsub)tdUnsub();
  tdUnsub=onSnapshot(query(collection(db,'bills'),where('date','==',d)),s=>{
    todayBills=s.docs.map(x=>({id:x.id,...x.data()}));
    if(curTab==='cash'&&$('cd').value===tdDate)drawCash(todayBills);
  },e=>toast('Bills nahi aaye: '+e.code));
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth.currentUser)watchToday()});

function billText(b){
  const L='━━━━━━━━━━━━━━━';
  return ['🛒 *SS KIRANA SOLUTION*',L,'🧾 Bill: *'+b.no+'*','📅 '+fdate(b.date)+'  ⏰ '+ftime(b.time),L,
    ...b.items.map((i,n)=>`${n+1}. *${i.n}*\n     ${qtxt(i)} × ₹${R(i.r)} = *${fm(i.a)}*`),L,
    'Jod: '+fm(b.sub),...(b.disc?['🎁 Chhoot: -'+fm(b.disc)]:[]),'💰 *KUL: '+fm(b.total)+'*','💳 '+b.pay,L,'🙏 Dhanyavad! Phir padhariye'].join('\n');
}
function waSend(b,mob){window.open('https://wa.me/'+(mob?'91'+mob:'')+'?text='+encodeURIComponent(billText(b)),'_blank')}
function prSend(b){
  const L=b.items.map((i,n)=>`<div><b>${n+1}. ${esc(i.n)}</b></div><div class="rc-r"><span>${qtxt(i)} x ${R(i.r)}</span><span>${R(i.a)}</span></div>`).join('');
  $('rcpt').innerHTML=`<div class="rc-h">SS KIRANA SOLUTION</div><div class="rc-d"></div><div class="rc-r"><span>Bill ${b.no}</span><span>${fdate(b.date)}</span></div><div class="rc-r"><span>Samay ${ftime(b.time)}</span><span>${b.pay}</span></div><div class="rc-d"></div>${L}<div class="rc-d"></div><div class="rc-r"><span>Jod</span><span>${fm(b.sub)}</span></div>${b.disc?`<div class="rc-r"><span>Chhoot</span><span>-${fm(b.disc)}</span></div>`:''}<div class="rc-t"><span>KUL</span><span>${fm(b.total)}</span></div><div class="rc-s">${b.items.length} saman | Dhanyavad! Phir padhariye</div>`;
  document.body.dataset.p='r';setTimeout(()=>window.print(),100);
}
function showOk(no,tot,low){$('okt').textContent=fm(tot);$('oks').textContent='Bill '+no+' save ho gaya'+(low?' | '+low+' saman ka stock kam tha':'');$('okb').hidden=false;hv([18,40,18]);clearTimeout(showOk.h);showOk.h=setTimeout(()=>$('okb').hidden=true,1500)}
function saveBill(act){
  if(!bill.length)return toast('Bill khali hai');
  const mob=$('cmob').value.replace(/\D/g,'');
  if(act==='wa'&&mob&&mob.length!==10)return toast('Mobile 10 ank ka hona chahiye');
  watchToday();
  const now=new Date(),t=totals();
  const no=String(now.getDate()).padStart(2,'0')+String(now.getMonth()+1).padStart(2,'0')+'-'+String(todayBills.length+1).padStart(3,'0');
  const b={no,date:ymd(now),time:now.toTimeString().slice(0,5),ts:serverTimestamp(),items:bill.map(r=>({b:r.b,n:r.n,u:r.u,r:r.r,q:r.q,a:R(r.r*r.q)})),sub:t.sub,disc:t.d,total:t.tot,pay:$('pay').value,mob};
  const bt=writeBatch(db);
  bt.set(doc(collection(db,'bills')),b);
  bill.forEach(r=>{if(items[r.b])bt.update(doc(db,'items',r.b),{stock:increment(-r.q)})});
  bt.commit().catch(e=>toast('Bill save nahi hua: '+e.code));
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
  if(d===tdDate)return drawCash(todayBills);
  try{const s=await getDocs(query(collection(db,'bills'),where('date','==',d)));drawCash(s.docs.map(x=>({id:x.id,...x.data()})))}
  catch(e){toast('Bills nahi aaye: '+e.code)}
}
function drawCash(a){
  shown=a.slice().sort((x,y)=>x.no<y.no?-1:1);
  const sum=k=>R(a.reduce((s,b)=>s+(!k||b.pay===k?b.total:0),0));
  $('csum').innerHTML=`<div class="stg"><div class="st main"><small>Kul bikri</small><b>${fm(sum())}</b></div><div class="st"><small>Cash</small><b>${fm(sum('Cash'))}</b></div><div class="st"><small>UPI</small><b>${fm(sum('UPI'))}</b></div><div class="st"><small>Bill</small><b>${a.length}</b></div><div class="st"><small>Chhoot</small><b>${fm(a.reduce((s,b)=>s+(b.disc||0),0))}</b></div></div>`;
  $('cbills').innerHTML=shown.map(b=>`<details class="bl"><summary>${b.no} | ${b.time} | <b>${fm(b.total)}</b> | ${b.pay}</summary>${b.items.map(i=>`<div style="font-size:14px;color:var(--mu)">${esc(i.n)}: ${qtxt(i)} = ${fm(i.a)}</div>`).join('')}${b.disc?'<div style="font-size:14px">Chhoot '+fm(b.disc)+'</div>':''}${b.mob?'<div style="font-size:14px">Mobile '+esc(b.mob)+'</div>':''}</details>`).join('')||'<p style="color:var(--mu);text-align:center">Is din koi bill nahi.</p>';
}
function dl(name,rows){
  const c='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download=name;a.click();
}
$('cvb').onclick=()=>{const rows=[['Bill','Date','Time','Saman','Jod','Chhoot','Kul','Payment','Mobile']];shown.forEach(b=>rows.push([b.no,b.date,b.time,b.items.map(i=>i.n+' '+qtxt(i)).join('; '),b.sub,b.disc,b.total,b.pay,b.mob]));dl('bills-'+$('cd').value+'.csv',rows)};
$('cvi').onclick=()=>{const rows=[['Barcode','Naam','Prakar','Unit','MRP','Rate','Stock']];Object.values(items).forEach(i=>rows.push([i.barcode,i.name,i.type,i.unit,i.mrp,i.price,i.stock]));dl('saman-backup.csv',rows)};
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('.it,summary'))hv(8);
  const b=e.target.closest('button');if(!b)return;
  hv(10);
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height),s=document.createElement('span');
  s.className='rp';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.appendChild(s);setTimeout(()=>s.remove(),520);
},{passive:true});
drawBill();

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
