/* rapot-app.js: halaman publik Rapot Kinerja.
   #rapot                    daftar bagian
   #rapot/<bagian>           ketua, anggota (klik untuk profil), daftar rapot bulanan
   #rapot/<bagian>/<YYYY-MM> rapot bulan itu
   #rapot/isi/<kode>         formulir penilaian anggota (dari barcode KPSDM), tiap bagian hanya bisa mengirim sekali */
(function(){
"use strict";
var app=document.getElementById("rapot-app");if(!app||!window.Rapot)return;
var R=window.Rapot,V=document.getElementById("rp-view"),U=R.units(),D=null,T=0,PEOPLE=[],CUR={};
var $=function(i){return document.getElementById(i);};
var esc=function(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
var fm=function(v){return (Math.round(v*10)/10).toString().replace(".",",");};
var ini=function(n){var w=String(n).replace(/[.,]/g," ").split(/\s+/).filter(function(x){return x&&!/^(cds|m)$/i.test(x);});return ((w[0]||"?")[0]+(w[1]?w[1][0]:"")).toUpperCase();};
var unit=function(s){return U.filter(function(u){return u.slug===s;})[0];};
var rec=function(p,u,j,n){return D.nilai.filter(function(x){return x.p===p&&x.u===u&&x.j===j&&(j==="unit"||x.n===n);})[0];};
function before(p,u,j,n){
  var ids=D.periode.map(function(x){return x.id;}),i=ids.indexOf(p)-1;
  for(;i>=0;i--){var r=rec(ids[i],u,j,n);if(r)return r;}
  return null;
}
var av=function(n,f){return '<span class="rp-av">'+(f?'<img src="'+esc(f)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'<b>'+esc(ini(n))+'</b></span>';};
var kc=function(t){var k=R.kat(t);return '<span class="rp-k" style="--c:'+k.c+'">'+k.n+'</span>';};
function delta(t,r){
  if(!r)return "";var d=t-R.tot(r.s);
  return '<span class="rp-d '+(d>0?"up":d<0?"dn":"")+'">'+(d>0?"▲ naik "+fm(d):d<0?"▼ turun "+fm(-d):"● tetap")+' dari periode sebelumnya</span>';
}
function bars(s){return s.map(function(v,i){return '<div class="rp-row" style="--c:'+R.VCOL[v]+'"><div class="t"><span>'+(i+1)+'. '+R.IND[i][0]+'</span><b>'+v+'</b></div><div class="rp-bar"><i style="width:'+v*20+'%"></i></div></div>';}).join("");}
var note=function(c){return c?'<div class="rp-note"><b>Catatan penilai</b><p>'+esc(c)+'</p></div>':"";};
function head(crumb,title,lead){return '<div class="sp-top"><div class="wrap"><p class="sp-crumb">'+crumb+'</p><h1>'+title+'</h1>'+(lead?'<p class="sp-lead">'+lead+'</p>':"")+'</div></div>';}
var home='<a href="#beranda">Beranda</a> / ';
function crumb(u,last){return home+'<a href="#rapot">Rapot</a> / '+(last?'<a href="#rapot/'+u.slug+'">'+esc(u.pendek)+'</a> / '+esc(last):esc(u.pendek));}
var msg=function(t){return '<div class="rs-done"><b>'+t+'</b></div>';};

function listV(){
  var last=D.periode.length?D.periode[D.periode.length-1].id:null;
  var o=head(home+"Rapot","Rapot Kinerja Kabinet Samasta","Pilih kementerian, biro, atau inspektorat untuk melihat anggotanya dan rapot bulanannya.")+'<div class="sp-res"><div class="wrap">';
  if(D.err)o+='<p class="rs-warn">Data rapot belum bisa dimuat. Periksa koneksi lalu muat ulang.</p>';
  ["Kementerian","Biro","Pengawas"].forEach(function(g){
    var L=U.filter(function(u){return u.grup===g;});if(!L.length)return;
    o+='<h2 class="sp-gh">'+(g==="Pengawas"?"Inspektorat":g)+'</h2><div class="rp-grid">'+L.map(function(u){
      var r=last&&rec(last,u.slug,"unit"),k=r&&R.kat(R.tot(r.s));
      return '<a class="rp-u" href="#rapot/'+u.slug+'"'+(k?' style="--c:'+k.c+'"':"")+'>'+av(u.anggota[0]||"?",(u.profil[0]||{}).foto)+'<span><b>'+esc(u.nama)+'</b><small>'+esc(u.jab)+': '+esc(u.anggota[0]||"-")+' · '+u.anggota.length+' anggota</small></span>'+(k?kc(R.tot(r.s)):"")+'</a>';
    }).join("")+'</div>';
  });
  o+='<p class="rp-adm"><a href="admin-rapot.html">Khusus KPSDM</a></p></div></div>';
  V.innerHTML=o;
}
function unitV(u){
  PEOPLE=u.anggota.map(function(n,i){
    var q=u.profil[i]||{},lead=i===0;
    return {nama:n,jabatan:lead?u.jab:"Anggota",badge:q.peran||(lead?u.jab:""),foto:q.foto,panggilan:q.panggilan,prodi:q.prodi,angkatan:q.angkatan,asal:q.asal,instagram:q.instagram,motto:q.motto,unit:u.nama,lead:lead};
  });
  var o=head(crumb(u),esc(u.nama),"Ketuk nama untuk melihat profil. Rapot bulanan ada di bagian bawah.")+'<div class="sp-res"><div class="wrap">';
  o+='<h2 class="sp-gh">'+esc(u.jab)+'</h2><button type="button" class="rp-ketua" data-pi="0">'+av(u.anggota[0]||"?",(u.profil[0]||{}).foto)+'<span><b>'+esc(u.anggota[0]||"-")+'</b><small>'+esc(u.jab)+'</small></span></button>';
  if(u.anggota.length>1)o+='<h2 class="sp-gh">Anggota</h2><div class="rp-list">'+u.anggota.slice(1).map(function(n,i){
    return '<button type="button" class="rp-mem" data-pi="'+(i+1)+'">'+av(n,(u.profil[i+1]||{}).foto)+'<span><b>'+esc(n)+'</b><small>Anggota</small></span><span class="go">Profil →</span></button>';
  }).join("")+'</div>';
  o+='<h2 class="sp-gh">Daftar rapot</h2>';
  var ps=D.periode.filter(function(p){return D.nilai.some(function(x){return x.p===p.id&&x.u===u.slug;});});
  o+=ps.length?'<div class="rp-gm">'+ps.map(function(p){
    var r=rec(p.id,u.slug,"unit");
    return '<a class="rp-m" href="#rapot/'+u.slug+'/'+p.id+'"'+(r?' style="--c:'+R.kat(R.tot(r.s)).c+'"':"")+'><b>'+esc(p.nama)+'</b>'+(r?'<small>'+fm(R.tot(r.s))+' dari 50</small>'+kc(R.tot(r.s)):'<small>Lihat rapot anggota</small>')+'</a>';
  }).join("")+'</div>':'<p class="sp-empty">Belum ada rapot yang diterbitkan untuk bagian ini.</p>';
  V.innerHTML=o+'</div></div>';
}
function detailV(u,pid){
  var p=D.periode.filter(function(x){return x.id===pid;})[0];
  if(!p){V.innerHTML=head(crumb(u),"Rapot tidak ditemukan","Periode ini belum diterbitkan.");return;}
  CUR={u:u,p:pid};
  var ur=rec(pid,u.slug,"unit"),t=ur&&R.tot(ur.s),k=ur&&R.kat(t);
  var o=head(crumb(u,p.nama),esc(u.nama),"Rapot "+esc(p.nama))+'<div class="sp-res"><div class="wrap">';
  o+='<section class="rp-hero"'+(k?' style="--c:'+k.c+'"':"")+'>'+(ur?'<div class="rp-ring" style="--v:'+t*2+'"><i>'+fm(t)+'</i></div><div><h2>Penilaian kementerian</h2><p>'+fm(t)+' dari 50 · '+fm(t*2)+'%</p>'+kc(t)+'<br>'+delta(t,before(pid,u.slug,"unit"))+'</div>':'<div><h2>Penilaian kementerian</h2><p>Belum dinilai oleh KPSDM.</p></div>')+'</section>';
  if(ur)o+='<h2 class="sp-gh">Rincian indikator</h2><div class="rp-card">'+bars(ur.s)+note(ur.c)+'</div>';
  o+='<h2 class="sp-gh">Penilaian anggota</h2><div class="rp-list">'+u.anggota.map(function(n,i){
    var r=rec(pid,u.slug,"anggota",n),q=u.profil[i]||{},tt=r&&R.tot(r.s);
    return '<button type="button" class="rp-pm" data-pn="'+esc(n)+'"'+(r?' style="--c:'+R.kat(tt).c+'"':" disabled")+'>'+av(n,q.foto)+'<span><b>'+esc(n)+'</b><small>'+(i?"Anggota":esc(u.jab))+'</small></span>'+(r?'<span class="rp-sc"><strong>'+fm(tt)+'</strong>'+kc(tt)+'</span>':'<em>Belum dinilai</em>')+'</button>';
  }).join("")+'</div>';
  V.innerHTML=o+'</div></div>';
}
function sheet(n){
  var u=CUR.u,r=rec(CUR.p,u.slug,"anggota",n);if(!r)return;
  var t=R.tot(r.s),k=R.kat(t),p=D.periode.filter(function(x){return x.id===CUR.p;})[0];
  $("rp-sheet").innerHTML='<div class="rp-hd" style="--c:'+k.c+'"><div class="rp-ring" style="--v:'+t*2+'"><i>'+fm(t)+'</i></div><div><h2>'+esc(n)+'</h2><p>'+esc(u.nama)+' · '+esc(p.nama)+'</p>'+kc(t)+'<br>'+delta(t,before(CUR.p,u.slug,"anggota",n))+'</div><button type="button" class="rp-x" data-x aria-label="Tutup">&times;</button></div><div class="rp-body">'+bars(r.s)+note(r.c)+'</div>';
  $("rp-dlg").showModal();
}

/* Formulir penilaian dari barcode */
function scanV(s){
  V.innerHTML=head("Penilaian kinerja","Penilaian Anggota","")+'<div class="sp-res"><div class="wrap rs-wrap" id="rs-box"><p class="sp-empty">Memuat…</p></div></div>';
  var box=$("rs-box");
  R.call({aksi:"sesi",sesi:s}).then(function(r){
    if(!r.ok){box.innerHTML=msg(r.error==="tutup"?"Penilaian periode ini sudah ditutup.":r.error==="sesi"?"Barcode ini tidak berlaku. Minta barcode terbaru dari KPSDM.":"Tidak dapat terhubung. Periksa koneksi lalu muat ulang.");return;}
    pick(box,s,r.periode,U.filter(function(u){return r.terisi.indexOf(u.slug)<0;}));
  });
}
function pick(box,s,per,left){
  var o='<p class="sp-lead">Periode <b>'+esc(per.nama)+'</b>. Pilih bagianmu, lalu nilai tiap anggota (1–5). Setiap bagian hanya bisa mengirim <b>satu kali</b>.</p>'+(R.mode==="uji"?'<p class="rs-warn">Mode uji: data hanya tersimpan di perangkat ini.</p>':"");
  o+=left.length?'<div class="rp-grid">'+left.map(function(u){return '<button type="button" class="rp-u" data-pick="'+u.slug+'">'+av(u.anggota[0]||"?",(u.profil[0]||{}).foto)+'<span><b>'+esc(u.nama)+'</b><small>'+(u.anggota.length-1)+' anggota dinilai</small></span></button>';}).join("")+'</div>':'<div class="rs-done"><b>Semua bagian sudah mengisi.</b><p>Terima kasih.</p></div>';
  box.innerHTML=o;
  box.onclick=function(e){var b=e.target.closest("[data-pick]");if(b)form(box,s,per,unit(b.getAttribute("data-pick")),left);};
}
function form(box,s,per,u,left){
  var M=u.anggota.slice(1),vals=M.map(function(){return [];});
  var o='<button class="sp-back" type="button" data-back>← Pilih bagian lain</button><h2 class="rs-h">'+esc(u.nama)+'</h2><p class="sp-lead">'+esc(per.nama)+' · isi 10 indikator untuk setiap anggota.</p>'+R.legend();
  M.forEach(function(n,i){o+='<section class="rs-p" id="rs-p'+i+'"><header>'+av(n,(u.profil[i+1]||{}).foto)+'<h3>'+esc(n)+'</h3><span class="rs-sum" id="rs-s'+i+'">0/10</span></header><div id="rs-r'+i+'"></div><textarea maxlength="300" id="rs-c'+i+'" placeholder="Catatan untuk '+esc(n)+' (opsional)"></textarea></section>';});
  box.innerHTML=o+'<p class="rs-err" id="rs-e" role="alert"></p><button type="button" class="btn btn-gold" id="rs-send">Kirim penilaian</button>';
  box.onclick=function(e){if(e.target.closest("[data-back]"))pick(box,s,per,left);};
  M.forEach(function(n,i){R.rows($("rs-r"+i),vals[i],function(v){var c=v.filter(Boolean).length;$("rs-s"+i).textContent=c<10?c+"/10":fm(R.tot(v))+"/50";});});
  $("rs-send").onclick=function(){
    var bad=-1;vals.forEach(function(v,i){if(bad<0&&v.filter(Boolean).length<10)bad=i;});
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
  document.title="Rapot Kinerja | BEM STDIIS";
  if(h[1]==="isi"){scanV(h.slice(2).join("/"));return;}
  var a=h[1]&&decodeURIComponent(h[1]),u=a&&unit(a);
  if(a&&!u)V.innerHTML=head(home+'<a href="#rapot">Rapot</a>',"Bagian tidak ditemukan","");
  else if(u&&h[2])detailV(u,decodeURIComponent(h[2]));
  else if(u)unitV(u);
  else listV();
}
window.RAPOT_OPEN=function(){
  var h=location.hash.slice(1).split("?")[0].split("/");
  if(h[1]==="isi"||(D&&Date.now()-T<30000)){render(h);return;}
  V.innerHTML='<div class="sp-res"><div class="wrap"><p class="sp-empty">Memuat rapot…</p></div></div>';
  R.call({aksi:"publik"}).then(function(d){
    if(d.ok){D=d;D.periode.sort(function(a,b){return a.id<b.id?-1:1;});T=Date.now();}
    else if(!D)D={periode:[],nilai:[],err:1};
    render(h);
  });
};
$("rp-dlg").addEventListener("click",function(e){if(e.target===this||e.target.closest("[data-x]"))this.close();});
window.addEventListener("hashchange",function(){var d=$("rp-dlg");if(d.open)d.close();});
V.addEventListener("click",function(e){
  var t=e.target.closest("[data-pi]");if(t){if(window.PF_OPEN)window.PF_OPEN(PEOPLE,+t.getAttribute("data-pi"));return;}
  t=e.target.closest("[data-pn]");if(t)sheet(t.getAttribute("data-pn"));
});
})();
