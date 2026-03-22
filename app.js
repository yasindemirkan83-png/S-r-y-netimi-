const firebaseConfig = {
    apiKey: "AIzaSyBlTOLQ9C3V7Z310rteAQ6nSw_BivM_68g",
    authDomain: "arsiv-bdc46.firebaseapp.com",
    projectId: "arsiv-bdc46",
    storageBucket: "arsiv-bdc46.firebasestorage.app",
    messagingSenderId: "768416974235",
    appId: "1:768416974235:web:b8a25e238398bf7b758d3e"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

let mevcutKategori = "Park_Faaliyet";
let resimDosyalari = [];

function tarihFormat(t) {
    if (!t) return "";
    var ay = ["Ocak","Subat","Mart","Nisan","Mayis","Haziran","Temmuz","Agustos","Eylul","Ekim","Kasim","Aralik"];
    var p = t.split("-");
    if (p.length !== 3) return t;
    return parseInt(p[2]) + " " + (ay[parseInt(p[1])-1]||p[1]) + " " + p[0];
}

async function kaydet() {
    var btn = document.getElementById("saveBtn");
    var aciklama = document.getElementById("aciklama").value;
    var tarih = document.getElementById("tarih") ? document.getElementById("tarih").value : "";
    if ((mevcutKategori === "Park_Faaliyet" || mevcutKategori === "Onemli_Notlar") && !tarih) {
        alert("Tarih secin!"); return;
    }
    btn.disabled = true;
    btn.innerHTML = "YUKLENIYOR...";
    try {
        var urls = [];
        for (var i = 0; i < resimDosyalari.length; i++) {
            var f = resimDosyalari[i];
            btn.innerHTML = "RESIM " + (i+1) + "/" + resimDosyalari.length + " YUKLENIYOR...";
            var temizAd = f.name.replace(/[^a-zA-Z0-9.]/g, "_");
            var ref = storage.ref().child("arsiv/" + Date.now() + "_" + i + "_" + temizAd);
            try {
                var snap = await ref.put(f, { contentType: f.type });
                urls.push(await snap.ref.getDownloadURL());
            } catch (e) {
                alert("Resim hatasi: " + e.message);
                btn.disabled = false;
                btn.innerHTML = "BULUTA GONDER";
                return;
            }
        }
        btn.innerHTML = "KAYDEDILIYOR...";
        var veri = {
            kategori: mevcutKategori,
            aciklama: aciklama || "",
            resimler: urls,
            eklenme: firebase.firestore.FieldValue.serverTimestamp()
        };
        if (mevcutKategori === "Park_Faaliyet" || mevcutKategori === "Onemli_Notlar") {
            veri.tarih = tarih;
        } else if (mevcutKategori === "Giden_Evrak" || mevcutKategori === "Gelen_Evrak") {
            veri.tarih = tarih;
            veri.t_alan = document.getElementById("t_alan") ? document.getElementById("t_alan").value : "";
            veri.t_eden = document.getElementById("t_eden") ? document.getElementById("t_eden").value : "";
        } else if (mevcutKategori === "Personel") {
            veri.p_adi = document.getElementById("p_adi") ? document.getElementById("p_adi").value : "";
            veri.p_bas = document.getElementById("p_bas") ? document.getElementById("p_bas").value : "";
            veri.p_bit = document.getElementById("p_bit") ? document.getElementById("p_bit").value : "";
            veri.tarih = veri.p_bas;
        }
        await db.collection("Kayitlar").add(veri);
        alert("Kaydedildi! " + urls.length + " resim yuklendi.");
        formKapat();
        verileriYukle();
    } catch (e) {
        alert("Hata: " + e.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = "BULUTA GONDER";
    }
}

function verileriYukle() {
    var icon = document.getElementById("sync-icon");
    if (icon) icon.classList.add("fa-spin");
    db.collection("Kayitlar").where("kategori", "==", mevcutKategori)
        .onSnapshot(function(snap) {
            var liste = document.getElementById("liste");
            liste.innerHTML = "";
            var docs = [];
            snap.forEach(function(doc) { docs.push(doc); });
            docs.sort(function(a, b) {
                var t = (b.data().tarih||"").localeCompare(a.data().tarih||"");
                if (t !== 0) return t;
                var aS = a.data().eklenme ? a.data().eklenme.seconds||0 : 0;
                var bS = b.data().eklenme ? b.data().eklenme.seconds||0 : 0;
                return bS - aS;
            });
            docs.forEach(function(doc) {
                var v = doc.data();
                var k = document.createElement("div");
                k.className = "list-item";
                k.innerHTML = (v.resimler && v.resimler.length > 0
                    ? "<img src='" + v.resimler[0] + "' class='list-thumb' loading='lazy'>"
                    : "<div class='list-thumb-placeholder'><i class='fas fa-image'></i></div>") +
                    "<div class='list-info'><strong>" + (v.p_adi || "Genel Kayit") + "</strong>" +
                    "<span>" + tarihFormat(v.tarih) + "</span>" +
                    (v.aciklama ? "<p>" + v.aciklama.substring(0,60) + (v.aciklama.length>60?"...":"") + "</p>" : "") +
                    "</div>";
                k.onclick = function() { detayAc(doc.id, v); };
                liste.appendChild(k);
            });
            document.getElementById("kayitSayisi").innerText = snap.size + " Kayit";
            if (icon) icon.classList.remove("fa-spin");
        }, function(err) {
            document.getElementById("kayitSayisi").innerText = "Hata: " + err.code;
            if (icon) icon.classList.remove("fa-spin");
        });
}

function onizlemeYap() {
    var input = document.getElementById("resimler");
    if (!input) return;
    resimDosyalari = Array.from(input.files);
    var oz = document.getElementById("onizleme");
    oz.innerHTML = "";
    resimDosyalari.forEach(function(x) {
        var img = document.createElement("img");
        img.src = URL.createObjectURL(x);
        oz.appendChild(img);
    });
    var s = document.getElementById("resimSayisi");
    if (s) s.innerText = resimDosyalari.length > 0 ? resimDosyalari.length + " FOTOGRAF SECILDI" : "FOTOGRAF SEC";
}

function kisilerWidget(containerId, id, storeKey, label) {
    var liste = JSON.parse(localStorage.getItem(storeKey) || "[]");
    var div = document.createElement("div");
    div.className = "field";
    div.innerHTML = "<label>" + label + "</label>"
        + "<div style='display:flex;gap:6px;'>"
        + "<select id='" + id + "' style='flex:1;background:#222;border:1px solid #333;color:white;padding:11px;border-radius:10px;'>"
        + "<option value=''>-- Sec --</option>"
        + liste.map(function(k){return "<option value='" + k + "'>" + k + "</option>";}).join("")
        + "</select>"
        + "<button type='button' id='ekle_" + id + "' style='background:#00bcd4;border:none;color:#000;padding:10px 14px;border-radius:10px;font-weight:bold;font-size:16px;'>+</button>"
        + "<button type='button' id='sil_" + id + "' style='background:#ff5252;border:none;color:white;padding:10px 14px;border-radius:10px;font-weight:bold;'>-</button>"
        + "</div>";
    document.getElementById(containerId).appendChild(div);
    document.getElementById("ekle_" + id).onclick = function() {
        var isim = prompt("Yeni isim girin:");
        if (!isim || !isim.trim()) return;
        var temiz = isim.trim();
        var lst = JSON.parse(localStorage.getItem(storeKey) || "[]");
        if (!lst.includes(temiz)) { lst.push(temiz); localStorage.setItem(storeKey, JSON.stringify(lst)); }
        var sel = document.getElementById(id);
        var o = document.createElement("option"); o.value = temiz; o.textContent = temiz;
        sel.appendChild(o); sel.value = temiz;
    };
    document.getElementById("sil_" + id).onclick = function() {
        var sel = document.getElementById(id);
        if (!sel.value) { alert("Once silinecek ismi secin!"); return; }
        if (!confirm(sel.value + " silinsin mi?")) return;
        var lst = JSON.parse(localStorage.getItem(storeKey) || "[]");
        lst = lst.filter(function(k){return k !== sel.value;});
        localStorage.setItem(storeKey, JSON.stringify(lst));
        sel.remove(sel.selectedIndex); sel.selectedIndex = 0;
    };
}

function formAc() {
    resimDosyalari = [];
    document.getElementById("formModal").classList.remove("hidden");
    var bugun = new Date().toISOString().split("T")[0];
    var stl = "width:100%;background:#222;border:1px solid #333;color:white;padding:12px;border-radius:10px;box-sizing:border-box;";
    var c = document.getElementById("dinamikAlanlar");
    c.innerHTML = "";
    if (mevcutKategori === "Park_Faaliyet" || mevcutKategori === "Onemli_Notlar") {
        c.innerHTML = "<div class='field'><label>Tarih</label><input type='date' id='tarih' value='" + bugun + "' style='" + stl + "'></div>";
    } else if (mevcutKategori === "Giden_Evrak" || mevcutKategori === "Gelen_Evrak") {
        c.innerHTML = "<div class='field'><label>Tarih</label><input type='date' id='tarih' value='" + bugun + "' style='" + stl + "'></div>";
        kisilerWidget("dinamikAlanlar", "t_alan", "teslim_alan", "Teslim Alan");
        kisilerWidget("dinamikAlanlar", "t_eden", "teslim_eden", "Teslim Eden");
    } else if (mevcutKategori === "Personel") {
        kisilerWidget("dinamikAlanlar", "p_adi", "personel_listesi", "Adi Soyadi");
        c.insertAdjacentHTML("beforeend",
            "<div class='field'><label>Baslangic Tarihi</label><input type='date' id='p_bas' value='" + bugun + "' style='" + stl + "'></div>" +
            "<div class='field'><label>Bitis Tarihi</label><input type='date' id='p_bit' value='" + bugun + "' style='" + stl + "'></div>"
        );
    }
    document.getElementById("onizleme").innerHTML = "";
    document.getElementById("aciklama").value = "";
    var s = document.getElementById("resimSayisi");
    if (s) s.innerText = "FOTOGRAF SEC";
}

function formKapat() {
    document.getElementById("formModal").classList.add("hidden");
    document.getElementById("aciklama").value = "";
    document.getElementById("onizleme").innerHTML = "";
    resimDosyalari = [];
}

function kategoriSec(k) {
    mevcutKategori = k;
    var b = {"Park_Faaliyet":"PARK FAALIYET","Onemli_Notlar":"ONEMLI NOTLAR","Personel":"PERSONEL","Giden_Evrak":"GIDEN EVRAK","Gelen_Evrak":"GELEN EVRAK"};
    document.getElementById("baslik").innerText = b[k] || k.toUpperCase();
    toggleMenu();
    verileriYukle();
}

function toggleMenu() { document.getElementById("sidebar").classList.toggle("active"); }
function detayKapat() { document.getElementById("detayModal").classList.add("hidden"); }

function detayAc(id, v) {
    window.aktifId = id;
    var r = document.getElementById("detayResimler");
    r.innerHTML = "";
    if (v.resimler && v.resimler.length > 0) {
        v.resimler.forEach(function(u, idx) {
            var i = document.createElement("img");
            i.src = u; i.loading = "lazy"; i.style.cursor = "pointer";
            i.onclick = function() { lightboxAc(v.resimler, idx); };
            r.appendChild(i);
        });
    } else {
        r.innerHTML = "<p style='color:#888;text-align:center;padding:20px;'>Resim yok</p>";
    }
    document.getElementById("detayIcerik").innerHTML =
        "<p><b>Tarih:</b> " + tarihFormat(v.tarih) + "</p>" +
        (v.p_adi ? "<p><b>Personel:</b> " + v.p_adi + "</p>" : "") +
        (v.p_bas ? "<p><b>Baslangic:</b> " + tarihFormat(v.p_bas) + "</p>" : "") +
        (v.p_bit ? "<p><b>Bitis:</b> " + tarihFormat(v.p_bit) + "</p>" : "") +
        (v.t_alan ? "<p><b>Teslim Alan:</b> " + v.t_alan + "</p>" : "") +
        (v.t_eden ? "<p><b>Teslim Eden:</b> " + v.t_eden + "</p>" : "") +
        (v.aciklama ? "<p>" + v.aciklama + "</p>" : "");
    document.getElementById("detayModal").classList.remove("hidden");
}

var lbR = [], lbI = 0;
function lightboxAc(r, i) {
    lbR = r; lbI = i;
    if (!document.getElementById("lightbox")) {
        var lb = document.createElement("div");
        lb.id = "lightbox";
        lb.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.95);z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;";
        lb.innerHTML = "<button onclick='lightboxKapat()' style='position:absolute;top:15px;right:15px;background:none;border:none;color:white;font-size:32px;cursor:pointer;'>&times;</button>" +
            "<button onclick='lbGeri()' style='position:absolute;left:10px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.1);border:none;color:white;font-size:36px;cursor:pointer;padding:10px 16px;border-radius:50%;'>&#8249;</button>" +
            "<img id='lbImg' style='max-width:95vw;max-height:85vh;object-fit:contain;border-radius:8px;'>" +
            "<div id='lbSay' style='color:#aaa;font-size:13px;margin-top:12px;'></div>" +
            "<button onclick='lbIleri()' style='position:absolute;right:10px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.1);border:none;color:white;font-size:36px;cursor:pointer;padding:10px 16px;border-radius:50%;'>&#8250;</button>";
        lb.onclick = function(e) { if (e.target === lb) lightboxKapat(); };
        document.body.appendChild(lb);
    }
    lbGoster();
    document.getElementById("lightbox").style.display = "flex";
}
function lbGoster() { document.getElementById("lbImg").src = lbR[lbI]; document.getElementById("lbSay").textContent = (lbI+1)+" / "+lbR.length; }
function lbIleri() { lbI = (lbI+1) % lbR.length; lbGoster(); }
function lbGeri() { lbI = (lbI-1+lbR.length) % lbR.length; lbGoster(); }
function lightboxKapat() { document.getElementById("lightbox").style.display = "none"; }

async function kayitSil() {
    if (confirm("Bu kayit silinsin mi?")) {
        try { await db.collection("Kayitlar").doc(window.aktifId).delete(); detayKapat(); }
        catch (e) { alert("Silme hatasi: " + e.message); }
    }
}

function aramaYap(v) {
    var q = v.toLowerCase();
    document.querySelectorAll(".list-item").forEach(function(k) {
        k.style.display = k.innerText.toLowerCase().includes(q) ? "flex" : "none";
    });
}

async function raporHazirla() {
    var el = document.getElementById("pdfAlan");
    var butonlar = document.querySelectorAll(".no-pdf");
    butonlar.forEach(function(b) { b.style.display = "none"; });
    try {
        var blob = await html2pdf().set({
            margin: 10,
            filename: "kayit_" + Date.now() + ".pdf",
            image: { type: "jpeg", quality: 0.95 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
        }).from(el).outputPdf("blob");
        butonlar.forEach(function(b) { b.style.display = ""; });
        var dosya = new File([blob], "kayit_" + Date.now() + ".pdf", { type: "application/pdf" });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [dosya] })) {
            await navigator.share({ files: [dosya], title: "ANFA Kayit" });
        } else {
            var url = URL.createObjectURL(blob);
            var a = document.createElement("a");
            a.href = url; a.download = "kayit_" + Date.now() + ".pdf";
            a.click(); URL.revokeObjectURL(url);
        }
    } catch(e) {
        butonlar.forEach(function(b) { b.style.display = ""; });
        alert("Hata: " + e.message);
    }
}

