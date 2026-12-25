# Sınav Analizi

Yazılı sınav notlarını Excel'den yapıştırın; soru ve kazanım analizi raporu yazdırmaya hazır çıksın.
Kurulum, üyelik ve sunucu yok: öğrenci bilgileri bilgisayarınızdan çıkmaz.

**[Hemen kullan](https://z00mggwp.github.io/sinav-analizi/)** · [örnekle dene](https://z00mggwp.github.io/sinav-analizi/#ornek)

![Örnek rapor](docs/ekran.png)

## Raporda neler var

- Giren, girmeyen, ortalama, ortanca, en düşük, en yüksek, standart sapma, başarı yüzdesi
- Not dağılımı (Pekiyi 85+, İyi 70+, Orta 60+, Geçer 50+, Geçmez)
- Soru soru başarı yüzdesi, tam puan ve sıfır sayısı, güçlük düzeyi
- Ayırt edicilik: üst ve alt %27'lik grubun farkı (en az 10 öğrencide)
- Kazanım başarıları ve 50'nin altında kalanlar için değerlendirme cümlesi
- Öğrenci listesi ve imza alanları; Excel ve yazdır/PDF

## Notlar nasıl yapıştırılır

Kazanımları tek tek yazmak yerine "Kazanımları toplu yapıştır" bölümüne satır satır yapıştırabilirsiniz.

Test sınavlarında cevap kâğıtlarını telefonla okutup puanları buraya aktarmak için: [Optik Oku](https://github.com/z00mggwp/optik-oku).

Excel'de şu sütunları seçip kopyalayın: **okul no, ad soyad, 1. soru, 2. soru, …**
Toplam sütununu seçmeyin. Sınava girmeyen için puanları `G` yazın ya da boş bırakın.
Soruların toplam puanı 100 değilse notlar 100 üzerinden hesaplanır. Bir satırda hata varsa rapor
üretilmez ve hangi satır olduğu yazılır; eksik öğrenciyle yanlış ortalama çıkmaz.

"Güçlük düzeyi" adları bu aracın kendi eşikleridir (%30, %50, %70, %85), resmi bir ölçüt değildir.
Okulunuzun istediği rapor biçimi farklıysa bir issue açın (öğrenci adı yazmadan).

## Çevrimdışı ve geliştirme

Depoyu indirip `index.html` dosyasını açmanız yeterli. Bağımlılık yoktur; Node 22 ve üstü ile `npm test`.

## Lisans

MIT
