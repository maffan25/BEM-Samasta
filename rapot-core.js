/* rapot-core.js: instrumen penilaian (5 indikator menteri + 5 indikator anggota, skala 1-5), hitungan, dan sambungan data.
   Bagian ENGINE disalin apa adanya ke apps-script-rapot.gs.txt, jadi aturan di situs dan di server sama. */
/*ENGINE*/
var RapotEngine=(function(){
  var BLN=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  var ok=function(o){o=o||{};o.ok=true;return o;},er=function(e){return {ok:false,error:e};};
  function find(a,f){for(var i=0;i<a.length;i++)if(f(a[i]))return a[i];return null;}
  function txt(v,n){return String(v==null?"":v).replace(/[\u0000-\u001f]/g," ").trim().slice(0,n);}
  function skorOk(s){if(!Array.isArray(s)||s.length!==5)return false;for(var i=0;i<5;i++)if(s[i]!==Math.floor(s[i])||!(s[i]>=1&&s[i]<=5))return false;return true;}
  function per(db,id){return find(db.periode,function(p){return p.id===id;});}
  function sesi(db,s){var m=/^(\d{4}-\d{2})\.([a-z0-9]{8,16})$/.exec(String(s||""));var p=m&&per(db,m[1]);return p&&p.token===m[2]?p:null;}
  function upsert(db,p,u,j,n,s,c,o,t){
    var r=find(db.nilai,function(x){return x.p===p&&x.u===u&&x.j===j&&x.n===n;});
    if(!r){r={p:p,u:u,j:j,n:n};db.nilai.push(r);}
    r.s=s;r.c=c;r.o=o;r.t=t;
  }
  var SLUG=/^[a-z0-9-]{2,60}$/;
  /* db = {periode:[{id,nama,status,terbit,token}], nilai:[{p,u,j,n,s,c,o,t}], kirim:[{p,u,t}]}. Perubahan ditandai db.d=1
     nilai.j = "menteri" (kepala bagian, dinilai KPSDM) atau "anggota" (dinilai menterinya); nilai.n = nama orangnya; s = 5 skor 1-5. */
  function handle(db,q,cfg){
    var a=q.aksi,now=cfg.now(),p,u,i;
    if(a==="publik"){
      var ids={};
      var pp=db.periode.filter(function(x){if(x.terbit)ids[x.id]=1;return x.terbit;});
      return ok({periode:pp.map(function(x){return {id:x.id,nama:x.nama};}),nilai:db.nilai.filter(function(x){return ids[x.p];})});
    }
    if(a==="sesi"||a==="kirim"){
      p=sesi(db,q.sesi);
      if(!p)return er("sesi");
      if(p.status!=="buka")return er("tutup");
      var done=db.kirim.filter(function(k){return k.p===p.id;}).map(function(k){return k.u;});
      if(a==="sesi")return ok({periode:{id:p.id,nama:p.nama},terisi:done});
      u=txt(q.unit,60);
      if(!SLUG.test(u))return er("data");
      if(done.indexOf(u)>=0)return er("sudah");
      var L=q.nilai,clean=[];
      if(!Array.isArray(L)||!L.length||L.length>30)return er("data");
      for(i=0;i<L.length;i++){
        var n=txt(L[i]&&L[i].n,80);
        if(!n||!skorOk(L[i].s))return er("data");
        clean.push([n,L[i].s,txt(L[i].c,300)]);
      }
      clean.forEach(function(r){upsert(db,p.id,u,"anggota",r[0],r[1],r[2],"menteri",now);});
      db.kirim.push({p:p.id,u:u,t:now});db.d=1;
      return ok();
    }
    if(!cfg.admin(q.kode))return er("kode");
    if(a==="cek")return ok();
    if(a==="data")return ok({periode:db.periode,nilai:db.nilai,kirim:db.kirim});
    if(a==="periode_simpan"){
      var b=+q.bulan,y=+q.tahun;
      if(!q.id){
        if(!(b>=1&&b<=12&&y>=2020&&y<=2100))return er("data");
        var id=y+"-"+(b<10?"0":"")+b;
        if(per(db,id))return er("ada");
        db.periode.push({id:id,nama:BLN[b-1]+" "+y,status:"buka",terbit:false,token:cfg.token()});
        db.d=1;return ok();
      }
      p=per(db,q.id);if(!p)return er("data");
      if(q.status==="buka"||q.status==="tutup")p.status=q.status;
      if(typeof q.terbit==="boolean")p.terbit=q.terbit;
      db.d=1;return ok();
    }
    if(a==="periode_token"){p=per(db,q.id);if(!p)return er("data");p.token=cfg.token();db.d=1;return ok();}
    if(a==="periode_hapus"){
      p=per(db,q.id);if(!p)return er("data");
      db.periode=db.periode.filter(function(x){return x!==p;});
      db.nilai=db.nilai.filter(function(x){return x.p!==p.id;});
      db.kirim=db.kirim.filter(function(x){return x.p!==p.id;});
      db.d=1;return ok();
    }
    if(a==="nilai_simpan"){
      p=per(db,q.p);u=txt(q.u,60);
      var j=q.j==="menteri"?"menteri":"anggota",nm=txt(q.n,80);
      if(!p||!SLUG.test(u)||!nm)return er("data");
      if(q.s===null){
        db.nilai=db.nilai.filter(function(x){return !(x.p===p.id&&x.u===u&&x.j===j&&x.n===nm);});
        db.d=1;return ok();
      }
      if(!skorOk(q.s))return er("data");
      upsert(db,p.id,u,j,nm,q.s,txt(q.c,300),"kpsdm",now);
      db.d=1;return ok();
    }
    if(a==="buka_unit"){
      db.kirim=db.kirim.filter(function(k){return !(k.p===q.p&&k.u===q.u);});
      db.d=1;return ok();
    }
    return er("aksi");
  }
  return {handle:handle,BLN:BLN};
})();
/*END*/

