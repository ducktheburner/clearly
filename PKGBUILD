pkgname=clearly
pkgver=0.2.0
pkgrel=7
pkgdesc='Monochrome study dashboard with Todoist and focus timer'
arch=('any')
license=('LicenseRef-Clearly-local')
depends=('electron40' 'bash')
checkdepends=('nodejs')
source=("$pkgname-$pkgver.tar.gz")
sha256sums=('3acce9c15578b0aa394aaf2690c2de3a527ca041af4b0feca7819b49944f04c9')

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
  install -Dm644 LICENSE "$pkgdir/usr/share/licenses/clearly/LICENSE"
}
