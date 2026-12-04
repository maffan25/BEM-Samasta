/* rapot-config.js: pengaturan Rapot Kinerja.
   1) RAPOT_ENDPOINT: tempel URL Web App Google Apps Script (berakhiran /exec) di antara tanda kutip lurus ("), tanpa spasi.
      Panduan: PANDUAN-RAPOT.txt. Sunting dengan editor teks biasa atau editor GitHub, bukan WPS/Word.
      Selama kosong, Rapot berjalan dalam "mode uji": data hanya tersimpan di peramban ini dan tidak dibagi ke perangkat lain.
   2) RAPOT_BASE: isi alamat situs utama (tanpa tanda #) bila barcode harus memakai alamat tertentu.
   3) RAPOT_UJI: sidik password admin untuk mode uji saja (bukan teks asli). Setelah tersambung ke Apps Script,
      password admin dicek di server (KODE_ADMIN) dan bagian ini tidak dipakai. */
window.RAPOT_ENDPOINT = "";
window.RAPOT_BASE = "";
window.RAPOT_UJI = {salt: "b2d41e1f3736f189", hash: "cbd81d57eb43912443ae9795efc9c93481f910e65b18ec0b131b9f041c7a9567"};
