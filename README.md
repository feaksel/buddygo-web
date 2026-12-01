# BuddyGo · WebGL konsept sitesi

buddygo.co için Three.js ile yapılmış, scroll'a bağlı 3D ürün sitesi konsepti.

**Canlı:** https://feaksel.github.io/buddygo-web/

- 14.000 parçacık (mobilde 7.000) bölümler arasında şekil değiştirir: pati → Türkiye haritası → ev → telefon → sokak ağı → kalkan → kalp → "BuddyGo" yazısı.
- Her şekil 2D canvas'a çizilip piksellerinden örneklenir (`sample()` in `main.js`), yeni şekil eklemek = bir çizim fonksiyonu.
- 3D cam efektli BuddyGo pini (MeshPhysicalMaterial + clearcoat), yürüyüş bölümünde rota üzerinde ilerler.
- İmleç parçacıkları iter; `prefers-reduced-motion` ve WebGL olmayan tarayıcılarda içerik düz HTML olarak çalışır.

Build yok: `index.html` + `style.css` + `main.js`, Three.js importmap ile CDN'den.

```
python -m http.server 8000
```
