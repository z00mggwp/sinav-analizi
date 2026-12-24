'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/analiz.js');

const sorular = [{ puan: 40, kazanim: 'Kesirler' }, { puan: 40, kazanim: 'Kesirler' }, { puan: 20, kazanim: 'Oran' }];
const tablo = ['No\tAd Soyad\tS1\tS2\tS3', '12\tAyşe Yılmaz\t40\t35\t20', '15\tBora Kaya\t20\t20\t0', '18\tCeren Ak\tG\tG\tG', '21\tDeniz Tan\t10\t\t5'].join('\n');

test('yapıştırılan tablo okunur', () => {
  const { ogrenciler, hatalar } = A.tabloOku(tablo, 3);
  assert.deepEqual(hatalar, []);
  assert.equal(ogrenciler.length, 4);
  assert.deepEqual(ogrenciler[0], { no: '12', ad: 'Ayşe Yılmaz', girmedi: false, puanlar: [40, 35, 20], satir: 2 });
  assert.equal(ogrenciler[2].girmedi, true);
  assert.deepEqual(ogrenciler[3].puanlar, [10, 0, 5]);
});

test('sıra numarası, ayrı ad soyad sütunu, noktalı virgül ve virgüllü puan', () => {
  const { ogrenciler } = A.tabloOku('1;245;Ece;Su;7,5;10;', 2);
  assert.equal(ogrenciler.length, 1);
  assert.deepEqual([ogrenciler[0].no, ogrenciler[0].ad, ogrenciler[0].puanlar], ['245', 'Ece Su', [7.5, 10]]);
});

test('bozuk satır atlanmaz, bildirilir', () => {
  const { hatalar } = A.tabloOku('1\tA\t5\tx\n2\tB\n3\t\t\t\t', 2);
  assert.equal(hatalar.length, 2);
  assert.match(hatalar[0], /"x" sayı değil/);
});

test('sınıf, soru ve kazanım sonuçları', () => {
  const r = A.analiz(sorular, A.tabloOku(tablo, 3).ogrenciler);
  assert.equal(r.giren, 3);
  assert.equal(r.girmeyen, 1);
  assert.deepEqual(r.ogrenciler.map((o) => o.not), [95, 40, 15]);
  assert.equal(r.ortalama, 50);
  assert.equal(r.ortanca, 40);
  assert.equal(r.gecen, 1);
  assert.deepEqual(r.dereceler.map((d) => d.sayi), [1, 0, 0, 0, 2]);
  assert.equal(r.sorular[0].basari, 58.33);
  assert.equal(r.sorular[0].tamPuan, 1);
  assert.equal(r.sorular[1].sifir, 1);
  assert.equal(r.sorular[0].ayirt, null);
  assert.deepEqual(r.kazanimlar.map((k) => [k.kazanim, k.sorular, k.basari]), [['Kesirler', [1, 2], 52.08], ['Oran', [3], 41.67]]);
});

test('toplam 100 değilse not 100 üzerinden; fazla puan reddedilir', () => {
  const r = A.analiz([{ puan: 10 }], A.tabloOku('A\t7', 1).ogrenciler);
  assert.equal(r.ogrenciler[0].not, 70);
  assert.throws(() => A.analiz([{ puan: 10 }], A.tabloOku('A\t11', 1).ogrenciler), /en çok 10/);
  assert.throws(() => A.analiz([{ puan: 10 }], []), /giren öğrenci yok/);
});

test('ayırt edicilik üst ve alt gruptan hesaplanır', () => {
  const satirlar = Array.from({ length: 10 }, (_, i) => `O${i}\t${i < 5 ? 10 : 0}\t5`).join('\n');
  const r = A.analiz([{ puan: 10 }, { puan: 10 }], A.tabloOku(satirlar, 2).ogrenciler);
  assert.equal(r.sorular[0].ayirt, 1);
  assert.equal(r.sorular[1].ayirt, 0);
});

test('numaralı soru başlığı öğrenci sayılmaz', () => {
  const { ogrenciler, hatalar } = A.tabloOku('Okul No\tAd Soyad\t1\t2\n5\tAli\t3\t4', 2);
  assert.deepEqual([hatalar.length, ogrenciler.length, ogrenciler[0].ad], [0, 1, 'Ali']);
});

test('yanlışlıkla seçilen Toplam sütunu puanları kaydırmaz, hata verir', () => {
  const { ogrenciler, hatalar } = A.tabloOku('12\tAyşe\t10\t20\t30', 2);
  assert.equal(ogrenciler.length, 0);
  assert.match(hatalar[0], /fazla sütun/);
});
