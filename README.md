# BuddyGo · WebGL konsept sitesi

buddygo.co için Three.js ile yapılmış, scroll'a bağlı 3D ürün sitesi konsepti.

**Canlı:** https://feaksel.github.io/buddygo-web/

- 11.000 konfeti parçacığı (mobilde 6.000) bölümler arasında şekil değiştirir: pati → Türkiye haritası → ev → telefon → sokak ağı → kalkan → kalp → "BuddyGo" yazısı. Hero'da patinin ana yastığı fotoğrafın arkasına, CSS'in yerleştirdiği yere göre canlı hizalanır (`heroFit()`).
- Sıcak, "AI şablonu" olmayan görünüm: krem zemin, Fraunces + Poppins + Caveat el yazısı, BuddyGo'nun kendi fotoğrafları ve ikonları (`assets/`), düz renkli dokunsal butonlar, gradyan/cam efekti yok.
- Temaya uygun, klavyeyle çalışan hizmet menüsü; arama seçilen hizmetin buddygo.co sayfasını açar.
- Her şekil 2D canvas'a çizilip piksellerinden örneklenir (`sample()` in `main.js`), yeni şekil eklemek = bir çizim fonksiyonu.
- 3D cam efektli BuddyGo pini (MeshPhysicalMaterial + clearcoat), yürüyüş bölümünde rota üzerinde ilerler.
- İmleç parçacıkları iter; `prefers-reduced-motion` ve WebGL olmayan tarayıcılarda içerik düz HTML olarak çalışır.

Build yok: `index.html` + `style.css` + `main.js`, Three.js importmap ile CDN'den.

```
python -m http.server 8000
```
