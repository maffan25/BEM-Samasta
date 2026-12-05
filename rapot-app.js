/* rapot-app.js: halaman publik Rapot Kinerja (per orang).
   #rapot                              sampul buku per bagian (Kementerian, Biro, Inspektorat); mengetik di kolom cari menampilkan daftar nama
   #rapot/<bagian>                     menteri/kepala lalu anggota di satu bagian
   #rapot/<bagian>/<nama>              rapot satu orang (periode terbaru)
   #rapot/<bagian>/<nama>/<YYYY-MM>    rapot satu orang pada periode itu
   #rapot/isi/<kode>                   formulir penilaian anggota (dari barcode KPSDM), tiap bagian hanya bisa mengirim sekali */
(function(){
"use strict";
var app=document.getElementById("rapot-app");if(!app||!window.Rapot)return;
var R=window.Rapot,V=document.getElementById("rp-view"),U=R.units(),P=R.people(),D=null,T=0,IDX={},ST={q:"",g:"*"},SPY=null,LU="";
var $=function(i){return document.getElementById(i);};
var esc=function(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
var fm=function(v){return (Math.round(v*10)/10).toString().replace(".",",");};
var ini=function(n){var w=String(n).replace(/[.,]/g," ").split(/\s+/).filter(function(x){return x&&!/^(cds|m)$/i.test(x);});return ((w[0]||"?")[0]+(w[1]?w[1][0]:"")).toUpperCase();};
var unit=function(s){return U.filter(function(u){return u.slug===s;})[0];};
var av=function(n,f){return '<span class="rp-av">'+(f?'<img src="'+esc(f)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'<b>'+esc(ini(n))+'</b></span>';};
var kc=function(t){var k=R.kat(t);return '<span class="rp-k" style="--c:'+k.c+'">'+k.n+'</span>';};
var key=function(p,x){return p+"|"+x.unit.slug+"|"+x.nama;};
var rec=function(p,x){return IDX[key(p,x)]||null;};
var periodsOf=function(x){return D.periode.filter(function(p){return rec(p.id,x);});};
var tt=function(r){return R.tot(r.s);};
var person=function(us,ps){return P.filter(function(x){return x.unit.slug===us&&x.slug===ps;})[0];};
var home='<a href="#beranda">Beranda</a> / ';
var msg=function(t){return '<div class="rs-done"><b>'+t+'</b></div>';};
function head(crumb,title,lead){return '<div class="sp-top"><div class="wrap"><p class="sp-crumb">'+crumb+'</p><h1>'+title+'</h1>'+(lead?'<p class="sp-lead">'+lead+'</p>':"")+'</div></div>';}
function tgl(iso){try{var d=new Date(iso);if(isNaN(d))return "";return d.toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});}catch(e){return "";}}
function lastOf(x){var ps=periodsOf(x);if(!ps.length)return null;var p=ps[ps.length-1];return {p:p,r:rec(p.id,x)};}
function before(pid,x){var ps=periodsOf(x),i=-1,k;for(k=0;k<ps.length;k++)if(ps[k].id===pid)i=k;return i>0?{p:ps[i-1],r:rec(ps[i-1].id,x)}:null;}
function delta(t,b){
  if(!b)return "";var d=t-tt(b.r);
  return '<span class="rp-d '+(d>0?"up":d<0?"dn":"")+'">'+(d>0?"▲ naik "+fm(d)+" poin":d<0?"▼ turun "+fm(-d)+" poin":"● tetap")+' dari '+esc(b.p.nama)+'</span>';
}
function penilai(x,r){
  if(r.o==="contoh")return "Data contoh";
  if(x.kind==="menteri")return "KPSDM";
  return r.o==="kpsdm"?"KPSDM (koreksi atas penilaian "+esc(x.unit.jab.toLowerCase())+")":esc(x.unit.jab)+" "+esc(x.unit.anggota[0]||"");
}
function unitPeople(u){
  return u.anggota.map(function(n,i){
    var q=u.profil[i]||{},lead=i===0;
    return {nama:n,jabatan:lead?u.jab:"Anggota",badge:q.peran||(lead?u.jab:""),foto:q.foto,panggilan:q.panggilan,prodi:q.prodi,angkatan:q.angkatan,asal:q.asal,instagram:q.instagram,motto:q.motto,unit:u.nama,lead:lead};
  });
}

/* ===== Daftar orang ===== */
function card(x){
  var l=lastOf(x),t=l&&tt(l.r),k=l&&R.kat(t);
  return '<a class="rp-p'+(x.lead?" ldr":"")+'" href="#rapot/'+x.unit.slug+'/'+x.slug+'"'+(k?' style="--c:'+k.c+'"':"")+'>'+av(x.nama,x.foto)+
    '<span class="rp-pt"><b>'+esc(x.nama)+'</b><small>'+esc(x.jab)+' · '+esc(x.unit.pendek)+'</small></span>'+
    (l?'<span class="rp-sc"><strong>'+fm(t)+'<em>/'+R.MAX+'</em></strong>'+kc(t)+'</span>':'<span class="rp-no">Belum ada rapot</span>')+'</a>';
}
function listOut(only){
  var q=ST.q.trim().toLowerCase(),o="",n=0;
  U.forEach(function(u){
    if(only&&u.slug!==only)return;
    if(!only&&ST.g!=="*"&&u.grup!==ST.g)return;
    var L=P.filter(function(x){return x.unit.slug===u.slug;}).filter(function(x){
      return !q||(x.nama+" "+x.jab+" "+u.nama+" "+u.pendek).toLowerCase().indexOf(q)>=0;
    });
    if(!L.length)return;
    n+=L.length;
    if(only){
      var ld=L.filter(function(x){return x.lead;}),mb=L.filter(function(x){return !x.lead;});
      if(ld.length)o+='<h3 class="sp-gh">'+esc(u.jab)+'</h3><div class="rp-list rp-one">'+ld.map(card).join("")+'</div>';
      if(mb.length)o+='<h3 class="sp-gh">Anggota <small>· '+mb.length+' orang</small></h3><div class="rp-list">'+mb.map(card).join("")+'</div>';
    }else o+='<h3 class="sp-gh">'+esc(u.nama)+' <small>· '+L.length+' orang</small></h3><div class="rp-list">'+L.map(card).join("")+'</div>';
  });
  $("rp-out").innerHTML=o||'<p class="sp-empty">Tidak ada nama yang cocok dengan pencarian.</p>';
  var c=$("rp-cnt");if(c)c.textContent=n+" orang";
}
/* Sampul buku per bagian (tampilan awal #rapot) */
var GR=[["Kementerian","Kementerian"],["Biro","Biro"],["Pengawas","Inspektorat"]];
function cover(u,i){
  var m=/^(Kementerian|Biro)\s+(.+)$/.exec(u.nama),k=m?m[1]:"Pengawas",t=(m?m[2]:u.nama).replace(/\s*\([^)]*\)\s*/g," ").trim();
  var href="#rapot/"+u.slug;
  return '<article class="pd-book" style="--i:'+i+'"><a class="rp-cv" href="'+href+'" aria-label="Buka rapot '+esc(u.nama)+'"><div class="pd-cover"><span class="pd-mark"></span><small>RAPOT KINERJA</small><b class="pd-kick">'+esc(k)+'</b><h4>'+esc(t)+'</h4><i class="pd-foot">BEM STDIIS · Kabinet Samasta</i></div></a>'+
    '<div class="pd-act"><a class="btn btn-line pd-open" href="'+href+'">Buka</a><button type="button" class="btn btn-gold pd-dl" data-pdf="'+u.slug+'">Unduh PDF</button></div></article>';
}
function coverOut(){
  var o="",n=0,i=0;
  GR.forEach(function(g){
    if(ST.g!=="*"&&ST.g!==g[0])return;
    var L=U.filter(function(u){return u.grup===g[0];});
    if(!L.length)return;
    n+=L.length;
    o+='<h3 class="sp-gh">'+g[1]+'</h3><div class="pd-books fresh">'+L.map(function(u){return cover(u,i++);}).join("")+'</div>';
  });
  $("rp-out").innerHTML=o||'<p class="sp-empty">Belum ada bagian.</p>';
  var c=$("rp-cnt");if(c)c.textContent=n+" bagian";
}
function paint(only){if(!only&&!ST.q.trim())coverOut();else listOut(only);}
function listV(only){
  var u=only&&unit(only);
  if(LU!==(only||"")){ST.q="";LU=only||"";}
  var title=u?esc(u.nama):"Rapot Kinerja Samasta",crumb=u?home+'<a href="#rapot">Rapot</a> / '+esc(u.pendek):home+"Rapot";
  var o='<div class="sp-top'+(u?' rp-ut':'')+'"><div class="wrap"><p class="sp-crumb">'+crumb+'</p><h1>'+title+'</h1><p class="sp-lead">'+(u?"Menteri atau kepala bagian di atas, anggota di bawahnya. Ketuk satu nama untuk membuka rapot pribadinya.":"Pilih bagianmu, lalu buka untuk melihat rapot menteri dan anggotanya.")+'</p>';
  o+='<label class="sp-search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="rp-q" type="search" autocomplete="off" placeholder="'+(u?"Cari nama di bagian ini":"Cari nama, bagian, atau jabatan")+'" aria-label="Cari nama" value="'+esc(ST.q)+'"></label>';
  if(!u)o+='<div class="sp-chips" id="rp-gr" role="group" aria-label="Jenis bagian">'+[["*","Semua"]].concat(GR).map(function(g){return '<button type="button" class="chip" data-g="'+g[0]+'" aria-pressed="'+(ST.g===g[0])+'">'+g[1]+'</button>';}).join("")+'</div>';
  o+='<p class="rp-cnt" id="rp-cnt" aria-live="polite"></p>';
  if(u)o+='<p class="rp-pdf"><button type="button" class="btn btn-gold" data-pdf="'+u.slug+'">Unduh PDF</button></p>';
  o+='</div></div><div class="sp-res"><div class="wrap">';
  if(D.err)o+='<p class="rs-warn">Data rapot belum bisa dimuat. Periksa koneksi lalu muat ulang.</p>';
  o+='<div id="rp-out"></div>'+(u?'<p class="rp-back"><a href="#rapot">← Semua bagian</a></p>':'')+'<p class="rp-adm"><a href="admin-rapot.html">Khusus KPSDM</a></p></div></div>';
  V.innerHTML=o;paint(only);
  $("rp-q").oninput=function(){ST.q=this.value;paint(only);};
  var g=$("rp-gr");if(g)g.onclick=function(e){var b=e.target.closest("[data-g]");if(!b)return;ST.g=b.getAttribute("data-g");[].forEach.call(g.querySelectorAll("[data-g]"),function(x){x.setAttribute("aria-pressed",String(x===b));});paint(only);};
  if(u&&ST.print){ST.print=0;setTimeout(function(){window.print();},500);}
}

/* ===== Rapot satu orang, tersusun seperti dokumen buku panduan ===== */
function docV(x,pid){
  var ps=periodsOf(x),cur=null,u=x.unit,base="#rapot/"+u.slug+"/"+x.slug;
  ps.forEach(function(p){if(p.id===pid)cur=p;});
  if(!cur&&ps.length)cur=ps[ps.length-1];
  var r=cur&&rec(cur.id,x),IND=R.ind(x.kind),t=r&&tt(r),k=r&&R.kat(t),pv=r&&before(cur.id,x);
  var o='<div class="sp-doc"><div class="wrap"><a class="sp-back" href="#rapot/'+u.slug+'">← '+esc(u.pendek)+'</a>';
  o+='<header class="sp-dh"><span class="sp-code">'+(x.lead?"RAPOT "+esc(x.unit.jab).toUpperCase():"RAPOT ANGGOTA")+'</span><h2>'+esc(x.nama)+'</h2><div class="sp-meta"><span><b>Bagian</b> '+esc(u.nama)+'</span><span><b>Jabatan</b> '+esc(x.jab)+'</span>'+(cur?'<span><b>Periode</b> '+esc(cur.nama)+'</span><span><b>Predikat</b> '+esc(k.n)+'</span>':"")+'</div>'+
    '<p class="sp-goal">'+(x.lead?"Dinilai oleh KPSDM pada lima indikator kepemimpinan bagian.":"Dinilai oleh "+esc(u.jab.toLowerCase())+" pada lima indikator kinerja pribadi.")+'</p><button type="button" class="btn btn-gold rp-prof" data-prof>Lihat profil</button></header>';
  if(!cur){
    V.innerHTML=o+'<p class="sp-empty">Belum ada rapot yang diterbitkan untuk '+esc(x.nama)+'.</p>'+nav(x)+'</div></div>';return;
  }
  if(ps.length>1)o+='<div class="rp-per" role="group" aria-label="Pilih periode"><span>Periode</span>'+ps.slice().reverse().map(function(p){return '<a class="chip" href="'+base+'/'+p.id+'"'+(p.id===cur.id?' aria-current="true"':"")+'>'+esc(p.nama)+'</a>';}).join("")+'</div>';
  var sec=[["Identitas"],["Ringkasan nilai"],["Tabel penilaian"],["Perkembangan"],["Catatan penilai"],["Skala dan predikat"]];
  o+='<div class="sp-layout"><nav class="sp-toc" aria-label="Isi rapot"><h4>Isi rapot</h4>'+sec.map(function(s,i){return '<a href="'+base+'" data-t="rp-s'+(i+1)+'"><b>'+(i+1)+'</b>'+s[0]+'</a>';}).join("")+'</nav><article>';
  var h=function(i){return '<section class="sp-sec" id="rp-s'+(i+1)+'"><h3><b>'+(i+1)+'</b>'+sec[i][0]+'</h3>';};
  /* 1 Identitas */
  o+=h(0)+'<dl class="sp-def">'+[["Nama",x.nama],["Jabatan",x.jab],["Bagian",u.nama],["Periode",cur.nama],["Penilai",penilai(x,r),1],["Tanggal penilaian",tgl(r.t)]].filter(function(d){return d[1];}).map(function(d){return '<div><dt>'+d[0]+'</dt><dd>'+(d[2]?d[1]:esc(d[1]))+'</dd></div>';}).join("")+'</dl></section>';
  /* 2 Ringkasan */
  o+=h(1)+'<div class="rp-hero" style="--c:'+k.c+'"><div class="rp-rg" style="--v:'+t/R.MAX*100+'"><i>'+fm(t)+'</i></div><div><h2>'+fm(t)+' dari '+R.MAX+'</h2><p>'+fm(t/R.MAX*100)+'% dari nilai maksimum</p>'+kc(t)+'<br>'+delta(t,pv)+'</div></div></section>';
  /* 3 Tabel penilaian */
  o+=h(2)+'<div class="sp-tw"><table class="rp-tbl"><thead><tr><th>No</th><th>Indikator</th><th>Yang dinilai</th><th>Skor</th></tr></thead><tbody>'+IND.map(function(it,i){
    var v=r.s[i];
    return '<tr><td>'+(i+1)+'</td><td class="rp-in">'+esc(it[0])+'</td><td class="rp-ds">'+esc(it[1])+'</td><td><div class="rp-sk" style="--c:'+R.VCOL[v]+'"><span><i style="width:'+v*20+'%"></i></span><b>'+v+'</b><small>'+R.SKALA[v-1][0]+'</small></div></td></tr>';
  }).join("")+'<tr class="rp-tot"><td></td><td>Total nilai</td><td></td><td><b>'+fm(t)+' / '+R.MAX+'</b> '+kc(t)+'</td></tr></tbody></table></div></section>';
  /* 4 Perkembangan */
  o+=h(3)+'<div class="sp-tw"><table class="rp-tbl"><thead><tr><th>Periode</th><th>Nilai</th><th>Predikat</th><th>Perubahan</th></tr></thead><tbody>'+ps.map(function(p,i){
    var q=rec(p.id,x),qt=tt(q),d=i?qt-tt(rec(ps[i-1].id,x)):null;
    return '<tr'+(p.id===cur.id?' class="on"':"")+'><td><a href="'+base+'/'+p.id+'">'+esc(p.nama)+'</a></td><td><b>'+fm(qt)+'</b> / '+R.MAX+'</td><td>'+kc(qt)+'</td><td>'+(d==null?"Periode pertama":d>0?'<span class="rp-d up">▲ '+fm(d)+'</span>':d<0?'<span class="rp-d dn">▼ '+fm(-d)+'</span>':"● tetap")+'</td></tr>';
  }).join("")+'</tbody></table></div>'+(ps.length<2?'<p class="rp-hint">Perbandingan antarperiode muncul setelah ada lebih dari satu rapot.</p>':"")+'</section>';
  /* 5 Catatan */
  o+=h(4)+(r.c?'<div class="sp-note"><b>Catatan '+esc(x.lead?"KPSDM":x.unit.jab.toLowerCase())+'</b><p>'+esc(r.c)+'</p></div>':'<p class="rp-hint">Penilai tidak menambahkan catatan pada periode ini.</p>')+'</section>';
  /* 6 Skala */
  o+=h(5)+'<div class="sp-tw"><table class="rp-tbl"><thead><tr><th>Skor</th><th>Makna</th><th>Deskripsi</th></tr></thead><tbody>'+R.SKALA.map(function(s,i){return '<tr><td>'+(i+1)+'</td><td class="rp-in">'+s[0]+'</td><td class="rp-ds">'+s[1]+'</td></tr>';}).join("")+'</tbody></table></div>'+
    '<div class="sp-tw"><table class="rp-tbl"><thead><tr><th>Total nilai</th><th>Predikat</th></tr></thead><tbody>'+R.KAT.map(function(c){return '<tr><td>'+c.r+'</td><td><span class="rp-k" style="--c:'+c.c+'">'+c.n+'</span></td></tr>';}).join("")+'</tbody></table></div>'+
    '<p class="rp-hint">Predikat dipakai untuk melihat tren dari periode ke periode, bukan untuk membandingkan satu orang dengan yang lain secara kompetitif.</p></section>';
  o+=nav(x)+'</article></div></div></div>';
  V.innerHTML=o;
  document.title=x.nama+" | Rapot BEM STDIIS";
  if("IntersectionObserver"in window){
    var ln=[].slice.call(V.querySelectorAll(".sp-toc a"));
    SPY=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)ln.forEach(function(a){a.classList.toggle("on",a.getAttribute("data-t")===e.target.id);});});},{rootMargin:"-25% 0px -65% 0px"});
    [].forEach.call(V.querySelectorAll(".sp-sec"),function(s){SPY.observe(s);});
  }
}
function nav(x){
  var L=P.filter(function(y){return y.unit.slug===x.unit.slug;}),i=L.indexOf(x),a=L[i-1],b=L[i+1];
  var l=function(y,t){return y?'<a href="#rapot/'+y.unit.slug+'/'+y.slug+'"><small>'+t+'</small><b>'+esc(y.nama)+'</b></a>':"<span></span>";};
  return L.length>1?'<nav class="sp-pn" aria-label="Orang lain di bagian ini">'+l(a,"← Sebelumnya")+l(b,"Berikutnya →")+'</nav>':"";
}

