/* Sınav analizi hesapları. Tarayıcıda ve Node'da aynı kod çalışır. */
(function (root) {
  'use strict';

  const DERECELER = [
    { ad: 'Pekiyi', alt: 85 },
    { ad: 'İyi', alt: 70 },
    { ad: 'Orta', alt: 60 },
    { ad: 'Geçer', alt: 50 },
    { ad: 'Geçmez', alt: 0 },
  ];
  const GIRMEDI = /^(g|girmedi|gr|katılmadı|-)$/i;

  const BASLIK = /^(sıra|sıra no|no|okul no|öğrenci no|numara|ad|adı|soyad|soyadı|ad soyad|adı soyadı|öğrenci|öğrencinin adı soyadı)\.?$/;

  const sayi = (metin) => {
    const t = String(metin).trim().replace(',', '.');
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  };

  /* Excel'den yapıştırılan tablo. Sütunlar: [okul no], ad soyad, soru puanları...
     Soru sayısı bilindiği için son N sütun puandır. */
  function tabloOku(metin, soruSayisi) {
    const ogrenciler = [];
    const hatalar = [];
    const satirlar = String(metin).split(/\r?\n/);
    satirlar.forEach((satir, i) => {
      if (!satir.trim()) return;
      const ayrac = satir.includes('\t') ? '\t' : ';';
      let h = satir.split(ayrac).map((x) => x.trim());
      // Excel seçiminde sağda kalan boş sütunlar
      while (h.length > soruSayisi + 2 && h[h.length - 1] === '') h.pop();
      if (h.length < soruSayisi + 1) {
        hatalar.push(`${i + 1}. satır: ${soruSayisi} soru puanı ve bir ad bekleniyor, ${h.length} sütun var`);
        return;
      }
      const puanMetni = h.slice(h.length - soruSayisi);
      const kimlik = h.slice(0, h.length - soruSayisi);
      // Başlık satırı: puan sütunlarında hiç sayı yok ya da "Ad Soyad", "Okul No" gibi başlıklar var
      if (!ogrenciler.length && !hatalar.length && (puanMetni.every((p) => p && Number.isNaN(sayi(p)) && !GIRMEDI.test(p))
        || kimlik.some((x) => BASLIK.test(x.toLocaleLowerCase('tr'))))) return;
      // Ad sütunundan sonra sayı geliyorsa fazladan bir sütun (ör. Toplam) seçilmiştir; puanlar kayar.
      const ilkAd = kimlik.findIndex((x) => x && Number.isNaN(sayi(x)));
      if (ilkAd >= 0 && kimlik.slice(ilkAd).some((x) => !Number.isNaN(sayi(x)))) {
        hatalar.push(`${i + 1}. satır: fazla sütun var. Yalnızca okul no, ad soyad ve ${soruSayisi} soru puanını seçin (Toplam sütunu olmadan)`);
        return;
      }
      const ad = kimlik.filter((x) => x && !/^\d+$/.test(x)).join(' ');
      const numaralar = kimlik.filter((x) => /^\d+$/.test(x));
      const no = numaralar.length ? numaralar[numaralar.length - 1] : '';
      if (!ad && !no) {
        hatalar.push(`${i + 1}. satır: öğrenci adı yok`);
        return;
      }
      const girmedi = puanMetni.every((p) => p === '' || GIRMEDI.test(p));
      const puanlar = girmedi ? [] : puanMetni.map((p) => (p === '' ? 0 : sayi(p)));
      const bozuk = puanlar.findIndex((p) => Number.isNaN(p));
      if (bozuk >= 0) {
        hatalar.push(`${i + 1}. satır (${ad || no}): ${bozuk + 1}. soruda "${puanMetni[bozuk]}" sayı değil`);
        return;
      }
      ogrenciler.push({ no, ad: ad || no, girmedi, puanlar, satir: i + 1 });
    });
    return { ogrenciler, hatalar };
  }

  const ort = (d) => d.reduce((t, x) => t + x, 0) / d.length;
  const yuvarla = (x) => Math.round(x * 100) / 100;

  /* sorular: [{puan, kazanim}] */
  function analiz(sorular, ogrenciler) {
    if (!sorular.length) throw new Error('En az bir soru tanımlayın');
    if (sorular.some((s) => !(s.puan > 0))) throw new Error('Her sorunun puanı sıfırdan büyük olmalı');
    const tam = sorular.reduce((t, s) => t + s.puan, 0);
    const giren = ogrenciler.filter((o) => !o.girmedi);
    if (!giren.length) throw new Error('Sınava giren öğrenci yok');
    for (const o of giren) {
      o.puanlar.forEach((p, i) => {
        if (p > sorular[i].puan) throw new Error(`${o.ad}: ${i + 1}. soruya en çok ${sorular[i].puan} puan verilebilir, ${p} yazılmış`);
      });
    }
    // Not, soruların toplamı 100 değilse 100'lük sisteme çevrilir.
    const sonuc = giren.map((o) => ({ ...o, not: yuvarla((o.puanlar.reduce((t, x) => t + x, 0) / tam) * 100) }));
    const notlar = sonuc.map((o) => o.not).sort((a, b) => a - b);
    const n = notlar.length;
    const ortalama = ort(notlar);

    const sirali = [...sonuc].sort((a, b) => b.not - a.not);
    const k = Math.max(1, Math.round(n * 0.27));
    const ust = sirali.slice(0, k);
    const alt = sirali.slice(-k);

    const soruAnalizi = sorular.map((s, i) => {
      const p = sonuc.map((o) => o.puanlar[i]);
      const basari = (ort(p) / s.puan) * 100;
      return {
        no: i + 1,
        puan: s.puan,
        kazanim: (s.kazanim || '').trim(),
        ortalama: yuvarla(ort(p)),
        basari: yuvarla(basari),
        tamPuan: p.filter((x) => x === s.puan).length,
        sifir: p.filter((x) => x === 0).length,
        // Ayırt edicilik: üst ve alt %27'nin başarı farkı. Küçük sınıfta anlamlı değildir.
        ayirt: n >= 10 ? yuvarla((ort(ust.map((o) => o.puanlar[i])) - ort(alt.map((o) => o.puanlar[i]))) / s.puan) : null,
        duzey: basari < 30 ? 'Çok zor' : basari < 50 ? 'Zor' : basari < 70 ? 'Orta' : basari < 85 ? 'Kolay' : 'Çok kolay',
      };
    });

    const gruplar = new Map();
    soruAnalizi.forEach((s) => {
      if (!s.kazanim) return;
      const g = gruplar.get(s.kazanim) || { kazanim: s.kazanim, sorular: [], alinan: 0, tam: 0 };
      g.sorular.push(s.no);
      g.alinan += sonuc.reduce((t, o) => t + o.puanlar[s.no - 1], 0);
      g.tam += s.puan * n;
      gruplar.set(s.kazanim, g);
    });

    return {
      tam,
      giren: n,
      girmeyen: ogrenciler.length - n,
      girmeyenler: ogrenciler.filter((o) => o.girmedi).map((o) => o.ad),
      ortalama: yuvarla(ortalama),
      ortanca: yuvarla(n % 2 ? notlar[(n - 1) / 2] : (notlar[n / 2 - 1] + notlar[n / 2]) / 2),
      enDusuk: notlar[0],
      enYuksek: notlar[n - 1],
      sapma: yuvarla(Math.sqrt(ort(notlar.map((x) => (x - ortalama) ** 2)))),
      gecen: notlar.filter((x) => x >= 50).length,
      basariYuzdesi: yuvarla((notlar.filter((x) => x >= 50).length / n) * 100),
      dereceler: DERECELER.map((d, i) => ({ ...d, sayi: notlar.filter((x) => x >= d.alt && (i === 0 || x < DERECELER[i - 1].alt)).length })),
      sorular: soruAnalizi,
      kazanimlar: [...gruplar.values()].map((g) => ({ kazanim: g.kazanim, sorular: g.sorular, basari: yuvarla((g.alinan / g.tam) * 100) })),
      ogrenciler: sonuc,
    };
  }

  /* Her satır bir kazanım. Baştaki sıra numarası ("1." ya da "1)") atılır; "M.6.1" gibi kodlar kalır. */
  const kazanimListesi = (metin) => {
    const satirlar = String(metin).split(/\r?\n/).map((x) => x.replace(/^\s*\d{1,2}\s*[.)\-]\s+/, '').replace(/\s+/g, ' ').trim());
    while (satirlar.length && !satirlar[satirlar.length - 1]) satirlar.pop();
    return satirlar;
  };

  const api = { tabloOku, analiz, kazanimListesi, DERECELER };
  if (typeof module !== 'undefined') module.exports = api;
  else (root.SA = root.SA || {}).analiz = api;
})(this);
