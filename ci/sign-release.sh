#!/usr/bin/env bash
set -euo pipefail
set +x
umask 077

: "${ANDROID_KEYSTORE_BASE64:?Missing ANDROID_KEYSTORE_BASE64}"
: "${ANDROID_KEYSTORE_PASSWORD:?Missing ANDROID_KEYSTORE_PASSWORD}"
: "${ANDROID_KEY_PASSWORD:?Missing ANDROID_KEY_PASSWORD}"
: "${ANDROID_HOME:?Missing Android SDK}"
tools="$ANDROID_HOME/build-tools/35.0.0"
unsigned=app/build/outputs/apk/release/app-release-unsigned.apk
bundle=app/build/outputs/bundle/release/app-release.aab
test -s "$unsigned" && test -s "$bundle" || { echo 'Build APK and AAB first.' >&2; exit 1; }

tmp="$(mktemp -d "${RUNNER_TEMP:-/tmp}/miqas-sign.XXXXXXXX")"
trap 'rm -rf -- "$tmp"' EXIT
store="$tmp/store"
if ! printf '%s' "$ANDROID_KEYSTORE_BASE64" | tr -d '[:space:]' | base64 --decode > "$store"; then
    echo 'Invalid Base64 in ANDROID_KEYSTORE_BASE64.' >&2
    exit 1
fi
unset ANDROID_KEYSTORE_BASE64
alias_name="$(java ci/SelectKey.java "$store")"
version="$("$tools/aapt2" dump badging "$unsigned" | sed -n "s/^package: .*versionName='\([^']*\)'.*/\1/p")"
[[ "$version" =~ ^[0-9]+(\.[0-9]+){2}$ ]] || { echo 'Unexpected version name.' >&2; exit 1; }
name="GPC-StoreFit-Image-Resizer-$version"

"$tools/apksigner" sign --ks "$store" --ks-key-alias "$alias_name" \
    --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD \
    --v4-signing-enabled false --out "$tmp/$name.apk" "$unsigned"
jarsigner -keystore "$store" -storepass:env ANDROID_KEYSTORE_PASSWORD \
    -keypass:env ANDROID_KEY_PASSWORD -signedjar "$tmp/$name.aab" "$bundle" "$alias_name" >/dev/null
unset ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_PASSWORD ANDROID_KEY_ALIAS alias_name
"$tools/zipalign" -c 4 "$tmp/$name.apk"
"$tools/apksigner" verify --print-certs "$tmp/$name.apk" > "$tmp/check"
jarsigner -J-Duser.language=en -verify "$tmp/$name.aab" > "$tmp/bundle-check"
grep -q 'jar verified\.' "$tmp/bundle-check"
sed -n '/certificate SHA-256 digest:/p' "$tmp/check"

out=app/build/signed
mkdir -p "$out"
cp "$tmp/$name.apk" "$tmp/$name.aab" "$out/"
(cd "$out" && sha256sum "$name.apk" "$name.aab" > SHA256SUMS && sha256sum -c SHA256SUMS)
