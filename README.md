# WhatsApp Web üye seçim makroları

Excel'den kopyalanan Türkiye cep telefonu numaralarını WhatsApp Web'deki **Üye ekle** ekranında aramak için iki tarayıcı konsolu betiği. Kaynak dosyalar ayrı sürümler olarak korunmuştur:

| Dosya | İşleyiş |
| --- | --- |
| [`whatsapp-hybrid-v1.1.js`](whatsapp-hybrid-v1.1.js) | Numarayı aratır; doğru kişiyi kullanıcı elle seçer ve **Seçtim → Sonraki** düğmesiyle ilerler. |
| [`whatsapp-turbo-v4.2.js`](whatsapp-turbo-v4.2.js) | Türkçe ve İngilizce arama etiketlerini tanır. Arama sonucunda tek ve kararlı bir satır görürse satıra otomatik tıklar. Bir çalıştırmada en çok 20 numara işler. |

> Dosyaların içindeki sürüm adları Hybrid V1.1 ve Turbo V4.2'dir. Bunlar daha önce anılan V3.0/V4.0 adlarıyla yeniden etiketlenmedi.

## Kullanım

1. WhatsApp Web'de hedef grubun **Üye ekle** ekranını açın. İşleme yetkiniz ve ilgili kişileri eklemek için uygun dayanağınız olduğundan emin olun.
2. Excel'de telefon numaralarının bulunduğu hücreleri kopyalayın. Listeyi bu depoya veya başka bir paylaşıma yüklemeyin.
3. Tarayıcının geliştirici araçlarındaki **Console/Konsol** bölümünü açın.
4. **Yalnızca bir** JS dosyasının tamamını konsola yapıştırıp çalıştırın. Dosyaları aynı anda çalıştırmayın.
5. Açılan panelde **Excel'den Panodan Al** düğmesine basın. Pano erişimi engellenirse Hybrid sürümündeki **Listeyi Elle Gir** seçeneğini kullanın.
6. Hybrid'de **Numarayı Arat** düğmesiyle başlayın; her sonucu WhatsApp ekranından kontrol ederek kişiyi elle seçin, ardından **Seçtim → Sonraki** veya **Atla → Sonraki** düğmesine basın. Turbo'da önce küçük bir işlem limiti seçip **Başlat** düğmesine basın. Sonuçları tek tek kontrol edin.
7. WhatsApp'ın kendi üye seçimi ve son onay ekranını ayrıca kontrol edin. Betiklerde görünen **Seçilen** veya **Tıklanan** sayısı, üyeliğin kesinleştiği anlamına gelmez.

## Numara biçimi

Kodlar `5xxxxxxxxx` biçimindeki Türkiye cep numaralarını kabul eder; baştaki `0`, `90` veya `0090` öneklerini ayıklar. Satır, sekme, noktalı virgül ve virgül ayracıyla gelen girdileri işler; geçersiz ve yinelenen kayıtları ayırır. Başka ülke kodları ve sabit hatlar kapsam dışındadır.

## Sınırlamalar ve dikkat edilmesi gerekenler

- Bu betikler WhatsApp'ın resmî aracı veya API'si değildir. WhatsApp Web arayüzündeki seçicilere bağlıdır; arayüz değişirse çalışmayabilir. Türkçe/İngilizce arama kutusu eşleştirmesi kod düzeyinde kontrol edilmiştir; canlı WhatsApp Web üzerinde burada doğrulanmamıştır.
- Hybrid sürümü aramayı hızlandırır; kişi seçimini otomatik yapmaz. **Seçtim** düğmesi, kişinin gerçekten seçildiğini teknik olarak doğrulamaz.
- Turbo sürümü sonuç satırına tıklar. Görünen başlık telefon numarası içermiyorsa eşleşmeyi kesin olarak doğrulayamaz. Aynı isimli kişiler veya beklenmedik sonuçlarda yanlış kişiyi seçme riski vardır. İlk denemeyi 5 kişiyle yapın ve her seçimi WhatsApp ekranından doğrulayın.
- Turbo sürümünde **Tıklanan**, satıra tıklama girişimini sayar; WhatsApp'ın seçimi kabul ettiğini veya gruba eklediğini doğrulamaz. Belirsiz, değişen ya da birden fazla sonuçta atlama yapabilir. Bir çalıştırmada en çok 20 işlem yapar ve otomatik yeniden başlamaz.
- Betikler telefon numaralarını panelde ve oturum içi logda gösterir. **Raporu Kopyala** seçeneği de numaraları panoya taşır; raporu paylaşmadan önce kişisel verileri gözden geçirin. Bu depoda gerçek numara listesi, çıktı raporu veya ekran görüntüsü bulunmaz.
- Kullanım platformun kurallarına ve yürürlükteki kişisel veri yükümlülüklerine uygun olmalıdır. Toplu işlem için hız veya erişim garantisi verilmez.

## Kaynak ve lisans

Hybrid JS dosyası kullanıcının sağladığı metin dosyasından içerik değiştirilmeden `.js` uzantısıyla alınmıştır. Turbo JS dosyasına, sağlanan sürüm temel alınarak Hybrid'deki Türkçe/İngilizce arama kutusu eşleştirmesi eklenmiştir. Bu depo için ayrıca bir açık kaynak lisansı verilmemiştir.