/* ===== Formulir penilaian dari barcode (menteri menilai anggotanya) ===== */
function scanV(s){
  V.innerHTML=head("Penilaian kinerja","Penilaian Anggota","")+'<div class="sp-res"><div class="wrap rs-wrap" id="rs-box"><p class="sp-empty">Memuat…</p></div></div>';
  var box=$("rs-box");
  R.call({aksi:"sesi",sesi:s}).then(function(r){
    if(!r.ok){box.innerHTML=msg(r.error==="tutup"?"Penilaian periode ini sudah ditutup.":r.error==="sesi"?"Barcode ini tidak berlaku. Minta barcode terbaru dari KPSDM.":"Tidak dapat terhubung. Periksa koneksi lalu muat ulang.");return;}
    pick(box,s,r.periode,U.filter(function(u){return u.anggota.length>1&&r.terisi.indexOf(u.slug)<0;}));
  });
}
function pick(box,s,per,left){
  var o='<p class="sp-lead">Periode <b>'+esc(per.nama)+'</b>. Pilih bagianmu, lalu nilai tiap anggota pada 5 indikator (skala 1–5). Setiap bagian hanya bisa mengirim <b>satu kali</b>. Penilaian untuk menteri dan kepala diisi oleh KPSDM.</p>'+(R.mode==="uji"?'<p class="rs-warn">Mode uji: data hanya tersimpan di perangkat ini.</p>':"");
  o+=left.length?'<div class="rp-grid">'+left.map(function(u){return '<button type="button" class="rp-u" data-pick="'+u.slug+'">'+av(u.anggota[0]||"?",(u.profil[0]||{}).foto)+'<span><b>'+esc(u.nama)+'</b><small>'+(u.anggota.length-1)+' anggota dinilai</small></span></button>';}).join("")+'</div>':'<div class="rs-done"><b>Semua bagian sudah mengisi.</b><p>Terima kasih.</p></div>';
  box.innerHTML=o;
  box.onclick=function(e){var b=e.target.closest("[data-pick]");if(b)form(box,s,per,unit(b.getAttribute("data-pick")),left);};
}
function form(box,s,per,u,left){
  var M=u.anggota.slice(1),vals=M.map(function(){return [];});
  var o='<button class="sp-back" type="button" data-back>← Pilih bagian lain</button><h2 class="rs-h">'+esc(u.nama)+'</h2><p class="sp-lead">'+esc(per.nama)+' · isi 5 indikator untuk setiap anggota.</p>'+R.legend();
  M.forEach(function(n,i){o+='<section class="rs-p" id="rs-p'+i+'"><header>'+av(n,(u.profil[i+1]||{}).foto)+'<h3>'+esc(n)+'</h3><span class="rs-sum" id="rs-s'+i+'">0/5</span></header><div id="rs-r'+i+'"></div><textarea maxlength="300" id="rs-c'+i+'" placeholder="Catatan untuk '+esc(n)+' (opsional)"></textarea></section>';});
  box.innerHTML=o+'<p class="rs-err" id="rs-e" role="alert"></p><button type="button" class="btn btn-gold" id="rs-send">Kirim penilaian</button>';
  box.onclick=function(e){if(e.target.closest("[data-back]"))pick(box,s,per,left);};
  M.forEach(function(n,i){R.rows($("rs-r"+i),vals[i],function(v){var c=v.filter(Boolean).length;$("rs-s"+i).textContent=c<5?c+"/5":fm(R.tot(v))+"/"+R.MAX;},"anggota");});
  $("rs-send").onclick=function(){
    var bad=-1;vals.forEach(function(v,i){if(bad<0&&v.filter(Boolean).length<5)bad=i;});
    if(bad>=0){$("rs-e").textContent="Nilai "+M[bad]+" belum lengkap.";$("rs-p"+bad).scrollIntoView({behavior:"smooth",block:"center"});return;}
    if(!confirm("Kirim penilaian "+u.nama+"? Hanya bisa dikirim satu kali."))return;
    var b=this;b.disabled=true;$("rs-e").textContent="";
    R.call({aksi:"kirim",sesi:s,unit:u.slug,nilai:M.map(function(n,i){return {n:n,s:Array.prototype.slice.call(vals[i]),c:$("rs-c"+i).value};})}).then(function(r){
      if(r.ok){box.onclick=null;box.innerHTML='<div class="rs-done"><b>Terima kasih!</b><p>Penilaian '+esc(u.nama)+' untuk '+esc(per.nama)+' sudah terkirim.</p></div>';window.scrollTo(0,0);return;}
      b.disabled=false;$("rs-e").textContent=r.error==="sudah"?"Bagian ini sudah pernah mengirim penilaian.":r.error==="tutup"?"Penilaian periode ini sudah ditutup.":"Gagal mengirim. Coba lagi.";
    });
  };
}

