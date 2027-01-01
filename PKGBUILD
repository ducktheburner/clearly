pkgname=clearly
pkgver=0.3.0
pkgrel=3
pkgdesc='Monochrome study workspace with Todoist, calendar and notes'
arch=('any')
license=('LicenseRef-Clearly-local')
depends=('electron40' 'bash')
checkdepends=('nodejs')
source=("$pkgname-$pkgver.tar.gz")
sha256sums=('6f9b864a89f3e134d7124c954a69f495d3ee91b1b792a673ba80698b1e8eb7bf')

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
  install -Dm644 README.md "$pkgdir/usr/share/doc/clearly/README.md"
  install -Dm644 CHANGELOG.md "$pkgdir/usr/share/doc/clearly/CHANGELOG.md"
  install -Dm644 LICENSE "$pkgdir/usr/share/licenses/clearly/LICENSE"
}