function toggleAccordion(id) {
    var el = document.getElementById(id);
    var ok = document.getElementById(id.replace("Menu","Ok"));
    if (el.style.display === "none") {
        el.style.display = "block";
        if (ok) ok.classList.add("acik");
    } else {
        el.style.display = "none";
        if (ok) ok.classList.remove("acik");
    }
}

var raporKat = "Park_Faaliyet";

function raporAc(kategori) {
    raporKat = kategori;
    var b = {"Park_Faaliyet":"PARK FAALIYET","Onemli_Notlar":"ONEMLI NOTLAR","Personel":"PERSONEL","Giden_Evrak":"GIDEN EVRAK","Gelen_Evrak":"GELEN EVRAK"};
    document.getElementById("raporBaslik").innerText = b[kategori] + " RAPORU";
    var bugun = new Date();
    var ilk = new Date(bugun.getFullYear(), bugun.getMonth(), 1).toISOString().split("T")[0];
    document.getElementById("raporBas").value = ilk;
    document.getElementById("raporBit").value = bugun.toISOString().split("T")[0];
    document.getElementById("raporDurum").style.display = "none";
    document.getElementById("raporModal").classList.remove("hidden");
    document.getElementById("sidebar").classList.remove("active");
}

function raporKapat() { document.getElementById("raporModal").classList.add("hidden"); }