function render(h){
  document.title="Rapot Anggota | BEM STDIIS";
  if(SPY){SPY.disconnect();SPY=null;}
  if(h[1]==="isi"){scanV(h.slice(2).join("/"));return;}
  var a=h[1]&&decodeURIComponent(h[1]),u=a&&unit(a),b=h[2]&&decodeURIComponent(h[2]);
  if(a&&!u){V.innerHTML=head(home+'<a href="#rapot">Rapot</a>',"Bagian tidak ditemukan","");return;}
  if(u&&b&&!/^\d{4}-\d{2}$/.test(b)){
    var x=person(u.slug,b);
    if(!x){V.innerHTML=head(home+'<a href="#rapot">Rapot</a>',"Nama tidak ditemukan","Periksa tautannya, atau cari namanya dari daftar.");return;}
    docV(x,h[3]&&decodeURIComponent(h[3]));window.scrollTo(0,0);return;
  }
  listV(u&&u.slug);
}
window.RAPOT_OPEN=function(){
  var h=location.hash.slice(1).split("?")[0].split("/");
  if(h[1]==="isi"||(D&&Date.now()-T<30000)){render(h);return;}
  V.innerHTML='<div class="sp-res"><div class="wrap"><p class="sp-empty">Memuat rapot…</p></div></div>';
  R.call({aksi:"publik"}).then(function(d){
    if(d.ok){
      D=d;D.periode.sort(function(a,b){return a.id<b.id?-1:1;});T=Date.now();IDX={};
      D.nilai=D.nilai.filter(R.valid);
      var byU={};U.forEach(function(u){byU[u.slug]=u;});
      D.nilai.forEach(function(n){var u=byU[n.u];if(u)IDX[n.p+"|"+n.u+"|"+n.n]=n;});
    }else if(!D)D={periode:[],nilai:[],err:1};
    render(h);
  });
};
var dlg=$("rp-dlg");if(dlg)dlg.addEventListener("click",function(e){if(e.target===this)this.close();});
V.addEventListener("click",function(e){
  var d=e.target.closest("[data-pdf]");
  if(d){var sl=d.getAttribute("data-pdf"),here=location.hash.slice(1).split("?")[0]===("rapot/"+sl);ST.print=1;if(here){ST.print=0;window.print();}else location.hash="#rapot/"+sl;return;}
  var t=e.target.closest("[data-prof]");if(!t)return;
  var h=location.hash.slice(1).split("?")[0].split("/"),u=unit(h[1]),x=u&&person(u.slug,decodeURIComponent(h[2]||""));
  if(x&&window.PF_OPEN)window.PF_OPEN(unitPeople(x.unit),x.i);
});
})();
