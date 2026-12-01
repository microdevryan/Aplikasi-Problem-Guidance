# SmartTrace IT Guidance — Aplikasi Pelaporan, Tracing & Solusi Masalah Komputer dan Jaringan

Aplikasi berbasis web untuk membantu pengguna melaporkan kendala IT melalui tiket, melakukan penelusuran (*tracing*) otomatis apakah sumber masalah berada pada **Network (Jaringan)**, **Hardware (Perangkat Keras)**, atau **Software (Perangkat Lunak)**, serta menyajikan **Laporan Temuan** dan **Petunjuk Penyelesaian Masalah** langkah demi langkah.

## Fitur Utama

1. **Pelaporan Tiket Masalah (`Buat Tiket Masalah`)**
   - Formulir pelaporan lengkap (Nama Pelapor, Divisi, Perangkat, Tingkat Urgensi, Deskripsi Keluhan, Tag Gejala Cepat, dan Pertanyaan Penelusuran Terarah).
   - Dilengkapi contoh skenario cepat (*Preset*) untuk menguji kasus Network, Hardware, dan Software.
2. **Mesin Tracing Multi-Lapisan & Pemindaian Perangkat Langsung (*Live Probe*)**
   - Menganalisis gejala keluhan sekaligus memindai kondisi perangkat nyata secara *real-time* (Network Adapter, Resolusi DNS, Ping 8.8.8.8, beban CPU & RAM, kapasitas Drive C:, dan Uptime OS).
   - Menghasilkan klasifikasi bagian masalah (**Network**, **Hardware**, atau **Software**) beserta skor keyakinan (*Confidence Score*) dan persentase distribusi tiap domain.
3. **Laporan Temuan & Petunjuk Penyelesaian Interaktif**
   - Menampilkan riwayat tahapan *Trace Log* dan rincian **Laporan Temuan Diagnostik**.
   - Menyediakan **Petunjuk Mengatasi Masalah** bertahap (Dasar, Menengah, Lanjutan) dengan tombol salin perintah (*Copy Command*) untuk CMD/PowerShell, kotak centang progres perbaikan, kriteria eskalasi ke Teknisi IT, serta fitur cetak laporan (`Cetak Laporan`).
4. **Dashboard Monitoring & Riwayat Tiket**
   - Statistik ringkas total tiket berdasarkan bagian masalah dan status penyelesaian, dilengkapi pencarian dan filter kategori.

## Cara Menjalankan Aplikasi

Pastikan **Node.js** sudah terpasang, lalu jalankan perintah berikut di terminal pada folder proyek:

```powershell
npm install
npm start
```

Buka browser dan akses alamat:
`http://localhost:3000`
