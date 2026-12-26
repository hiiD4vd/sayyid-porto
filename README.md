# Portofolio Sayyid Faatihatul Ihsan

Web portofolio Teknik Sipil dengan adegan 3D: perkenalan di dinding kertas,
maket proyek di atas meja, sertifikasi, dan surat terbuka.

Dibuat dengan React, TypeScript, Vite, Three.js, GSAP, dan Theatre.js.

## Menjalankan

```sh
npm ci
npm run dev
```

Buka http://127.0.0.1:8080. Untuk versi produksi, jalankan `npm run build`
lalu `npm run preview`.

## Mengubah isi

| Isi                                        | File                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Data diri di dinding                       | `src/content/profile.ts`                                                                  |
| Tanya jawab                                | `src/content/faq.ts`                                                                      |
| Detail proyek                              | `src/components/DemoContent.tsx`                                                          |
| Sertifikasi, surat terbuka, navbar, footer | `PricingSection`, `OpenLetterSection`, `SiteNavigation`, `SiteFooter` di `src/components` |
| Foto di dinding                            | `public/images/proyek`                                                                    |
| Bentuk maket                               | `src/engine/objects/projectModels.js`                                                     |

## Susunan folder

- `src/components`: bagian-bagian halaman.
- `src/motion`: animasi saat scroll dan interaksi.
- `src/engine`: adegan 3D, material, dan shader.
- `public`: font, gambar, model, dan tekstur.
- `tools`: pemeriksaan dan pengolah model karakter.

## Pemeriksaan

```sh
npm run check
```

Perintah ini memeriksa kode, membuat build, lalu membuka web di ukuran desktop
dan HP untuk memastikan tidak ada error atau file yang hilang. Google Chrome harus
terpasang.

## Menerbitkan

Hasil `npm run build` ada di folder `dist` dan bisa dipasang di hosting statis
mana pun. Web harus berada di alamat utama domain, bukan di subfolder.