(function(){
"use strict";
var EP=window.RAPOT_ENDPOINT||"",KEY="samasta-rapot-uji-v1";
var R=window.Rapot={mode:EP?"server":"uji",KEY:KEY,BLN:RapotEngine.BLN};

/* Instrumen: skala 1-5. Menteri/kepala bagian dinilai KPSDM (5 indikator), anggota dinilai menterinya (5 indikator). */
R.IND_M=[
  ["Pencapaian Program Kerja","Sejauh mana program kerja yang direncanakan berhasil direalisasikan sesuai target."],
  ["Kualitas Pelaksanaan Program","Mutu pelaksanaan program: persiapan, jalannya kegiatan, dan hasil yang dirasakan penerima manfaat."],
  ["Efektivitas Koordinasi Internal","Kemampuan menggerakkan anggota, membagi tugas secara adil, dan menjaga komunikasi di dalam bagian."],
  ["Kontribusi terhadap Organisasi","Sumbangan nyata bagi tujuan BEM, termasuk kerja sama dan dukungan kepada bagian lain."],
  ["Evaluasi dan Pengembangan Kementerian","Kebiasaan mengevaluasi kinerja, menindaklanjuti masukan, dan mengembangkan bagian beserta anggotanya."]
];
R.IND_A=[
  ["Kualitas Hasil Kerja","Ketelitian dan kesesuaian hasil pekerjaan dengan standar yang ditetapkan."],
  ["Kedisiplinan","Ketepatan waktu, kehadiran, dan kepatuhan terhadap kesepakatan organisasi."],
  ["Tanggung Jawab","Kesungguhan menjalankan amanah dan menyelesaikan tugas hingga tuntas."],
  ["Inisiatif dan Proaktivitas","Kemampuan mengambil langkah dan memberi ide tanpa harus selalu diarahkan."],
  ["Kerja Sama dan Komunikasi","Kemampuan bekerja sama, saling membantu, dan berkoordinasi dengan baik di dalam tim."]
];
R.IND=R.IND_A;
R.ind=function(kind){return kind==="menteri"?R.IND_M:R.IND_A;};
R.MAX=25;
R.SKALA=[
  ["Sangat Kurang","Tidak memenuhi ekspektasi dan sering mengabaikan tanggung jawab."],
  ["Kurang","Memenuhi sebagian kecil ekspektasi, tetapi masih banyak kekurangan."],
  ["Cukup","Memenuhi ekspektasi dasar, meskipun masih terdapat beberapa kekurangan."],
  ["Baik","Memenuhi sebagian besar ekspektasi dengan konsisten dan berkualitas."],
  ["Sangat Baik","Melampaui ekspektasi, menunjukkan inisiatif, dan memberikan kontribusi nyata."]
];
/* Kategori memakai persen dari nilai maksimum (25) */
R.KAT=[
  {n:"Sangat Baik",c:"#14705a",min:90,r:"23–25"},{n:"Baik",c:"#3f8a7a",min:76,r:"19–22"},
  {n:"Cukup",c:"#c9962c",min:60,r:"15–18"},{n:"Kurang",c:"#d9742a",min:40,r:"10–14"},
  {n:"Sangat Kurang",c:"#b3261e",min:0,r:"5–9"}
];
R.VCOL=["","#b3261e","#d9742a","#c9962c","#3f8a7a","#14705a"];
R.tot=function(s){return s.reduce(function(a,b){return a+b;},0);};
R.kat=function(t){var p=t/R.MAX*100;for(var i=0;i<4;i++)if(p>=R.KAT[i].min)return R.KAT[i];return R.KAT[4];};
/* Nilai lama (10 indikator, sebelum revisi) dan nilai bentuk "unit" tidak dipakai lagi */
R.valid=function(x){return !!x&&Array.isArray(x.s)&&x.s.length===5&&(x.j==="menteri"||x.j==="anggota")&&!!x.n;};
R.slug=function(t){return String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");};

/* Bagian (kementerian, biro, inspektorat) dari anggota.js. Pimpinan inti (Presiden, Wapres, Sekjen) tidak ikut. */
R.units=function(){
  return ((window.ANGGOTA||{}).unit||[]).map(function(u){
    var m=/\(([^)]+)\)/.exec(u.nama),short=m?m[1]:u.nama.replace(/^(Kementerian|Biro)\s+/,"");
    return {slug:short.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),nama:u.nama,pendek:short,grup:u.grup,
      jab:u.jabatanKepala||"Ketua",anggota:u.anggota||[],profil:u.profil||[]};
  });
};

/* Daftar orang (menteri/kepala dan anggota) dari anggota.js. Urutan pertama tiap bagian adalah menteri/kepala. */
R.people=function(){
  var L=[];
  R.units().forEach(function(u){u.anggota.forEach(function(n,i){
    var q=u.profil[i]||{},lead=i===0;
    L.push({nama:n,slug:R.slug(n),unit:u,i:i,lead:lead,kind:lead?"menteri":"anggota",jab:lead?u.jab:"Anggota",foto:q.foto});
  });});
  return L;
};

/* Baris nilai 1-5 untuk 5 indikator. val = array (diubah langsung), kind = "menteri" atau "anggota". */
R.rows=function(el,val,on,kind){
  el.innerHTML=R.ind(kind).map(function(x,i){
    return '<div class="rs-r"><div class="rs-t"><b>'+(i+1)+'. '+x[0]+'</b><small>'+x[1]+'</small></div><div class="rs-b" role="radiogroup" aria-label="'+x[0]+'">'+
      [1,2,3,4,5].map(function(n){return '<button type="button" role="radio" aria-checked="'+(val[i]===n)+'" data-i="'+i+'" data-v="'+n+'">'+n+'</button>';}).join("")+'</div></div>';
  }).join("");
  el.onclick=function(e){
    var b=e.target.closest("[data-v]");if(!b)return;
    var i=+b.getAttribute("data-i");val[i]=+b.getAttribute("data-v");
    [].forEach.call(el.querySelectorAll('[data-i="'+i+'"]'),function(x){x.setAttribute("aria-checked",String(x===b));});
    if(on)on(val);
  };
};
R.legend=function(){
  return '<details class="rs-leg"><summary>Arti nilai 1–5</summary><ol>'+R.SKALA.map(function(s,i){return '<li><b>'+(i+1)+' · '+s[0]+'</b> '+s[1]+'</li>';}).join("")+'</ol></details>';
};

/* Sambungan data: Google Apps Script bila RAPOT_ENDPOINT terisi, bila kosong "mode uji" (data hanya di peramban ini) */
function load(){try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&d.periode&&d.nilai&&d.kirim)return d;}catch(e){}return {periode:[],nilai:[],kirim:[]};}
function tok(){
  var a="abcdefghjkmnpqrstuvwxyz23456789",b=new Uint8Array(10),s="",i;
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(b);else for(i=0;i<10;i++)b[i]=Math.random()*256;
  for(i=0;i<10;i++)s+=a[b[i]%a.length];
  return s;
}
function sha(t){
  return crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)).then(function(h){
    return [].map.call(new Uint8Array(h),function(x){return ("0"+x.toString(16)).slice(-2);}).join("");
  });
}
R.call=function(q){
  if(EP)return fetch(EP,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(q)})
    .then(function(r){return r.json();}).catch(function(){return {ok:false,error:"jaringan"};});
  var C=window.RAPOT_UJI||{};
  function run(admin){
    var db=load(),r=RapotEngine.handle(db,q,{now:function(){return new Date().toISOString();},token:tok,admin:function(){return admin;}});
    if(db.d){delete db.d;try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){}}
    return r;
  }
  if(q.kode==null)return Promise.resolve(run(false));
  if(!(window.crypto&&crypto.subtle&&window.TextEncoder))return Promise.resolve({ok:false,error:"kode"});
  return sha((C.salt||"")+q.kode).then(function(h){return run(h===C.hash);});
};
})();
