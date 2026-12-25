'use strict';
(function () {
  const A = globalThis.SA.analiz;
  const $ = (id) => document.getElementById(id);
  const ALANLAR = ['okul', 'ders', 'sinif', 'sinav', 'ogretmen', 'tarih', 'tablo'];
  const ANAHTAR = 'sinav-analizi';

  // Kullanıcı metni yalnızca metin düğümü ya da değer olarak eklenir.
  function el(etiket, ozellik = {}, ...cocuk) {
    const e = Object.assign(document.createElement(etiket), ozellik);
    e.append(...cocuk.filter((c) => c !== null && c !== undefined && c !== ''));
    return e;
  }

  const esitPuan = (n) => Array.from({ length: n }, (_, i) => ({ puan: Math.floor(100 / n) + (i < 100 % n ? 1 : 0), kazanim: '' }));
  let sorular = esitPuan(10);
  try {
    const k = JSON.parse(localStorage.getItem(ANAHTAR));
    if (k && Array.isArray(k.sorular) && k.sorular.length && k.sorular.length <= 50) {
      sorular = k.sorular.map((s) => ({ puan: Number(s.puan) || 0, kazanim: String(s.kazanim || '') }));
      for (const a of ALANLAR) $(a).value = String(k[a] || '');
    }
  } catch { /* bozuk kayıt: boş başla */ }

  function kaydet() {
    const veri = { sorular };
    for (const a of ALANLAR) veri[a] = $(a).value;
    try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); } catch { /* depo kapalı */ }
  }

  function sorulariCiz() {
    $('adet').value = sorular.length;
    $('sorular').replaceChildren(...sorular.map((s, i) => {
      const puan = el('input', { type: 'number', min: 1, step: 'any', value: s.puan });
      puan.setAttribute('aria-label', `${i + 1}. soru puanı`);
      puan.addEventListener('input', () => { s.puan = Number(puan.value); kaydet(); eskit(); });
      const kazanim = el('input', { className: 'kazanim', value: s.kazanim, placeholder: 'Kazanım' });
      kazanim.setAttribute('aria-label', `${i + 1}. soru kazanımı`);
      kazanim.addEventListener('input', () => { s.kazanim = kazanim.value; kaydet(); eskit(); });
      return el('div', { className: 'satir' }, el('b', {}, `${i + 1}. soru`), puan, kazanim);
    }));
  }

  // Girdi değişince ekrandaki rapor artık geçerli değil.
  function eskit() {
    $('rapor').hidden = true;
    $('rapor').replaceChildren();
  }

  const tablo = (basliklar, satirlar, sinif = () => '') => el('div', { className: 'kaydir' }, el('table', {},
    el('thead', {}, el('tr', {}, ...basliklar.map((b) => el('th', {}, b)))),
    el('tbody', {}, ...satirlar.map((s, i) => el('tr', { className: sinif(i) }, ...s.map((h) => el('td', {}, String(h))))))));

  const tr = (x) => x.toLocaleString('tr-TR', { maximumFractionDigits: 2 });

  function hata(m) {
    $('hata').textContent = m;
    $('hata').hidden = !m;
  }

  function raporCiz(r) {
    const tarih = $('tarih').value.split('-').reverse().join('.');
    const bilgi = [['Ders', $('ders').value], ['Sınıf', $('sinif').value], ['Sınav', $('sinav').value], ['Tarih', tarih]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ');
    const zayif = r.kazanimlar.filter((k) => k.basari < 50);
    const zorSorular = r.sorular.filter((s) => s.basari < 50);
    const sonuc = zayif.length
      ? `Başarı yüzdesi 50'nin altında kalan kazanımlar tekrar edilmelidir: ${zayif.map((k) => k.kazanim).join('; ')}.`
      : zorSorular.length
        ? `Başarı yüzdesi 50'nin altında kalan sorular: ${zorSorular.map((s) => s.no).join(', ')}. Bu konular tekrar edilmelidir.`
        : 'Bütün sorularda başarı yüzdesi 50 ve üzerindedir.';

    const excel = el('button', { type: 'button', textContent: 'Excel indir' });
    excel.addEventListener('click', () => excelIndir(r));
    const yazdir = el('button', { type: 'button', textContent: 'Yazdır / PDF' });
    yazdir.addEventListener('click', () => print());

    const kutu = $('rapor');
    kutu.replaceChildren(
      el('div', { className: 'satir yazdirma-yok' }, yazdir, excel),
      el('h2', {}, `${$('okul').value ? $('okul').value + ' — ' : ''}Sınav Analiz Raporu`),
      el('p', {}, bilgi),
      tablo(['Giren', 'Girmeyen', 'Ortalama', 'Ortanca', 'En düşük', 'En yüksek', 'Std. sapma', '50 ve üstü', 'Başarı %'],
        [[r.giren, r.girmeyen, ...[r.ortalama, r.ortanca, r.enDusuk, r.enYuksek, r.sapma].map(tr), r.gecen, tr(r.basariYuzdesi)]]),
      r.girmeyenler.length ? el('p', {}, `Sınava girmeyen: ${r.girmeyenler.join(', ')}`) : '',
      el('h3', {}, 'Not dağılımı'),
      tablo(r.dereceler.map((d, i) => `${d.ad} (${d.alt}${i ? `–${r.dereceler[i - 1].alt - 1}` : '–100'})`), [r.dereceler.map((d) => d.sayi)]),
      el('h3', {}, 'Soru analizi'),
      tablo(['Soru', 'Puan', 'Ort.', 'Başarı %', 'Tam puan', 'Sıfır', 'Düzey', 'Ayırt edicilik', 'Kazanım'],
        r.sorular.map((s) => [s.no, tr(s.puan), tr(s.ortalama), tr(s.basari), s.tamPuan, s.sifir, s.duzey, s.ayirt === null ? '-' : tr(s.ayirt), s.kazanim]),
        (i) => (r.sorular[i].basari < 50 ? 'zayif' : '')),
      r.kazanimlar.length ? el('h3', {}, 'Kazanım analizi') : '',
      r.kazanimlar.length ? tablo(['Kazanım', 'Sorular', 'Başarı %'], r.kazanimlar.map((k) => [k.kazanim, k.sorular.join(', '), tr(k.basari)]), (i) => (r.kazanimlar[i].basari < 50 ? 'zayif' : '')) : '',
      el('h3', {}, 'Değerlendirme'),
      el('p', {}, sonuc),
      el('h3', {}, 'Öğrenci sonuçları'),
      tablo(['No', 'Ad Soyad', ...r.sorular.map((s) => `S${s.no}`), 'Not'], r.ogrenciler.map((o) => [o.no, o.ad, ...o.puanlar.map(tr), tr(o.not)]), (i) => (r.ogrenciler[i].not < 50 ? 'zayif' : '')),
      el('div', { className: 'imza' }, el('div', {}, $('ogretmen').value || '……………………', el('br'), 'Ders öğretmeni'), el('div', {}, '……………………', el('br'), 'Okul müdürü')),
    );
    kutu.hidden = false;
  }

  function excelIndir(r) {
    const s = (ad, baslik, rows, metin) => ({ name: ad, columns: baslik.map((t, i) => ({ title: t, type: metin.includes(i) ? undefined : 'sayi', width: metin.includes(i) ? 30 : 11 })), rows });
    const sayfalar = [
      s('Sorular', ['Soru', 'Puan', 'Ortalama', 'Başarı %', 'Tam puan', 'Sıfır', 'Düzey', 'Kazanım'], r.sorular.map((q) => [q.no, q.puan, q.ortalama, q.basari, q.tamPuan, q.sifir, q.duzey, q.kazanim]), [6, 7]),
      s('Öğrenciler', ['No', 'Ad Soyad', ...r.sorular.map((q) => `S${q.no}`), 'Not'], r.ogrenciler.map((o) => [o.no, o.ad, ...o.puanlar, o.not]), [0, 1]),
    ];
    if (r.kazanimlar.length) sayfalar.push(s('Kazanımlar', ['Kazanım', 'Sorular', 'Başarı %'], r.kazanimlar.map((k) => [k.kazanim, k.sorular.join(', '), k.basari]), [0, 1]));
    const a = el('a', { href: URL.createObjectURL(new Blob([globalThis.SA.xlsx.workbook(sayfalar)])), download: 'sinav-analizi.xlsx' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function hesapla() {
    eskit();
    hata('');
    const { ogrenciler, hatalar } = A.tabloOku($('tablo').value, sorular.length);
    // Eksik öğrenciyle yanlış rapor çıkmasın: hatalı satır varsa rapor yok.
    if (hatalar.length) return hata(hatalar.slice(0, 8).join('\n'));
    try { raporCiz(A.analiz(sorular, ogrenciler)); } catch (h) { hata(h.message); }
  }

  $('adet').addEventListener('change', () => {
    const n = Math.min(50, Math.max(1, Math.round(Number($('adet').value) || 1)));
    const yeni = esitPuan(n).map((s, i) => ({ ...s, kazanim: sorular[i]?.kazanim || '' }));
    sorular = yeni;
    sorulariCiz();
    kaydet();
    eskit();
  });
  $('dagit-kazanim').addEventListener('click', () => {
    const liste = A.kazanimListesi($('toplu').value);
    if (!liste.length) return;
    if (liste.length > 50) return hata('En çok 50 soru olabilir; listede daha fazla satır var.');
    hata('');
    // Soru sayısı artarsa puanlar yeniden eşit dağıtılır; artmazsa elle verilen puanlar kalır.
    if (liste.length > sorular.length) sorular = esitPuan(liste.length).map((s, i) => ({ ...s, kazanim: sorular[i]?.kazanim || '' }));
    liste.forEach((k, i) => { sorular[i].kazanim = k; });
    $('adet').value = sorular.length;
    sorulariCiz();
    kaydet();
    eskit();
  });
  for (const a of ALANLAR) $(a).addEventListener('input', () => { kaydet(); eskit(); });
  $('hesapla').addEventListener('click', hesapla);
  $('temizle').addEventListener('click', () => {
    if (!confirm('Sınav bilgileri, sorular ve notlar silinsin mi?')) return;
    sorular = esitPuan(10);
    for (const a of ALANLAR) $(a).value = '';
    sorulariCiz();
    eskit();
    hata('');
    try { localStorage.removeItem(ANAHTAR); } catch { /* depo kapalı */ }
  });

  function ornek() {
    const degerler = { okul: 'Örnek Ortaokulu', ders: 'Matematik', sinif: '6/A', sinav: '1. dönem 1. yazılı', ogretmen: 'Deniz Örnek', tarih: '2026-11-03' };
    for (const [a, v] of Object.entries(degerler)) $(a).value = v;
    const kazanim = ['Üslü ifadeler', 'Üslü ifadeler', 'İşlem önceliği', 'Çarpanlar ve katlar', 'Kümeler'];
    sorular = kazanim.map((k) => ({ puan: 20, kazanim: k }));
    const adlar = ['Ayşe Y.', 'Bora K.', 'Ceren A.', 'Deniz T.', 'Emre S.', 'Fulya D.', 'Gökhan Ö.', 'Hale M.', 'İpek C.', 'Kaan B.', 'Lale N.', 'Mert Ü.'];
    const puan = ['20 20 15 10 5', '15 20 20 15 10', '20 15 10 5 0', '10 10 15 5 0', '20 20 20 20 15', '5 10 5 0 0', '15 15 20 10 5', '20 20 20 15 20', '10 5 10 0 0', 'G G G G G', '20 15 15 10 10', '15 10 5 5 0'];
    $('tablo').value = adlar.map((ad, i) => [101 + i, ad, ...puan[i].split(' ')].join('\t')).join('\n');
    sorulariCiz();
    hesapla();
  }
  $('ornek').addEventListener('click', () => {
    if ($('tablo').value.trim() && !confirm('Girdiğiniz bilgilerin yerine örnek gelecek. Devam edilsin mi?')) return;
    ornek();
  });
  sorulariCiz();
  if (location.hash === '#ornek' && !$('tablo').value) ornek();
})();
