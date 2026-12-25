# Wish Kawan

App phone (PWA) untuk ingat hari jadi dan perayaan kawan, klien dan keluarga. Bahasa Melayu, RM0, tiada akaun, tiada server.

- `public/` ialah app yang siap untuk dihoskan (fail statik sahaja).
- `public/core/` dan `public/sw.js` **dijana**: jangan edit. Enjin sebenar ada di `../kaibuilds-platform/modules/moments/` (Client Moments).
- Selepas apa-apa perubahan: `node tools/build.mjs` dan `node --test`.
- Buka di laptop: `Sambung-Kerja.ps1 wishkawan` (port 3155).

Had: app tidak menghantar mesej sendiri dan tiada notifikasi sendiri; peringatan datang daripada fail kalendar (.ics).
Data contact hanya dalam IndexedDB phone. Jangan masukkan fail contact atau backup ke dalam folder ini.
Tarikh perayaan 2028 perlu ditambah dalam enjin Client Moments sebelum Oktober 2027 (senarai rasmi JPM).

Kemas kini laman: build, uji, commit, `git push`, kemudian `git subtree push --prefix public origin gh-pages`.
