#!/usr/bin/env bash
# Build Clearly in a private, user-owned directory even when the ZIP was
# extracted into a read-only directory. Do not modify source ownership/modes.
set -euo pipefail
if (( EUID == 0 )); then
  printf '%s\n' 'Run as your normal user: bash install.sh (do not use sudo).' >&2
  exit 1
fi
if ! command -v makepkg >/dev/null 2>&1; then
  printf '%s\n' 'makepkg is required. On Arch Linux, install the base-devel tools.' >&2
  exit 1
fi
source_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
for file in PKGBUILD clearly-0.2.0.tar.gz; do
  if [[ ! -r "$source_dir/$file" ]]; then
    printf 'Cannot read %s. Extract the archive as your normal user first.\n' "$source_dir/$file" >&2
    exit 1
  fi
done

# mktemp creates the directory atomically with the current user's ownership.
# Keep builds out of Downloads and out of any existing root-owned build tree.
umask 077
build_dir="$(mktemp -d "${TMPDIR:-/tmp}/clearly-build.XXXXXXXX" 2>/dev/null)" || build_dir="$(mktemp -d /tmp/clearly-build.XXXXXXXX)"
printf 'Building in a writable temporary directory: %s\n' "$build_dir"
install -m 600 "$source_dir/PKGBUILD" "$build_dir/PKGBUILD"
install -m 600 "$source_dir/clearly-0.2.0.tar.gz" "$build_dir/clearly-0.2.0.tar.gz"
mkdir -m 700 "$build_dir/work" "$build_dir/packages" "$build_dir/sources" "$build_dir/source-packages" "$build_dir/logs"

# Official makepkg environment overrides avoid stale/unwritable custom destinations.
# The current working directory and every destination are all user-owned.
if (
  cd -- "$build_dir"
  env BUILDDIR="$build_dir/work" PKGDEST="$build_dir/packages" SRCDEST="$build_dir/sources" SRCPKGDEST="$build_dir/source-packages" LOGDEST="$build_dir/logs" makepkg -si
); then
  printf '%s\n' 'Clearly installed successfully.'
  rm -rf -- "$build_dir"
else
  status=$?
  printf 'Build failed (exit %d). Files are retained for troubleshooting at: %s\n' "$status" "$build_dir" >&2
  exit "$status"
fi
