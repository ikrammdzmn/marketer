# Analisis Creative TikTok Seller Center — Dr Samhan

Analisis ini menggabungkan metrik jualan daripada Seller Center dengan semakan kandungan dalam player video. Skopnya ialah kedai **Dr Samhan**, creator **`@dr.samhan`**.

## 1. Pilih video berdasarkan prestasi

1. Buka **Analytics → LIVE & video analytics → Video → Details**.
2. Di **Affiliate accounts**, pilih creator tepat `@dr.samhan`.
3. Gunakan 30 hari kalendar yang lengkap. Julat ini merujuk kepada tempoh prestasi, jadi video lama masih layak jika menjana jualan dalam tempoh itu.
4. Susun mengikut **Video-attributed GMV**. Untuk semakan mendalam, mulakan dengan video teratas atau ambil 10 video teratas dan kira sumbangan shortlist kepada keseluruhan GMV dan pesanan.
5. Gunakan angka eksport apabila pengiraan memerlukan ketepatan melebihi angka paparan seperti `4.15K`.

| Soalan | Metrik |
|---|---|
| Video mana menyumbang jualan terbanyak? | Video-attributed GMV dan pesanan SKU |
| Berapa ramai melihat dan menekan produk? | Views, product impressions dan product clicks |
| Berapa kerap tontonan menghasilkan klik produk? | CTR video = klik produk ÷ views × 100% |
| Berapa kerap klik menghasilkan pesanan SKU? | CTOR = pesanan SKU ÷ klik produk × 100%. Sertakan bilangan klik dan pesanan. |
| Berapa banyak GMV bagi capaian yang setara? | GPM = Video-attributed GMV ÷ views × 1,000 |
| Berapa ramai menonton hingga tamat? | Video Finish Rate, apabila tersedia |
| Adakah penggunaan iklan relevan? | Penanda **Used in ads** sebagai konteks |

## 2. Semak kandungan mengikut cap masa

Semakan visual dan sari kata boleh dibuat terus dalam player Seller Center apabila sesi masih aktif. Lompat ke beberapa cap masa dan tambah sampel jika teks atau shot bertukar dengan cepat. Rekodkan dapatan dalam format berikut:

| Bahagian | Perkara yang disemak |
|---|---|
| Hook | Apa yang muncul pada 0–3 saat, soalan atau masalah pembeli, dan bila produk mula kelihatan |
| Isi dan penyampaian | Bila jawapan dan mesej utama sampai, dengan peranan sari kata, close-up, gerak tangan dan perubahan shot |
| Bukti | Demonstrasi, label atau rakaman skrin yang boleh dilihat. Catat dakwaan penyampai secara berasingan. |
| Tawaran | Harga, bundle, promosi atau hadiah yang benar-benar dipaparkan |
| CTA | Tindakan yang diminta, bila ia muncul, sokongan visual dan destinasi seperti beg kuning atau LIVE |
| Skrip | Jadual `masa / sari kata / visual / fungsi dalam skrip`. Nyatakan sumber dan sama ada audio disahkan. |

## 3. Kaitkan creative dengan prestasi jualan

**Contoh sejarah bagi 20 Oktober–18 November 2026.** Video balasan komen 15 saat berada di ranking pertama dengan RM11,055.23 GMV diatributkan, 166 pesanan SKU, 223.59K views dan CTOR 4.00% daripada kira-kira 4,150 klik produk.

- **Pemerhatian.** Soalan pembeli menjadi hook, produk kelihatan dari awal dan penyampai menunjuk ke bawah apabila sari kata “beg kuning” muncul.
- **Hipotesis.** Soalan yang spesifik, jawapan terus dan satu CTA mungkin memudahkan penonton memahami tindakan seterusnya.
- **Cadangan ujian.** Tukar angle pembuka kepada “Macam mana nak bancuh HIMCoffee?” dan tunjuk demonstrasi ringkas. Kekalkan durasi dan CTA. Bandingkan CTR video dan CTOR bersama jumlah klik dan pesanan.

Jika CTR meningkat sementara CTOR menurun, semak sama ada hook menarik penonton yang kurang bersedia membeli atau mesej tawaran kurang sepadan dengan halaman produk. Penggunaan iklan, audience, harga dan promosi boleh mempengaruhi keputusan. Untuk mengasingkan kesan creative, perlukan data tambahan atau ujian terkawal. Finish rate menunjukkan kadar tamat. Untuk mencari saat penonton keluar, perlukan retention mengikut masa. Skrip video contoh disusun daripada sari kata, dengan audio penuh belum disahkan.

## 4. Reka bentuk laporan harian untuk Excel dan Marketer HW

Cadangan jadual ialah **12:40 pagi waktu Malaysia**. Neon menyimpan rekod yang Marketer HW boleh baca. Fail Excel harian dijana daripada rekod yang sama.

| Bahagian laporan | Medan |
|---|---|
| Ranking harian | Tarikh laporan, tempoh data, creator, Video ID, ranking, GMV, pesanan SKU, views, klik, CTR, CTOR, GPM dan sumber metrik |
| Analisis creative | Video ID, cap masa, sari kata, visual, hook, isi, bukti, tawaran, CTA, hipotesis dan cadangan ujian |
| Status data | Tarikh metrik lengkap terakhir, sumber video dan tahap pengesahan visual, sari kata dan audio |

- Semak tarikh data terkini sebelum menghasilkan ranking. Dokumentasi repo merekodkan sync bermula pada 12:30 pagi dengan had 25 minit. Pada 12:40 pagi, sync mungkin masih berjalan atau TikTok mungkin belum menyediakan data hari sebelumnya. Cuba semula apabila perlu dan paparkan tempoh sebenar yang dilaporkan.
- Sahkan ranking daripada sync Neon sepadan dengan Seller Center sebelum menjadikannya sumber utama.
- Jika Video ID yang sama masih berada di tempat pertama, kemas kini metrik harian dan guna semula analisis creative.
- Jika video baharu masuk shortlist dan medianya belum tersedia, terbitkan ranking dan metrik serta tandakan analisis kandungan sebagai **menunggu sumber video**.

**Status.** Semakan ranking serta visual dan sari kata dalam player sudah berjaya diuji dalam sesi Seller Center yang aktif. Untuk operasi tanpa klik, job masih memerlukan sumber media yang boleh dicapai secara automatik. Jadual harian, eksport Excel dan penulisan analisis ke Neon belum dipasang.

[Dokumentasi sync Seller Creative dalam repo Marketer HW](<C:/Users/darkv/Documents/GitHub/ikrammdzmn/marketer/2-gmvmax/gmvmax-auto/seller-sync.md>)
