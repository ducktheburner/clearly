pkgname=clearly
pkgver=0.2.0
pkgrel=3
pkgdesc='Translucent study dashboard with Todoist, Spotify and Discord presence'
arch=('any')
license=('LicenseRef-Clearly-local')
depends=('electron40' 'playerctl' 'bash')
checkdepends=('nodejs')
source=("$pkgname-$pkgver.tar.gz")
sha256sums=('f0576c875c52b64af621b297f7714744193cd707b5c53cc53f4d3d6ba05d4b74')

check() {
  cd "$srcdir/clearly"
  node --test test/*.test.cjs
}

package() {
  cd "$srcdir/clearly"
  install -Dm644 package.json "$pkgdir/usr/lib/clearly/package.json"
  for f in src/*; do
    install -Dm644 "$f" "$pkgdir/usr/lib/clearly/$f"
  done
  install -Dm755 clearly "$pkgdir/usr/bin/clearly"
  install -Dm644 clearly.desktop "$pkgdir/usr/share/applications/clearly.desktop"
  install -Dm644 src/clearly.png "$pkgdir/usr/share/icons/hicolor/512x512/apps/clearly.png"
  install -Dm644 examples/niri-floating.kdl "$pkgdir/usr/share/doc/clearly/niri-floating.kdl"
  install -Dm644 examples/niri-blur.kdl "$pkgdir/usr/share/doc/clearly/niri-blur.kdl"
  install -Dm644 README.md "$pkgdir/usr/share/doc/clearly/README.md"
  install -Dm644 LICENSE "$pkgdir/usr/share/licenses/clearly/LICENSE"
}
