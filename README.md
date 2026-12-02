# SmartTrace IT Guidance — Aplikasi Pelaporan, Tracing Masalah & Helpdesk Eskalasi IT

Aplikasi web interaktif untuk pelaporan tiket kendala komputer & jaringan, penelusuran (*tracing*) otomatis sumber masalah (**Network**, **Hardware**, atau **Software**), panduan perbaikan mandiri, serta sistem **Eskalasi & Diskusi Tindak Lanjut dengan Tim IT**.

## Fitur Utama

1. **Multi-Role Login (User Pelapor & IT/Admin)**
   - **Akun User (`user`):** Hanya dapat melihat tiket yang dibuat oleh akunnya sendiri, mengikuti panduan perbaikan mandiri, melakukan eskalasi ke IT, serta menerima notifikasi dan membalas pesan Teknisi IT.
   - **Akun IT/Admin (`it_admin`):** Dapat memantau **seluruh tiket** lintas divisi, menerima **notifikasi eskalasi** secara *real-time*, menggunakan *template* respons cepat, membalas keluhan pelapor, dan memperbarui status penanganan tiket.
   - Dilengkapi tombol **1-Klik Masuk Akun Demo** dan pendaftaran akun User baru.

2. **Tracing Masalah Multi-Lapisan & Pemindaian Perangkat Langsung (*Live Probe*)**
   - Mengidentifikasi bagian masalah (**Network**, **Hardware**, atau **Software**) beserta tingkat keyakinan (*Confidence*) dan skor distribusi.
   - Mendukung pemindaian telemetri nyata perangkat lokal (Network Adapter, DNS, Ping `8.8.8.8`, CPU, RAM, kapasitas Drive `C:`, dan Uptime OS).

3. **Alur Eskalasi ke IT, Notifikasi & Percakapan Dua Arah**
   - Tombol eskalasi ramah pengguna saat panduan mandiri belum menyelesaikan kendala.
   - Lonceng notifikasi (`🔔`) dengan indikator pesan belum dibaca yang langsung mengarahkan ke tiket terkait.
   - Ruang percakapan (*chat thread*) antara Pelapor dan Teknisi IT di setiap tiket.

## Akun Demo Bawaan

| Peran | Username | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **IT / Admin** | `admin` | `admin123` | Melihat semua tiket, notifikasi eskalasi & balas tiket |
| **User Pelapor** | `budi` | `user123` | Hanya melihat tiket milik Budi Santoso |
| **User Pelapor** | `siti` | `user123` | Hanya melihat tiket milik Siti Rahmawati (contoh tiket eskalasi) |
| **User Pelapor** | `andi` | `user123` | Hanya melihat tiket milik Andi Pratama |

## Cara Menjalankan Aplikasi

```powershell
npm install
npm start
```

Buka browser ke: `http://localhost:3000`

---

## Riwayat Pembaruan (Update Summary & Description)

### v2.0 — Multi-Role Authentication, IT Escalation Workflow & UX Upgrade
**Ringkasan (Recap Summary):**
Pembaruan ini menambahkan sistem autentikasi berbasis peran (**User Pelapor** vs **IT/Admin**), isolasi privasi tiket per pengguna, alur eskalasi berlanjut ke tim IT beserta sistem notifikasi *real-time*, fitur diskusi/balasan dua arah (*reply thread*), serta penyempurnaan antarmuka (*UI/UX*) agar lebih ramah pengguna.

**Deskripsi Detail Pembaruan (Update Description):**
- **Autentikasi Multi-Peran (`src/authStore.js`):** Menambahkan fitur Login, Registrasi User Baru, token sesi terenkripsi (HMAC-SHA256), serta kartu akses cepat 1-klik untuk akun demo User dan IT/Admin.
- **Kontrol Hak Akses Tiket (`src/ticketStore.js`, `server.js`):** Membatasi akun `user` agar hanya dapat melihat dan mengelola tiket miliknya sendiri, sedangkan akun `it_admin` memiliki visibilitas penuh terhadap seluruh tiket lintas divisi.
- **Alur Eskalasi & Notifikasi IT:** Menambahkan tombol & modal eskalasi ke Teknisi IT yang secara otomatis mengirimkan notifikasi prioritas ke lonceng notifikasi (`🔔`) akun IT/Admin.
- **Ruang Diskusi & Balasan Tiket (*Two-Way Reply*):** Menyediakan kolom percakapan antara Teknisi IT dan Pelapor pada halaman detail tiket, dilengkapi *template* respons cepat untuk IT, perubahan status penanganan (`Sedang Ditangani IT` / `Selesai`), serta notifikasi balasan otomatis ke sisi User.
- **Peningkatan Kemudahan Penggunaan (*User-Friendly UI/UX*):** Menambahkan indikator tahapan penyelesaian tiket (*4-step lifecycle stepper*), *banner* sambutan kontekstual sesuai peran, *quick filter pills*, dan pengisian otomatis profil pelapor.
