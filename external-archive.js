(() => {
"use strict";
const CSV="https://raw.githubusercontent.com/agnogad/Turkishbook-archive/main/data.csv";
const LIBS="https://raw.githubusercontent.com/agnogad/Turkishbook-archive/main/libs.json";
const tab=document.createElement("button");
tab.className="tab";tab.dataset.filter="external";tab.textContent="Harici Arşiv";
document.getElementById("tabs")?.appendChild(tab);
let loaded=false,items=[];
const clean=s=>String(s||"").toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim();
function csv(text){
 const out=[];let row=[],v="",q=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'&&text[i+1]==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}else if(c==='"')q=true;else if(c===","){row.push(v);v="";}else if(c==="\n"){row.push(v.replace(/\r$/,""));out.push(row);row=[];v="";}else v+=c;}
 if(v||row.length){row.push(v.replace(/\r$/,""));out.push(row);}return out;
}
function existingIndex(){
 const entries=[...document.querySelectorAll("#bookGrid .book")].map(el=>clean((el.querySelector(".bookinfo h3")?.textContent||"")+" "+(el.querySelector(".bookinfo p")?.textContent||"")));
 const tokens=new Map();
 for(const s of entries){const a=[...new Set(s.split(" ").filter(x=>x.length>2))];for(const t of a){if(!tokens.has(t))tokens.set(t,[]);tokens.get(t).push(a);}}
 return tokens;
}
function duplicate(name,index){
 const s=clean(name.replace(/\.(pdf|epub)$/i,"")),a=[...new Set(s.split(" ").filter(x=>x.length>2))];if(a.length<3)return false;
 const candidates=new Set();for(const t of a)for(const other of index.get(t)||[])candidates.add(other.join(" "));
 for(const c of candidates){const b=c.split(" ");let n=0;for(const t of a)if(b.includes(t))n++;if(n>=3&&n/Math.min(a.length,b.length)>=.82)return true;}
 return false;
}
async function load(){
 const grid=document.getElementById("bookGrid"),count=document.getElementById("resultCount"),idx=existingIndex();
 grid.innerHTML='<div class="loading"><div class="spinner"></div>Harici arşiv taranıyor, mevcut kitaplar ayıklanıyor...</div>';
 try{
  const [a,b]=await Promise.all([fetch(CSV),fetch(LIBS)]);
  if(!a.ok||!b.ok)throw Error("Arşiv dosyaları alınamadı.");
  const [text,libs]=await Promise.all([a.text(),b.json()]);
  const map=Object.fromEntries(libs.map(x=>["Kütüphane "+x.id,x.url]));
  const seen=new Set(),rows=csv(text),fresh=[];
  for(const r of rows.slice(1)){
   if(r.length<3)continue;const name=(r[0]||"").trim(),lib=(r[2]||"").trim();
   if(!/\.pdf$/i.test(name))continue;
   const k=clean(name.replace(/\.pdf$/i,""));if(!k||seen.has(k)||duplicate(name,idx))continue;seen.add(k);
   fresh.push({name,lib,size:r[1]||"",url:map[lib]||""});
  }
  items=fresh;loaded=true;show();count.textContent=items.length.toLocaleString("tr-TR")+" yeni arşiv kaydı";
 }catch(e){grid.innerHTML='<div class="empty">Harici arşiv yüklenemedi: '+String(e.message||e)+'</div>';}
}
function show(){
 const grid=document.getElementById("bookGrid"),q=(document.getElementById("searchInput")?.value||"").toLocaleLowerCase("tr-TR");
 const arr=items.filter(x=>(x.name+" "+x.lib).toLocaleLowerCase("tr-TR").includes(q));
 if(!arr.length){grid.innerHTML='<div class="empty">Mükerrer olmayan yeni kitap kaydı bulunamadı.</div>';return;}
 grid.innerHTML=arr.slice(0,500).map((x,i)=>'<article class="book" data-archive="'+i+'"><div class="cover" style="background:linear-gradient(145deg,#315c55,#17332f)"><div class="author">HARİCİ ARŞİV · '+x.lib+'</div><div class="title">'+esc(x.name.replace(/\.pdf$/i,""))+'</div><div class="ornament">✦</div></div><div class="bookinfo"><h3>'+esc(x.name.replace(/\.pdf$/i,""))+'</h3><p>'+esc(x.lib)+' · '+esc(x.size)+'</p><div class="bookmeta"><span>PDF KAYDI</span><span>'+(x.url?"Kütüphaneye git":"Bağlantı eksik")+'</span></div></div></article>').join("");
 grid.querySelectorAll("[data-archive]").forEach(el=>el.addEventListener("click",()=>{const x=arr[Number(el.dataset.archive)];if(x?.url)window.open(x.url,"_blank","noopener");else alert("Bu kaydın bağlantısı libs.json içinde bulunmuyor.");}));
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
tab.addEventListener("click",()=>{document.querySelectorAll("#tabs .tab").forEach(x=>x.classList.remove("active"));tab.classList.add("active");document.getElementById("sectionTitle").textContent="Harici Arşiv · Mükerrer olmayan kitaplar";if(!loaded)load();else show();});
document.getElementById("searchInput")?.addEventListener("input",()=>{if(tab.classList.contains("active")&&loaded)show();});
})();