async function raporOlustur() {
    var bas = document.getElementById("raporBas").value;
    var bit = document.getElementById("raporBit").value;
    if (!bas || !bit) return alert("Tarih araligini secin!");
    if (bas > bit) return alert("Baslangic tarihi bitis tarihinden buyuk olamaz!");
    var durum = document.getElementById("raporDurum");
    durum.style.display = "block";
    durum.textContent = "Yukleniyor...";
    try {
        var snap = await db.collection("Kayitlar").where("kategori", "==", raporKat).get();
        var kayitlar = [];
        snap.forEach(function(doc) {
            var v = doc.data();
            if (v.tarih >= bas && v.tarih <= bit) kayitlar.push(v);
        });
        kayitlar.sort(function(a, b) { return (b.tarih||"").localeCompare(a.tarih||""); });
        if (kayitlar.length === 0) { durum.textContent = "Kayit bulunamadi!"; return; }
        durum.textContent = kayitlar.length + " kayit bulundu.";
        var b = {"Park_Faaliyet":"PARK FAALIYET","Onemli_Notlar":"ONEMLI NOTLAR","Personel":"PERSONEL","Giden_Evrak":"GIDEN EVRAK","Gelen_Evrak":"GELEN EVRAK"};
        var satirlar = "";
        for (var i = 0; i < kayitlar.length; i++) {
            var v = kayitlar[i];
            var renk = i % 2 === 0 ? "#ffffff" : "#f5f5f5";
            var ekBilgi = "";
            if (v.p_adi) ekBilgi += "Personel: " + v.p_adi + " ";
            if (v.t_alan) ekBilgi += "Teslim Alan: " + v.t_alan + " ";
            if (v.t_eden) ekBilgi += "Teslim Eden: " + v.t_eden;
            var resimHtml = "";
            if (v.resimler && v.resimler.length > 0) {
                for (var ri = 0; ri < Math.min(v.resimler.length, 2); ri++) {
                    resimHtml += "<img src='" + v.resimler[ri] + "' data-src='" + v.resimler[ri] + "' style='width:55px;height:55px;object-fit:cover;border-radius:3px;margin:1px;display:inline-block;'>";
                }
            } else { resimHtml = "-"; }
            satirlar += "<tr style='background:" + renk + ";'><td style='padding:7px 5px;font-size:11px;font-weight:bold;color:#007baa;white-space:nowrap;border-bottom:1px solid #eee;vertical-align:middle;'>" + tarihFormat(v.tarih) + "</td><td style='padding:7px 5px;font-size:11px;border-bottom:1px solid #eee;vertical-align:middle;'>" + (v.aciklama||"-") + (ekBilgi ? "<br><span style='color:#888;font-size:10px;'>" + ekBilgi + "</span>" : "") + "</td><td style='padding:4px;border-bottom:1px solid #eee;vertical-align:middle;text-align:center;'>" + resimHtml + "</td></tr>";
        }
        var icerik = "<div style='font-family:Arial,sans-serif;padding:15px;background:white;color:#000;' id='pdfOnizIcerik'><div style='text-align:center;margin-bottom:12px;border-bottom:2px solid #007baa;padding-bottom:8px;'><h2 style='margin:0;color:#007baa;font-size:14px;'>ANFA ARSIV - " + b[raporKat] + "</h2><p style='margin:3px 0;font-size:10px;color:#666;'>" + tarihFormat(bas) + " - " + tarihFormat(bit) + " | Toplam: " + kayitlar.length + " kayit</p></div><table style='width:100%;border-collapse:collapse;'><tr style='background:#007baa;color:white;'><th style='padding:6px 5px;font-size:11px;text-align:left;width:95px;'>Tarih</th><th style='padding:6px 5px;font-size:11px;text-align:left;'>Aciklama</th><th style='padding:6px 5px;font-size:11px;text-align:center;width:55px;'>Resim</th></tr>" + satirlar + "</table></div>";
        var mevcut = document.getElementById("pdfOnizModal");
        if (mevcut) document.body.removeChild(mevcut);
        var modal = document.createElement("div");
        modal.id = "pdfOnizModal";
        modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:5000;display:flex;flex-direction:column;";
        modal.innerHTML = "<div style='background:#1a1a1a;padding:15px;display:flex;justify-content:space-between;align-items:center;'><span style='color:#00bcd4;font-weight:bold;font-size:14px;'>ONIZLEME - " + kayitlar.length + " KAYIT</span><button onclick='document.body.removeChild(document.getElementById(\"pdfOnizModal\"))' style='background:none;border:none;color:white;font-size:24px;'>&times;</button></div><div style='flex:1;overflow-y:auto;background:white;'><div style='padding:10px;'>" + icerik + "</div></div><div style='padding:15px;background:#1a1a1a;display:flex;gap:10px;'><button id='pdfIndirBtn' style='flex:1;padding:14px;background:#4caf50;border:none;color:white;font-weight:bold;border-radius:10px;font-size:14px;'>PAYLAS / INDIR</button><button onclick='document.body.removeChild(document.getElementById(\"pdfOnizModal\"))' style='padding:14px 20px;background:none;border:1px solid #555;color:#aaa;border-radius:10px;'>IPTAL</button></div>";
        document.body.appendChild(modal);
        document.getElementById("pdfIndirBtn").onclick = async function() {
            var btn = document.getElementById("pdfIndirBtn");
            btn.textContent = "HAZIRLANIYOR...";
            btn.disabled = true;
            try {
                var el = document.getElementById("pdfOnizIcerik");
                var blob = await html2pdf().set({
                    margin: 10,
                    filename: "anfa_" + raporKat + "_" + bas + "_" + bit + ".pdf",
                    image: { type: "jpeg", quality: 0.92 },
                    html2canvas: { scale: 2, logging: false },
                    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
                }).from(el).outputPdf("blob");
                var ad = "anfa_" + raporKat + "_" + bas + "_" + bit + ".pdf";
                var dosya = new File([blob], ad, { type: "application/pdf" });
                if (navigator.share && navigator.canShare && navigator.canShare({ files: [dosya] })) {
                    await navigator.share({ files: [dosya], title: "ANFA Rapor" });
                    btn.textContent = "PAYLASILDI!";
                } else {
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement("a");
                    a.href = url; a.download = ad; a.click();
                    URL.revokeObjectURL(url);
                    btn.textContent = "INDIRILDI!";
                }
            } catch(e) {
                btn.textContent = "HATA: " + e.message;
                btn.disabled = false;
            }
        };
    } catch(e) {
        durum.textContent = "Hata: " + e.message;
    }
}

verileriYukle();
