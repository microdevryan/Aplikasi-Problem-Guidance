const PROFILES = {
  net_dns: {
    id: 'net_dns',
    category: 'network',
    categoryLabel: 'Jaringan (Network)',
    subComponent: 'Layanan Resolusi DNS & Konfigurasi IP',
    title: 'Kegagalan Resolusi DNS (DNS Resolution Failure)',
    severity: 'Sedang',
    keywords: [
      { term: 'dns', weight: 28 },
      { term: 'nxdomain', weight: 32 },
      { term: 'tidak bisa buka web', weight: 22 },
      { term: 'tidak bisa akses website', weight: 22 },
      { term: 'situs tidak dapat dijangkau', weight: 25 },
      { term: 'site can\'t be reached', weight: 25 },
      { term: 'browsing gagal', weight: 18 },
      { term: 'whatsapp jalan tapi browser', weight: 26 },
      { term: 'ping ip bisa', weight: 26 },
      { term: 'domain', weight: 14 }
    ],
    rootCauseTemplate:
      'Hasil penelusuran menunjukkan koneksi fisik jaringan aktif, namun komputer gagal menerjemahkan nama domain situs ke alamat IP (masalah DNS Cache atau server DNS ISP tidak merespons).',
    guidanceSteps: [
      {
        title: 'Bersihkan Cache DNS Lokal (Flush DNS)',
        level: 'Dasar',
        instruction:
          'Buka Command Prompt (CMD) sebagai Administrator, lalu jalankan perintah pembersihan cache DNS agar entri domain yang kedaluwarsa dihapus.',
        command: 'ipconfig /flushdns',
        expectedOutcome: 'Muncul pesan "Successfully flushed the DNS Resolver Cache".'
      },
      {
        title: 'Perbarui Alamat IP dari DHCP Router',
        level: 'Dasar',
        instruction:
          'Lepas dan minta ulang konfigurasi IP serta DNS dari router jaringan menggunakan perintah berikut secara berurutan di CMD.',
        command: 'ipconfig /release && ipconfig /renew',
        expectedOutcome: 'Komputer mendapatkan alamat IPv4 dan Default Gateway baru yang valid.'
      },
      {
        title: 'Ganti DNS ke Public DNS (Google / Cloudflare)',
        level: 'Menengah',
        instruction:
          'Buka Settings > Network & Internet > ubah pengaturan DNS pada adapter aktif menjadi Manual IPv4: Preferred DNS = 8.8.8.8 dan Alternate DNS = 1.1.1.1.',
        command: 'ncpa.cpl',
        expectedOutcome: 'Browser dapat membuka kembali situs web tanpa pesan DNS_PROBE_FINISHED_NXDOMAIN.'
      },
      {
        title: 'Reset Winsock Catalog jika Masalah Berlanjut',
        level: 'Lanjutan',
        instruction:
          'Jika browser tetap gagal mengakses internet sementara perangkat lain normal, reset soket jaringan Windows lalu restart komputer.',
        command: 'netsh winsock reset',
        expectedOutcome: 'Konfigurasi soket jaringan kembali ke pengaturan awal yang bersih setelah restart.'
      }
    ],
    preventionTips: [
      'Gunakan server DNS cadangan (seperti 8.8.8.8 atau 1.1.1.1) pada pengaturan router atau adapter.',
      'Hindari penggunaan ekstensi VPN/Proxy gratis yang sering mengubah pengaturan proxy sistem tanpa izin.'
    ],
    escalationCriteria:
      'Eskalasi ke tim Network/IT jika seluruh komputer dalam satu ruangan mengalami kegagalan akses domain internal perusahaan.'
  },

  net_adapter_cable: {
    id: 'net_adapter_cable',
    category: 'network',
    categoryLabel: 'Jaringan (Network)',
    subComponent: 'Adapter Jaringan Fisik (LAN / Wi-Fi) & Pengkabelan',
    title: 'Terputusnya Koneksi Fisik LAN / Adapter Wi-Fi',
    severity: 'Tinggi',
    keywords: [
      { term: 'kabel lan', weight: 28 },
      { term: 'silang merah', weight: 28 },
      { term: 'ikon bola dunia', weight: 22 },
      { term: 'wifi tidak terdeteksi', weight: 28 },
      { term: 'wifi hilang', weight: 24 },
      { term: 'unplugged', weight: 28 },
      { term: 'network cable unplugged', weight: 32 },
      { term: '169.254', weight: 30 },
      { term: 'tidak ada jaringan', weight: 20 },
      { term: 'port lan', weight: 25 },
      { term: 'rj45', weight: 26 },
      { term: 'ssid tidak muncul', weight: 26 }
    ],
    rootCauseTemplate:
      'Masalah terdeteksi pada lapisan fisik/data-link jaringan: komputer tidak mendeteksi sinyal dari kabel Ethernet (RJ45) atau modul penerima Wi-Fi sedang nonaktif/bermasalah.',
    guidanceSteps: [
      {
        title: 'Periksa Mode Pesawat, Saklar Wi-Fi, dan Kabel Fisik',
        level: 'Dasar',
        instruction:
          'Pastikan Airplane Mode dalam keadaan OFF. Jika memakai kabel LAN, cabut dan pasang kembali konektor RJ45 hingga terdengar bunyi "klik" dan pastikan lampu LED indikator pada port LAN menyala berkedip.',
        command: null,
        expectedOutcome: 'Lampu indikator port LAN menyala hijau/oranye atau daftar SSID Wi-Fi kembali muncul.'
      },
      {
        title: 'Aktifkan Ulang Network Adapter di Windows',
        level: 'Dasar',
        instruction:
          'Buka jendela Network Connections, klik kanan pada adapter "Ethernet" atau "Wi-Fi" yang berwarna abu-abu (Disabled), lalu pilih "Enable" (atau Disable lalu Enable kembali).',
        command: 'ncpa.cpl',
        expectedOutcome: 'Status adapter berubah dari Disabled/Unplugged menjadi Connected / Identifying.'
      },
      {
        title: 'Cek Status IP Apakah Mengalami APIPA (169.254.x.x)',
        level: 'Menengah',
        instruction:
          'Periksa detail konfigurasi IP pada CMD. Jika IP diawali 169.254.x.x, berarti kabel tersambung ke switch tetapi tidak terhubung ke DHCP Server/Router.',
        command: 'ipconfig /all',
        expectedOutcome: 'Teridentifikasi apakah komputer sudah mendapat IP jaringan lokal (misal 192.168.x.x atau 10.x.x.x).'
      },
      {
        title: 'Uji dengan Port Switch / Kabel Cadangan',
        level: 'Menengah',
        instruction:
          'Pindahkan ujung kabel LAN ke port lain pada switch/wall-plate atau coba gunakan kabel patch cord cadangan untuk mengeliminasi kemungkinan kabel putus di dalam.',
        command: null,
        expectedOutcome: 'Koneksi jaringan langsung aktif apabila penyebabnya adalah kabel lama yang rusak.'
      }
    ],
    preventionTips: [
      'Hindari menekuk kabel LAN terlalu tajam atau menindih kabel dengan kaki meja/kursi kerja.',
      'Pastikan klip pengunci konektor RJ45 tidak patah agar tidak mudah longgar.'
    ],
    escalationCriteria:
      'Eskalasi ke Teknisi Jaringan jika lampu indikator port LAN tetap mati meski sudah mengganti kabel, atau wall-port jaringan kantor tidak aktif.'
  },

  net_gateway_isp: {
    id: 'net_gateway_isp',
    category: 'network',
    categoryLabel: 'Jaringan (Network)',
    subComponent: 'Koneksi Gateway, Router, VPN & Jalur Internet (ISP)',
    title: 'Gangguan Koneksi Internet / Gateway Timeout / Latensi Tinggi',
    severity: 'Tinggi',
    keywords: [
      { term: 'no internet', weight: 30 },
      { term: 'connected without internet', weight: 32 },
      { term: 'terhubung tanpa internet', weight: 32 },
      { term: 'internet mati', weight: 28 },
      { term: 'internet lambat', weight: 26 },
      { term: 'lemot internet', weight: 24 },
      { term: 'wifi lemot', weight: 26 },
      { term: 'request timed out', weight: 30 },
      { term: 'rto', weight: 26 },
      { term: 'ping tinggi', weight: 26 },
      { term: 'packet loss', weight: 28 },
      { term: 'putus nyambung', weight: 24 },
      { term: 'router', weight: 22 },
      { term: 'modem', weight: 22 },
      { term: 'vpn', weight: 22 },
      { term: 'jaringan', weight: 16 },
      { term: 'koneksi', weight: 15 },
      { term: 'wifi', weight: 18 }
    ],
    rootCauseTemplate:
      'Komputer sudah terhubung ke jaringan lokal (Wi-Fi/LAN), namun lalu lintas data terhambat pada tingkat Gateway/Router atau jalur keluar menuju penyedia layanan internet (ISP).',
    guidanceSteps: [
      {
        title: 'Uji Koneksi ke Default Gateway (Router Lokal)',
        level: 'Dasar',
        instruction:
          'Cek alamat Default Gateway Anda, lalu lakukan tes ping untuk memastikan komunikasi antara komputer dan router tidak mengalami packet loss.',
        command: 'ipconfig | findstr /i "Gateway"',
        expectedOutcome: 'Mengetahui alamat IP Router (contoh: 192.168.1.1) untuk diuji kualitas sinyalnya.'
      },
      {
        title: 'Lakukan Traceroute untuk Melacak Titik Putus Jaringan',
        level: 'Menengah',
        instruction:
          'Jalankan perintah tracert ke server publik (8.8.8.8) untuk melihat pada hop ke-berapa paket data mulai mengalami Request Timed Out (* * *).',
        command: 'tracert -d 8.8.8.8',
        expectedOutcome: 'Jika putus di hop ke-1 berarti masalah di Router lokal; jika putus di hop ke-2 ke atas berarti gangguan pada jalur ISP.'
      },
      {
        title: 'Power-Cycle Modem & Router (Restart 30 Detik)',
        level: 'Dasar',
        instruction:
          'Jika ini jaringan rumah/ruangan kecil dan perangkat lain juga terdampak, matikan modem/router, tunggu 30 detik agar kapasitor kosong, lalu nyalakan kembali.',
        command: null,
        expectedOutcome: 'Lampu indikator PON/Internet pada modem menyala hijau stabil (tidak berkedip merah/LOS).'
      },
      {
        title: 'Matikan VPN / Proxy Sementara & Dekatkan ke Access Point',
        level: 'Menengah',
        instruction:
          'Jika menggunakan Wi-Fi, pindah lebih dekat ke Access Point (gunakan pita 5GHz bila tersedia) dan matikan aplikasi VPN sementara untuk menguji jalur langsung.',
        command: 'netsh winhttp show proxy',
        expectedOutcome: 'Latensi kembali stabil di bawah 50ms dan kecepatan unduh kembali normal.'
      }
    ],
    preventionTips: [
      'Tempatkan router Wi-Fi di posisi terbuka dan hindari penghalang dinding tebal atau perangkat gelombang mikro.',
      'Batasi unduhan berukuran besar pada jam sibuk kerja agar bandwidth tidak penuh.'
    ],
    escalationCriteria:
      'Eskalasi ke Admin Jaringan / ISP apabila lampu indikator "LOS" pada modem berkedip merah atau seluruh pengguna di gedung mengalami "No Internet".'
  },

  net_sharing_printer: {
    id: 'net_sharing_printer',
    category: 'network',
    categoryLabel: 'Jaringan (Network)',
    subComponent: 'Protokol SMB / File Sharing & Printer Jaringan',
    title: 'Kegagalan Akses Shared Folder / Server Lokal / Network Printer',
    severity: 'Sedang',
    keywords: [
      { term: 'shared folder', weight: 30 },
      { term: 'sharing folder', weight: 30 },
      { term: 'printer jaringan', weight: 30 },
      { term: 'network printer', weight: 30 },
      { term: 'tidak bisa print', weight: 20 },
      { term: 'printer offline', weight: 22 },
      { term: 'ip conflict', weight: 28 },
      { term: 'konflik ip', weight: 28 },
      { term: 'server lokal', weight: 24 },
      { term: 'smb', weight: 28 },
      { term: '0x80070035', weight: 32 }
    ],
    rootCauseTemplate:
      'Masalah berada pada komunikasi jaringan area lokal (LAN): profil jaringan tersetel ke Public (memblokir Network Discovery), layanan Print Spooler/SMB berhenti, atau alamat IP perangkat tujuan berubah.',
    guidanceSteps: [
      {
        title: 'Pastikan Profil Jaringan disetel ke "Private Network"',
        level: 'Dasar',
        instruction:
          'Buka Settings > Network & Internet > Properties jaringan aktif, lalu ubah Network Profile dari "Public" menjadi "Private" agar fitur File & Printer Sharing diizinkan Firewall.',
        command: 'ms-settings:network-status',
        expectedOutcome: 'Komputer diizinkan menemukan perangkat lain dan shared folder di jaringan kantor.'
      },
      {
        title: 'Uji Keterjangkauan IP Server / Printer Jaringan',
        level: 'Menengah',
        instruction:
          'Pastikan komputer Anda berada di subnet IP yang sama dengan printer/server lokal dan lakukan ping ke IP perangkat tujuan.',
        command: 'arp -a',
        expectedOutcome: 'Daftar perangkat lokal dalam satu segmen jaringan terlihat aktif.'
      },
      {
        title: 'Restart Layanan Print Spooler & Workstation',
        level: 'Menengah',
        instruction:
          'Jika antrean cetak macet atau printer jaringan tampak Offline padahal menyala, muat ulang layanan Print Spooler melalui CMD Administrator.',
        command: 'net stop spooler && net start spooler',
        expectedOutcome: 'Antrean cetak yang menggantung bersih dan status printer kembali Ready/Online.'
      }
    ],
    preventionTips: [
      'Gunakan Static IP atau DHCP Reservation untuk semua printer jaringan dan server berbagi file.',
      'Simpan kredensial akses server menggunakan Windows Credential Manager agar tidak terputus setelah ganti password.'
    ],
    escalationCriteria:
      'Eskalasi ke IT Support jika muncul pesan "Access Denied" akibat hak akses (permission) akun Active Directory/Server.'
  },

  hw_power_boot: {
    id: 'hw_power_boot',
    category: 'hardware',
    categoryLabel: 'Perangkat Keras (Hardware)',
    subComponent: 'Catu Daya (PSU / Baterai) & Motherboard POST',
    title: 'Kegagalan Daya / Mati Total / Bunyi Beep BIOS (Power & POST Issue)',
    severity: 'Kritis',
    keywords: [
      { term: 'mati total', weight: 34 },
      { term: 'tidak mau menyala', weight: 32 },
      { term: 'tidak bisa nyala', weight: 32 },
      { term: 'mati sendiri', weight: 28 },
      { term: 'mati mendadak', weight: 28 },
      { term: 'bunyi beep', weight: 34 },
      { term: 'beep', weight: 26 },
      { term: 'baterai', weight: 24 },
      { term: 'charger', weight: 24 },
      { term: 'tidak mengisi', weight: 24 },
      { term: 'plugged in not charging', weight: 30 },
      { term: 'psu', weight: 30 },
      { term: 'power supply', weight: 30 },
      { term: 'bau gosong', weight: 36 },
      { term: 'konslet', weight: 32 }
    ],
    rootCauseTemplate:
      'Penelusuran mengarah kuat pada perangkat keras bagian catu daya (Power Supply Unit, adaptor charger, baterai) atau kegagalan inisialisasi komponen saat Power-On Self-Test (POST) di motherboard.',
    guidanceSteps: [
      {
        title: 'Periksa Sumber Listrik, Kabel Power, dan Indikator LED',
        level: 'Dasar',
        instruction:
          'Pastikan kabel daya terpasang rapat tanpa melalui stabilizer/terminal listrik yang rusak. Coba colokkan langsung ke stopkontak dinding lain yang terbukti menyala.',
        command: null,
        expectedOutcome: 'Lampu indikator pengisian daya (charging LED) pada laptop atau lampu motherboard menyala.'
      },
      {
        title: 'Lakukan Power Drain (Pengosongan Listrik Statis)',
        level: 'Dasar',
        instruction:
          'Cabut charger/kabel power dan semua perangkat USB eksternal. Tekan dan tahan tombol Power selama 20-30 detik penuh, pasang kembali kabel power, lalu tekan tombol Power untuk menyalakan.',
        command: null,
        expectedOutcome: 'Muatan listrik statis pada kapasitor motherboard terbuang dan perangkat dapat menyala kembali.'
      },
      {
        title: 'Identifikasi Pola Bunyi Beep BIOS (Jika Ada)',
        level: 'Menengah',
        instruction:
          'Dengarkan jumlah bunyi beep saat dinyalakan (misal: 3 beep pendek atau beep panjang berulang umumnya menandakan modul RAM longgar/kotor pada slotnya).',
        command: null,
        expectedOutcome: 'Mengetahui komponen spesifik (RAM atau kartu grafis) yang gagal melewati pemeriksaan BIOS.'
      },
      {
        title: 'Cek Laporan Kesehatan Baterai (Khusus Laptop yang Masih Menyala)',
        level: 'Menengah',
        instruction:
          'Jika laptop hanya menyala saat dicolok charger dan langsung mati saat dicabut, buat laporan kesehatan baterai untuk memeriksa kapasitas Full Charge vs Design Capacity.',
        command: 'powercfg /batteryreport',
        expectedOutcome: 'File battery-report.html terbuat untuk memastikan apakah sel baterai sudah aus dan perlu diganti.'
      }
    ],
    preventionTips: [
      'Gunakan UPS atau surge protector pada PC desktop untuk melindungi PSU dari lonjakan/mati listrik mendadak.',
      'Gunakan selalu adaptor charger orisinal sesuai spesifikasi tegangan (Volt) dan arus (Ampere) perangkat.'
    ],
    escalationCriteria:
      'SEGERA matikan dan eskalasi ke Teknisi Hardware jika tercium bau hangus, percikan listrik, baterai menggembung, atau perangkat tetap mati total setelah Power Drain.'
  },

  hw_thermal_ram: {
    id: 'hw_thermal_ram',
    category: 'hardware',
    categoryLabel: 'Perangkat Keras (Hardware)',
    subComponent: 'Sistem Pendingin (Thermal/Fan) & Modul Memori (RAM)',
    title: 'Overheating (Panas Berlebih) atau Gangguan Fisik Modul RAM',
    severity: 'Tinggi',
    keywords: [
      { term: 'panas', weight: 28 },
      { term: 'overheat', weight: 34 },
      { term: 'kipas berisik', weight: 30 },
      { term: 'kipas mati', weight: 32 },
      { term: 'fan berisik', weight: 30 },
      { term: 'memory_management', weight: 34 },
      { term: 'ram rusak', weight: 32 },
      { term: 'ram penuh', weight: 22 },
      { term: 'freeze keras', weight: 26 },
      { term: 'layar kotak-kotak', weight: 30 },
      { term: 'artefak', weight: 30 },
      { term: 'thermal', weight: 28 }
    ],
    rootCauseTemplate:
      'Masalah terlokalisasi pada perangkat keras: suhu prosesor/GPU melewati batas aman akibat sirkulasi udara terhambat/thermal paste kering, atau terdapat error baca-tulis pada keping memori RAM.',
    guidanceSteps: [
      {
        title: 'Periksa Sirkulasi Udara & Bersihkan Ventilasi Kipas',
        level: 'Dasar',
        instruction:
          'Pastikan lubang ventilasi bawah/samping laptop tidak tertutup kasur, kain, atau tumpukan debu. Gunakan permukaan meja yang keras dan rata agar udara panas dapat keluar.',
        command: null,
        expectedOutcome: 'Suhu bodi perangkat menurun dan putaran kipas tidak lagi meraung terus-menerus.'
      },
      {
        title: 'Pantau Penggunaan Memori & Proses Berat di Task Manager',
        level: 'Dasar',
        instruction:
          'Buka Task Manager (Ctrl + Shift + Esc) > tab Performance untuk melihat kapasitas RAM yang terbaca sistem dan beban CPU saat ini.',
        command: 'taskmgr',
        expectedOutcome: 'Terlihat apakah seluruh kapasitas keping RAM terbaca utuh dan beban termal terkendali.'
      },
      {
        title: 'Jalankan Windows Memory Diagnostic untuk Menguji Keping RAM',
        level: 'Menengah',
        instruction:
          'Simpan semua pekerjaan Anda, lalu jalankan alat diagnostik memori bawaan Windows untuk memindai apakah terdapat sektor rusak pada keping RAM fisik.',
        command: 'mdsched.exe',
        expectedOutcome: 'Sistem melakukan restart dan melaporkan apakah ditemukan kerusakan hardware pada modul RAM.'
      }
    ],
    preventionTips: [
      'Bersihkan debu heatsink/kipas dan ganti thermal paste secara berkala setiap 12-18 bulan.',
      'Hindari meletakkan laptop menyala di dalam tas tertutup atau di atas permukaan bantal/kasur.'
    ],
    escalationCriteria:
      'Eskalasi ke Teknisi Hardware apabila Windows Memory Diagnostic mendeteksi error hardware, kipas tidak berputar sama sekali, atau perlu penggantian thermal paste.'
  },

  hw_storage: {
    id: 'hw_storage',
    category: 'hardware',
    categoryLabel: 'Perangkat Keras (Hardware)',
    subComponent: 'Media Penyimpanan (SSD / Hard Disk Drive)',
    title: 'Kapasitas Penyimpanan Kritis atau Gejala Kerusakan Fisik Disk (SSD/HDD)',
    severity: 'Tinggi',
    keywords: [
      { term: 'harddisk', weight: 28 },
      { term: 'hdd', weight: 28 },
      { term: 'ssd', weight: 28 },
      { term: 'bunyi klik', weight: 36 },
      { term: 'bunyi kasar', weight: 30 },
      { term: 'disk 100%', weight: 30 },
      { term: 'drive c penuh', weight: 30 },
      { term: 'penyimpanan penuh', weight: 28 },
      { term: 'boot device not found', weight: 36 },
      { term: 'no bootable device', weight: 36 },
      { term: 'bad sector', weight: 34 },
      { term: 'smart error', weight: 34 }
    ],
    rootCauseTemplate:
      'Penelusuran mengidentifikasi masalah pada sektor penyimpanan (SSD/HDD): kapasitas ruang kosong sistem sudah di bawah batas aman operasi, atau terdapat degradasi kesehatan fisik (S.M.A.R.T / Bad Sector) pada drive.',
    guidanceSteps: [
      {
        title: 'Amankan (Backup) Data Penting Segera',
        level: 'Dasar',
        instruction:
          'Apabila terdengar bunyi klik pada HDD atau muncul peringatan S.M.A.R.T, segera salin dokumen penting ke penyimpanan eksternal/cloud sebelum melakukan pemindaian berat.',
        command: null,
        expectedOutcome: 'File kerja krusial terselamatkan dari risiko kegagalan drive mendadak.'
      },
      {
        title: 'Cek Status Kesehatan Fisik Disk (S.M.A.R.T Status)',
        level: 'Dasar',
        instruction:
          'Periksa status kesehatan fisik SSD/HDD menggunakan PowerShell untuk melihat apakah drive melaporkan status "Healthy" atau "Unhealthy/Warning".',
        command: 'powershell -Command "Get-PhysicalDisk | Select-Object FriendlyName,MediaType,OperationalStatus,HealthStatus"',
        expectedOutcome: 'Jika HealthStatus menunjukkan Warning/Unhealthy, drive fisik wajib segera diganti.'
      },
      {
        title: 'Bersihkan File Sementara jika Drive C: Penuh',
        level: 'Dasar',
        instruction:
          'Jika masalah disebabkan oleh Drive C: yang berwarna merah (sisa ruang < 10%), jalankan Disk Cleanup untuk menghapus file sementara dan cache update lama.',
        command: 'cleanmgr /d C',
        expectedOutcome: 'Ruang kosong Drive C: bertambah sehingga sistem operasi memiliki ruang virtual memory (pagefile) yang cukup.'
      },
      {
        title: 'Periksa Kesalahan Sistem File pada Disk',
        level: 'Menengah',
        instruction:
          'Jika status fisik disk masih Healthy namun sering error saat membaca file, jalankan pemeriksaan struktur file non-destruktif.',
        command: 'chkdsk C: /scan',
        expectedOutcome: 'Sistem melaporkan apakah ada kerusakan indeks file yang dapat diperbaiki.'
      }
    ],
    preventionTips: [
      'Sisakan minimal 15% ruang kosong pada SSD agar kinerja baca-tulis dan umur sel memori tetap optimal.',
      'Hindari guncangan keras pada laptop yang masih menggunakan Hard Disk mekanis (HDD) saat sedang menyala.'
    ],
    escalationCriteria:
      'Eskalasi segera ke Teknisi Hardware untuk penggantian SSD baru jika muncul "Boot Device Not Found", bunyi mekanis klik berulang, atau HealthStatus "Unhealthy".'
  },

  hw_peripheral: {
    id: 'hw_peripheral',
    category: 'hardware',
    categoryLabel: 'Perangkat Keras (Hardware)',
    subComponent: 'Periferal Eksternal (Monitor, Keyboard, Mouse, Port USB)',
    title: 'Gangguan Perangkat Input/Output Fisik (Layar, Keyboard, Mouse, USB)',
    severity: 'Sedang',
    keywords: [
      { term: 'monitor', weight: 26 },
      { term: 'no signal', weight: 32 },
      { term: 'layar gelap', weight: 28 },
      { term: 'layar bergaris', weight: 34 },
      { term: 'layar kedip', weight: 28 },
      { term: 'keyboard', weight: 28 },
      { term: 'tombol macet', weight: 32 },
      { term: 'ketik sendiri', weight: 30 },
      { term: 'mouse mati', weight: 28 },
      { term: 'kursor tidak bergerak', weight: 26 },
      { term: 'port usb', weight: 28 },
      { term: 'usb device not recognized', weight: 30 },
      { term: 'kabel hdmi', weight: 28 },
      { term: 'kabel vga', weight: 28 }
    ],
    rootCauseTemplate:
      'Masalah terdeteksi pada perangkat keras periferal atau konektor antarmuka fisik (kabel sinyal video HDMI/VGA, port USB, panel layar LCD, atau saklar mekanis keyboard/mouse).',
    guidanceSteps: [
      {
        title: 'Periksa Koneksi Kabel Fisik & Pindahkan ke Port Lain',
        level: 'Dasar',
        instruction:
          'Cabut konektor USB atau kabel video (HDMI/DisplayPort/VGA), bersihkan dari debu, lalu colokkan ke port USB lain (utamakan port belakang motherboard pada PC desktop).',
        command: null,
        expectedOutcome: 'Perangkat kembali terdeteksi atau sinyal gambar kembali tampil di monitor.'
      },
      {
        title: 'Uji Silang (Cross-Test) dengan Perangkat Lain',
        level: 'Dasar',
        instruction:
          'Untuk layar laptop bergaris, coba hubungkan ke monitor eksternal via HDMI. Untuk mouse/keyboard bermasalah, coba colokkan ke komputer lain untuk memastikan apakah kerusakannya pada unit periferal.',
        command: null,
        expectedOutcome: 'Jika monitor eksternal tampil normal sementara layar laptop bergaris, berarti kerusakan pasti pada panel/kabel fleksibel LCD laptop.'
      },
      {
        title: 'Periksa Status Deteksi Perangkat di Device Manager',
        level: 'Menengah',
        instruction:
          'Buka Device Manager dan periksa bagian Universal Serial Bus controllers, Keyboards, Mice, atau Monitors apakah ada tanda seru kuning ("Unknown USB Device").',
        command: 'devmgmt.msc',
        expectedOutcome: 'Memastikan apakah kontroler port masih mengenali perangkat keras yang dicolokkan.'
      }
    ],
    preventionTips: [
      'Hindari menarik paksa kabel HDMI/USB dari bagian kabelnya; selalu pegang kepala konektornya.',
      'Jauhkan cairan minuman dari area keyboard laptop karena tumpahan kecil dapat merusak jalur matriks tombol.'
    ],
    escalationCriteria:
      'Eskalasi ke unit Asset/Hardware IT untuk penggantian unit keyboard/mouse baru atau perbaikan panel LCD apabila layar bergaris fisik.'
  },

  sw_os_bsod: {
    id: 'sw_os_bsod',
    category: 'software',
    categoryLabel: 'Perangkat Lunak (Software)',
    subComponent: 'Sistem Operasi Windows & Integritas File Sistem',
    title: 'Kerusakan File Sistem Operasi / Blue Screen (BSOD) / Bootloop',
    severity: 'Tinggi',
    keywords: [
      { term: 'blue screen', weight: 32 },
      { term: 'bsod', weight: 34 },
      { term: 'layar biru', weight: 32 },
      { term: 'bootloop', weight: 34 },
      { term: 'automatic repair', weight: 34 },
      { term: 'gagal masuk windows', weight: 32 },
      { term: 'windows corrupt', weight: 32 },
      { term: 'critical_process_died', weight: 34 },
      { term: 'system_service_exception', weight: 34 },
      { term: 'explorer.exe', weight: 28 },
      { term: 'taskbar tidak bisa diklik', weight: 28 },
      { term: 'restart terus', weight: 26 }
    ],
    rootCauseTemplate:
      'Hasil analisis menunjukkan gangguan pada lapisan perangkat lunak Sistem Operasi: terdapat file inti Windows (System Files/Registry) yang korup atau konflik layanan sistem tingkat kernel.',
    guidanceSteps: [
      {
        title: 'Pindai dan Perbaiki File Sistem Windows dengan SFC',
        level: 'Dasar',
        instruction:
          'Buka Command Prompt (Run as Administrator) dan jalankan System File Checker untuk memverifikasi serta mengganti otomatis file sistem Windows yang rusak.',
        command: 'sfc /scannow',
        expectedOutcome: 'Muncul konfirmasi "Windows Resource Protection found corrupt files and successfully repaired them" atau tidak ditemukan pelanggaran integritas.'
      },
      {
        title: 'Perbaiki Image Komponen Windows dengan DISM',
        level: 'Menengah',
        instruction:
          'Apabila SFC melaporkan ada file yang belum bisa diperbaiki, jalankan utilitas DISM di CMD Administrator untuk memulihkan komponen image sistem operasi.',
        command: 'DISM /Online /Cleanup-Image /RestoreHealth',
        expectedOutcome: 'Proses mencapai 100.0% dengan pesan "The restore operation completed successfully".'
      },
      {
        title: 'Periksa Riwayat Penyebab Crash di Reliability Monitor',
        level: 'Menengah',
        instruction:
          'Buka Reliability Monitor bawaan Windows untuk melihat grafik tanda silang merah (Critical Events) dan mengetahui modul/driver apa yang memicu Blue Screen terakhir.',
        command: 'perfmon /rel',
        expectedOutcome: 'Ditemukan nama modul atau kode Stop Code spesifik penyebab sistem crash.'
      },
      {
        title: 'Gunakan Safe Mode / System Restore jika Gagal Masuk Desktop',
        level: 'Lanjutan',
        instruction:
          'Jika terjebak di layar awal, masuk ke Windows Recovery Environment (Troubleshoot > Advanced Options > System Restore) untuk mengembalikan sistem ke titik sehat sebelumnya.',
        command: 'rstrui.exe',
        expectedOutcome: 'Konfigurasi sistem operasi pulih ke kondisi sebelum error muncul tanpa menghapus dokumen pribadi.'
      }
    ],
    preventionTips: [
      'Jangan mematikan paksa komputer (tahan tombol power) ketika Windows sedang menjalankan proses "Updating your system".',
      'Aktifkan fitur System Protection (Restore Point) pada Drive C:.'
    ],
    escalationCriteria:
      'Eskalasi ke Teknisi IT untuk instalasi ulang / recovery OS apabila sistem terus terjebak di Automatic Repair meski sudah menjalankan System Restore.'
  },

  sw_app_crash: {
    id: 'sw_app_crash',
    category: 'software',
    categoryLabel: 'Perangkat Lunak (Software)',
    subComponent: 'Aplikasi Pengguna, Library Runtime (.NET/VC++) & Lisensi',
    title: 'Aplikasi Error, Force Close, Not Responding, atau Gagal Dibuka',
    severity: 'Sedang',
    keywords: [
      { term: 'force close', weight: 34 },
      { term: 'keluar sendiri', weight: 30 },
      { term: 'not responding', weight: 32 },
      { term: 'aplikasi error', weight: 32 },
      { term: 'tidak bisa dibuka', weight: 26 },
      { term: 'gagal install', weight: 30 },
      { term: '.dll', weight: 32 },
      { term: '0xc0000', weight: 32 },
      { term: 'office', weight: 22 },
      { term: 'excel', weight: 22 },
      { term: 'word', weight: 20 },
      { term: 'software', weight: 24 },
      { term: 'program', weight: 22 },
      { term: 'crash', weight: 26 },
      { term: 'hang saat buka', weight: 26 }
    ],
    rootCauseTemplate:
      'Masalah terisolasi pada lapisan perangkat lunak aplikasi: cache/profil konfigurasi aplikasi mengalami korupsi, versi aplikasi tidak kompatibel, atau komponen pustaka pendukung (.DLL / Visual C++) hilang.',
    guidanceSteps: [
      {
        title: 'Tutup Proses Aplikasi yang Menggantung via Task Manager',
        level: 'Dasar',
        instruction:
          'Buka Task Manager (Ctrl + Shift + Esc), cari nama aplikasi yang berstatus "Not Responding" atau berjalan tersembunyi di latar belakang, klik kanan lalu pilih "End task", kemudian buka kembali.',
        command: 'taskmgr',
        expectedOutcome: 'Sesi aplikasi yang terkunci tertutup penuh dan aplikasi dapat dijalankan ulang.'
      },
      {
        title: 'Jalankan fitur "Repair / Reset" Aplikasi di Pengaturan Windows',
        level: 'Dasar',
        instruction:
          'Buka Settings > Apps > Installed Apps, pilih aplikasi yang bermasalah (misalnya Microsoft Office atau aplikasi kerja), klik Modify / Advanced Options, lalu pilih "Quick Repair" atau "Repair".',
        command: 'ms-settings:appsfeatures',
        expectedOutcome: 'File instalasi dan registri aplikasi yang rusak diperbaiki otomatis tanpa kehilangan lisensi.'
      },
      {
        title: 'Bersihkan Folder File Sementara (%TEMP%)',
        level: 'Dasar',
        instruction:
          'File cache sementara yang menumpuk atau terkunci sering menyebabkan aplikasi gagal memuat dokumen. Buka folder Temp dan hapus file sementara yang tidak terpakai.',
        command: 'explorer %temp%',
        expectedOutcome: 'Konflik file lock sementara pada aplikasi bersih.'
      },
      {
        title: 'Cek Log Error Aplikasi di Event Viewer',
        level: 'Menengah',
        instruction:
          'Jika muncul pesan kode error (seperti missing .dll atau 0xc000007b), cek Windows Logs > Application di Event Viewer atau pasang ulang paket Microsoft Visual C++ Redistributable.',
        command: 'eventvwr.msc',
        expectedOutcome: 'Teridentifikasi library pendukung yang perlu diperbarui atau diinstal ulang.'
      }
    ],
    preventionTips: [
      'Perbarui aplikasi kerja dan browser secara berkala melalui sumber resmi perusahaan.',
      'Simpan pekerjaan secara berkala (aktifkan AutoSave) dan hindari membuka file berukuran sangat besar langsung dari flashdisk.'
    ],
    escalationCriteria:
      'Eskalasi ke Helpdesk IT apabila aplikasi membutuhkan hak akses Administrator untuk instalasi ulang atau memerlukan aktivasi ulang lisensi korporat.'
  },

  sw_driver_update: {
    id: 'sw_driver_update',
    category: 'software',
    categoryLabel: 'Perangkat Lunak (Software)',
    subComponent: 'Driver Perangkat & Pembaruan Sistem (Windows Update)',
    title: 'Konflik / Hilangnya Driver Perangkat Pasca Pembaruan Sistem',
    severity: 'Sedang',
    keywords: [
      { term: 'driver', weight: 34 },
      { term: 'setelah update', weight: 30 },
      { term: 'windows update', weight: 28 },
      { term: 'suara hilang', weight: 28 },
      { term: 'audio tidak bunyi', weight: 28 },
      { term: 'kamera tidak terdeteksi', weight: 26 },
      { term: 'bluetooth hilang', weight: 28 },
      { term: 'resolusi layar berubah', weight: 30 },
      { term: 'tanda seru kuning', weight: 32 },
      { term: 'device manager', weight: 26 }
    ],
    rootCauseTemplate:
      'Perangkat keras sebenarnya masih berfungsi, namun perangkat lunak pengendali (Driver) di dalam sistem operasi mengalami ketidakcocokan versi, terhapus, atau gagal dimuat setelah pembaruan.',
    guidanceSteps: [
      {
        title: 'Periksa Komponen Bertanda Seru Kuning di Device Manager',
        level: 'Dasar',
        instruction:
          'Buka Device Manager, cari kategori perangkat yang bermasalah (Audio, Display adapters, Camera, atau Bluetooth). Jika ada ikon segitiga kuning, klik kanan > "Update driver" > "Search automatically".',
        command: 'devmgmt.msc',
        expectedOutcome: 'Windows memuat ulang driver yang sesuai dan tanda peringatan kuning hilang.'
      },
      {
        title: 'Gunakan Fitur "Roll Back Driver" jika Masalah Muncul Setelah Update',
        level: 'Menengah',
        instruction:
          'Klik kanan perangkat terkait di Device Manager > Properties > tab Driver. Jika tombol "Roll Back Driver" aktif, klik untuk mengembalikan ke versi driver sebelumnya yang stabil.',
        command: 'devmgmt.msc',
        expectedOutcome: 'Fungsi audio/grafis/kamera kembali normal seperti sebelum update.'
      },
      {
        title: 'Cek "Optional Driver Updates" di Windows Update',
        level: 'Menengah',
        instruction:
          'Buka Settings > Windows Update > Advanced Options > Optional Updates, lalu pasang driver resmi dari pabrikan laptop/PC yang tersedia di sana dan lakukan Restart.',
        command: 'ms-settings:windowsupdate-optionalupdates',
        expectedOutcome: 'Driver OEM resmi terpasang menggantikan driver generik yang bermasalah.'
      }
    ],
    preventionTips: [
      'Unduh driver hanya melalui Windows Update resmi atau situs dukungan resmi merek laptop/motherboard (hindari aplikasi driver-booster pihak ketiga).',
      'Lakukan Restart penuh (bukan Shut Down biasa yang memakai Fast Startup) setelah memasang pembaruan driver.'
    ],
    escalationCriteria:
      'Eskalasi ke Teknisi IT jika perangkat sama sekali tidak terdaftar di Device Manager bahkan setelah klik "Scan for hardware changes" (indikasi modul hardware lepas/rusak).'
  },

  sw_malware_slow: {
    id: 'sw_malware_slow',
    category: 'software',
    categoryLabel: 'Perangkat Lunak (Software)',
    subComponent: 'Keamanan Sistem (Antivirus/Malware) & Optimasi Startup',
    title: 'Penurunan Performa Sistem Akibat Beban Aplikasi Latar / Indikasi Malware',
    severity: 'Sedang',
    keywords: [
      { term: 'virus', weight: 34 },
      { term: 'malware', weight: 34 },
      { term: 'ransomware', weight: 36 },
      { term: 'iklan muncul sendiri', weight: 34 },
      { term: 'pop up', weight: 28 },
      { term: 'popup', weight: 28 },
      { term: 'komputer lambat', weight: 26 },
      { term: 'laptop lemot', weight: 26 },
      { term: 'sangat lambat', weight: 24 },
      { term: 'lemot', weight: 20 },
      { term: 'lambat', weight: 18 },
      { term: 'startup lama', weight: 28 },
      { term: 'loading lama', weight: 24 },
      { term: 'cpu 100%', weight: 26 }
    ],
    rootCauseTemplate:
      'Penelusuran menunjukkan perlambatan disebabkan oleh sisi perangkat lunak: terlalu banyak program berjalan otomatis saat Startup, uptime sistem terlalu lama tanpa restart, atau adanya aktivitas adware/malware di latar belakang.',
    guidanceSteps: [
      {
        title: 'Lakukan Restart Sistem & Matikan Aplikasi Startup yang Tidak Perlu',
        level: 'Dasar',
        instruction:
          'Buka Task Manager > tab "Startup apps", lalu ubah status aplikasi non-esensial yang memiliki Startup Impact "High" menjadi "Disabled", kemudian lakukan Restart komputer.',
        command: 'taskmgr',
        expectedOutcome: 'Waktu booting lebih cepat dan pemakaian RAM/CPU saat siaga turun drastis.'
      },
      {
        title: 'Jalankan Pemindaian Keamanan Windows Defender',
        level: 'Dasar',
        instruction:
          'Jalankan pemindaian cepat menggunakan Microsoft Defender Antivirus untuk mendeteksi dan mengkarantina program berbahaya atau adware.',
        command: '"%ProgramFiles%\\Windows Defender\\MpCmdRun.exe" -Scan -ScanType 1',
        expectedOutcome: 'Ancaman malware/adware terdeteksi dan dibersihkan dari sistem.'
      },
      {
        title: 'Periksa Ekstensi Browser & Program Mencurigakan',
        level: 'Menengah',
        instruction:
          'Jika sering muncul pop-up iklan, periksa ekstensi pada Chrome/Edge dan hapus program tidak dikenal yang baru terpasang melalui daftar Installed Apps.',
        command: 'appwiz.cpl',
        expectedOutcome: 'Tidak ada lagi pop-up mencurigakan atau pengalihan halaman pencarian browser.'
      }
    ],
    preventionTips: [
      'Restart komputer setidaknya 2-3 kali seminggu agar memori sistem segar dan patch keamanan terpasang.',
      'Jangan membuka lampiran email mencurigakan atau mengunduh aplikasi bajakan/crack.'
    ],
    escalationCriteria:
      'PUTUSKAN koneksi internet segera dan eskalasi darurat ke Tim Keamanan IT jika file dokumen berubah ekstensi secara massal (indikasi Ransomware).'
  }
};

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function traceProblem(ticketInput, liveScan = null) {
  const fullText = normalizeText(`${ticketInput.title || ''} ${ticketInput.description || ''} ${(ticketInput.symptomTags || []).join(' ')}`);
  const guided = ticketInput.guidedAnswers || {};

  // Initialize profile scores
  const profileScores = {};
  for (const id of Object.keys(PROFILES)) {
    profileScores[id] = 5; // baseline
  }

  const matchedIndicators = [];

  // Stage 1: Keyword & Symptom Tag Matching
  for (const [id, profile] of Object.entries(PROFILES)) {
    for (const kw of profile.keywords) {
      if (fullText.includes(kw.term)) {
        profileScores[id] += kw.weight;
        matchedIndicators.push({
          profileId: id,
          category: profile.category,
          term: kw.term,
          weight: kw.weight
        });
      }
    }
  }

  // Symptom quick-tags boost
  const tags = Array.isArray(ticketInput.symptomTags) ? ticketInput.symptomTags : [];
  for (const tag of tags) {
    if (tag === 'internet_mati') {
      profileScores.net_gateway_isp += 28;
      profileScores.net_adapter_cable += 20;
    } else if (tag === 'browsing_error') {
      profileScores.net_dns += 30;
    } else if (tag === 'sharing_printer') {
      profileScores.net_sharing_printer += 32;
    } else if (tag === 'mati_daya') {
      profileScores.hw_power_boot += 35;
    } else if (tag === 'panas_bising') {
      profileScores.hw_thermal_ram += 34;
    } else if (tag === 'storage_penuh') {
      profileScores.hw_storage += 32;
    } else if (tag === 'layar_input') {
      profileScores.hw_peripheral += 32;
    } else if (tag === 'bluescreen_boot') {
      profileScores.sw_os_bsod += 35;
    } else if (tag === 'aplikasi_crash') {
      profileScores.sw_app_crash += 34;
    } else if (tag === 'driver_update') {
      profileScores.sw_driver_update += 34;
    } else if (tag === 'komputer_lemot') {
      profileScores.sw_malware_slow += 26;
      profileScores.hw_storage += 12;
      profileScores.hw_thermal_ram += 12;
    }
  }

  // Stage 2: Guided Diagnostic Check Answers (Decision Tree Refinement)
  const guidedNotes = [];

  if (guided.scopeSymptom === 'connectivity') {
    profileScores.net_gateway_isp += 25;
    profileScores.net_dns += 22;
    profileScores.net_adapter_cable += 22;
    profileScores.net_sharing_printer += 18;
    guidedNotes.push('Pelapor mengonfirmasi kendala utama berkaitan dengan konektivitas internet/jaringan.');
  } else if (guided.scopeSymptom === 'physical_device') {
    profileScores.hw_power_boot += 25;
    profileScores.hw_thermal_ram += 22;
    profileScores.hw_storage += 20;
    profileScores.hw_peripheral += 25;
    guidedNotes.push('Pelapor mengonfirmasi gejala fisik pada unit komputer atau periferal.');
  } else if (guided.scopeSymptom === 'os_app') {
    profileScores.sw_os_bsod += 25;
    profileScores.sw_app_crash += 25;
    profileScores.sw_driver_update += 22;
    profileScores.sw_malware_slow += 22;
    guidedNotes.push('Pelapor mengonfirmasi kendala muncul di dalam sistem operasi atau aplikasi.');
  }

  if (guided.networkDetail === 'red_cross_no_wifi') {
    profileScores.net_adapter_cable += 35;
    guidedNotes.push('Indikator jaringan menampilkan silang merah / Wi-Fi tidak terdeteksi (masalah adapter/kabel).');
  } else if (guided.networkDetail === 'connected_no_internet') {
    profileScores.net_gateway_isp += 34;
    profileScores.net_dns += 20;
    guidedNotes.push('Perangkat terhubung ke Wi-Fi/LAN namun berstatus "No Internet" atau situs gagal dimuat.');
  } else if (guided.networkDetail === 'local_lan_printer') {
    profileScores.net_sharing_printer += 36;
    guidedNotes.push('Internet normal, namun akses ke printer jaringan atau folder server lokal terhambat.');
  }

  if (guided.physicalSymptom === 'power_beep') {
    profileScores.hw_power_boot += 36;
    guidedNotes.push('Terdapat gejala mati mendadak, gagal menyala, atau bunyi beep dari motherboard.');
  } else if (guided.physicalSymptom === 'heat_noise') {
    profileScores.hw_thermal_ram += 36;
    guidedNotes.push('Terdeteksi suhu panas berlebih atau suara kipas kencang tidak wajar.');
  } else if (guided.physicalSymptom === 'disk_click_full') {
    profileScores.hw_storage += 36;
    guidedNotes.push('Indikasi ruang penyimpanan penuh atau suara mekanis pada drive penyimpanan.');
  } else if (guided.physicalSymptom === 'screen_keyboard_usb') {
    profileScores.hw_peripheral += 36;
    guidedNotes.push('Gejala terjadi pada layar fisik, keyboard, mouse, atau port konektor.');
  }

  if (guided.softwareContext === 'after_update') {
    profileScores.sw_driver_update += 32;
    profileScores.sw_os_bsod += 18;
    guidedNotes.push('Masalah mulai muncul tepat setelah pembaruan Windows atau instalasi driver.');
  } else if (guided.softwareContext === 'specific_app_error') {
    profileScores.sw_app_crash += 34;
    guidedNotes.push('Error atau force close hanya terjadi saat membuka aplikasi/program tertentu.');
  } else if (guided.softwareContext === 'bsod_bootloop') {
    profileScores.sw_os_bsod += 36;
    guidedNotes.push('Sistem mengalami layar biru (BSOD) atau gagal masuk ke desktop Windows.');
  } else if (guided.softwareContext === 'popup_gradual_slow') {
    profileScores.sw_malware_slow += 34;
    guidedNotes.push('Muncul pop-up tidak wajar atau performa melambat akibat beban program latar belakang.');
  }

  // Stage 3: Live System & Network Telemetry Evaluation (if scanned)
  const findings = [];
  let telemetryChecked = false;

  if (liveScan) {
    telemetryChecked = true;
    // Network checks
    if (!liveScan.network.hasAdapter) {
      profileScores.net_adapter_cable += 40;
      findings.push({
        type: 'critical',
        layer: 'Network',
        component: 'Network Adapter',
        observation: 'Tidak ditemukan adapter jaringan IPv4 aktif pada perangkat saat pemindaian.',
        implication: 'Komputer sama sekali tidak terhubung ke LAN maupun Wi-Fi.'
      });
    } else {
      const adapterSummary = liveScan.network.activeAdapters
        .map((a) => `${a.name} (${a.address})`)
        .join(', ');

      if (!liveScan.network.pingOk && !liveScan.network.dnsOk) {
        profileScores.net_gateway_isp += 35;
        findings.push({
          type: 'critical',
          layer: 'Network',
          component: 'Konektivitas Internet & Gateway',
          observation: `Adapter aktif (${adapterSummary}), namun tes Ping ke 8.8.8.8 dan DNS gagal merespons.`,
          implication: 'Jalur internet keluar melalui Gateway/ISP sedang terputus atau diblokir firewall jaringan.'
        });
      } else if (liveScan.network.pingOk && !liveScan.network.dnsOk) {
        profileScores.net_dns += 42;
        findings.push({
          type: 'critical',
          layer: 'Network',
          component: 'Resolusi DNS',
          observation: `Ping ke IP publik 8.8.8.8 berhasil (${liveScan.network.pingMs || '<50'} ms), tetapi resolusi domain google.com gagal.`,
          implication: 'Koneksi internet hidup, namun server DNS sedang bermasalah.'
        });
      } else {
        const latencyInfo = liveScan.network.pingMs != null ? `${liveScan.network.pingMs} ms` : 'responsif';
        if (liveScan.network.pingMs && liveScan.network.pingMs > 180) {
          profileScores.net_gateway_isp += 18;
          findings.push({
            type: 'warning',
            layer: 'Network',
            component: 'Latensi Jaringan',
            observation: `Adapter aktif (${adapterSummary}) dengan latensi ping cukup tinggi (${latencyInfo}).`,
            implication: 'Dapat memicu koneksi terasa lambat saat video call atau membuka sistem cloud.'
          });
        } else {
          findings.push({
            type: 'ok',
            layer: 'Network',
            component: 'Konektivitas Jaringan Lokal & DNS',
            observation: `Adapter aktif (${adapterSummary}), DNS responsif (${liveScan.network.dnsLatencyMs || 10} ms), Ping 8.8.8.8 normal (${latencyInfo}).`,
            implication: 'Jalur jaringan dasar perangkat ini dalam kondisi sehat.'
          });
        }
      }
    }

    // Hardware checks (RAM, CPU, Disk)
    const { memUsedPercent, freeMemGB, totalMemGB, cpuUsagePercent, cpuModel, disk } = liveScan.hardware;
    if (memUsedPercent >= 88) {
      profileScores.hw_thermal_ram += 16;
      profileScores.sw_malware_slow += 18;
      findings.push({
        type: 'warning',
        layer: 'Hardware',
        component: 'Kapasitas Memori (RAM)',
        observation: `Pemakaian RAM sangat tinggi: ${memUsedPercent}% terpakai (sisa ${freeMemGB} GB dari ${totalMemGB} GB).`,
        implication: 'Memicu sistem melambat (paging ke disk) atau aplikasi mengalami Not Responding.'
      });
    } else {
      findings.push({
        type: 'ok',
        layer: 'Hardware',
        component: 'Memori & Prosesor',
        observation: `CPU (${cpuModel}) beban ${cpuUsagePercent}%, RAM terpakai ${memUsedPercent}% (sisa ${freeMemGB} GB dari ${totalMemGB} GB).`,
        implication: 'Kapasitas komputasi dan memori masih berada dalam batas aman.'
      });
    }

    if (disk && disk.available) {
      if (disk.usedPercent >= 92 || disk.freeGB < 8) {
        profileScores.hw_storage += 30;
        findings.push({
          type: 'critical',
          layer: 'Hardware',
          component: `Penyimpanan Sistem (${disk.drive})`,
          observation: `Ruang penyimpanan kritis: ${disk.usedPercent}% penuh (tersisa hanya ${disk.freeGB} GB dari ${disk.totalGB} GB).`,
          implication: 'Ruang kosong yang hampir habis menghambat virtual memory Windows dan pembaruan aplikasi.'
        });
      } else if (disk.usedPercent >= 85) {
        profileScores.hw_storage += 12;
        findings.push({
          type: 'warning',
          layer: 'Hardware',
          component: `Penyimpanan Sistem (${disk.drive})`,
          observation: `Penyimpanan mulai padat: ${disk.usedPercent}% terpakai (sisa ${disk.freeGB} GB dari ${disk.totalGB} GB).`,
          implication: 'Disarankan mulai membersihkan file sementara agar performa SSD tetap terjaga.'
        });
      } else {
        findings.push({
          type: 'ok',
          layer: 'Hardware',
          component: `Penyimpanan Sistem (${disk.drive})`,
          observation: `Ruang penyimpanan sehat: ${disk.freeGB} GB kosong dari total ${disk.totalGB} GB (${disk.usedPercent}% terpakai).`,
          implication: 'Kapasitas disk sistem mencukupi untuk operasi normal.'
        });
      }
    }

    // Software / OS Uptime check
    if (liveScan.os.uptimeHours >= 168) {
      profileScores.sw_malware_slow += 14;
      profileScores.sw_app_crash += 10;
      const days = (liveScan.os.uptimeHours / 24).toFixed(1);
      findings.push({
        type: 'warning',
        layer: 'Software',
        component: 'Uptime Sistem Operasi',
        observation: `Sistem telah menyala terus-menerus selama ${days} hari (${liveScan.os.uptimeHours} jam) tanpa Restart penuh.`,
        implication: 'Menyebabkan penumpukan kebocoran memori aplikasi dan tertundanya penerapan patch sistem.'
      });
    } else {
      findings.push({
        type: 'ok',
        layer: 'Software',
        component: 'Lingkungan Sistem Operasi',
        observation: `OS ${liveScan.os.type} (${liveScan.os.release} ${liveScan.os.arch}) berjalan stabil dengan uptime ${liveScan.os.uptimeHours} jam.`,
        implication: 'Sesi sistem operasi masih segar.'
      });
    }
  }

  // Compute Category Totals & Pick Best Profile
  let bestProfileId = 'sw_app_crash';
  let bestScore = -1;

  const categoryMaxScores = {
    network: 0,
    hardware: 0,
    software: 0
  };

  for (const [id, score] of Object.entries(profileScores)) {
    const cat = PROFILES[id].category;
    if (score > categoryMaxScores[cat]) {
      categoryMaxScores[cat] = score;
    }
    if (score > bestScore) {
      bestScore = score;
      bestProfileId = id;
    }
  }

  const totalCatScore =
    categoryMaxScores.network + categoryMaxScores.hardware + categoryMaxScores.software || 1;

  const categoryBreakdown = {
    network: Math.round((categoryMaxScores.network / totalCatScore) * 100),
    hardware: Math.round((categoryMaxScores.hardware / totalCatScore) * 100),
    software: Math.round((categoryMaxScores.software / totalCatScore) * 100)
  };

  // Ensure sum is exactly 100%
  const sumPct = categoryBreakdown.network + categoryBreakdown.hardware + categoryBreakdown.software;
  const primaryProfile = PROFILES[bestProfileId];
  categoryBreakdown[primaryProfile.category] += 100 - sumPct;

  // Confidence calculation
  const rawDominance = categoryBreakdown[primaryProfile.category];
  const indicatorBonus = Math.min(18, matchedIndicators.length * 5 + guidedNotes.length * 6);
  const confidence = Math.min(97, Math.max(58, rawDominance + indicatorBonus));

  // Add symptom-derived primary finding at the top of findings
  const topTerms = [...new Set(matchedIndicators.filter((m) => m.category === primaryProfile.category).map((m) => `"${m.term}"`))].slice(0, 4);
  const symptomObservation =
    topTerms.length > 0
      ? `Terdeteksi pola gejala utama pada laporan tiket: ${topTerms.join(', ')}.`
      : 'Gejala dievaluasi berdasarkan deskripsi keluhan dan parameter verifikasi pengguna.';

  findings.unshift({
    type: primaryProfile.severity === 'Kritis' || primaryProfile.severity === 'Tinggi' ? 'critical' : 'warning',
    layer:
      primaryProfile.category === 'network'
        ? 'Network'
        : primaryProfile.category === 'hardware'
          ? 'Hardware'
          : 'Software',
    component: primaryProfile.subComponent,
    observation: symptomObservation,
    implication: primaryProfile.rootCauseTemplate
  });

  if (guidedNotes.length > 0) {
    findings.splice(1, 0, {
      type: 'info',
      layer: 'Diagnostik Terarah',
      component: 'Verifikasi Gejala Pelapor',
      observation: guidedNotes.join(' '),
      implication: `Memperkuat isolasi sumber masalah pada domain ${primaryProfile.categoryLabel}.`
    });
  }

  // Build Trace Pipeline Steps for UI visualization
  const traceTimeline = [
    {
      step: 1,
      stage: 'Penerimaan & Ekstraksi Gejala Tiket',
      status: 'done',
      summary:
        matchedIndicators.length > 0
          ? `Mengekstrak ${matchedIndicators.length} indikator gejala dari keluhan pelapor.`
          : 'Menganalisis deskripsi masalah dan kategori gejala awal.'
    },
    {
      step: 2,
      stage: 'Pemeriksaan Lapisan Jaringan (Network Trace)',
      status: primaryProfile.category === 'network' ? 'anomaly' : 'passed',
      summary:
        primaryProfile.category === 'network'
          ? `Ditemukan indikasi masalah pada ${primaryProfile.subComponent} (Skor: ${categoryBreakdown.network}%).`
          : telemetryChecked && liveScan.network.pingOk
            ? `Koneksi jaringan & DNS terverifikasi aktif (Probabilitas masalah jaringan hanya ${categoryBreakdown.network}%).`
            : `Tidak ditemukan gejala dominan pada jaringan (${categoryBreakdown.network}%).`
    },
    {
      step: 3,
      stage: 'Pemeriksaan Lapisan Perangkat Keras (Hardware Trace)',
      status: primaryProfile.category === 'hardware' ? 'anomaly' : 'passed',
      summary:
        primaryProfile.category === 'hardware'
          ? `Terdeteksi anomali pada ${primaryProfile.subComponent} (Skor: ${categoryBreakdown.hardware}%).`
          : `Indikator fisik & sumber daya perangkat keras dalam batas aman (${categoryBreakdown.hardware}%).`
    },
    {
      step: 4,
      stage: 'Pemeriksaan Lapisan Perangkat Lunak (Software Trace)',
      status: primaryProfile.category === 'software' ? 'anomaly' : 'passed',
      summary:
        primaryProfile.category === 'software'
          ? `Masalah terisolasi pada ${primaryProfile.subComponent} (Skor: ${categoryBreakdown.software}%).`
          : `Tidak ditemukan kerusakan kritis pada aplikasi/OS utama (${categoryBreakdown.software}%).`
    },
    {
      step: 5,
      stage: 'Kesimpulan Temuan & Penyusunan Panduan Solusi',
      status: 'done',
      summary: `Ditetapkan sebagai masalah ${primaryProfile.categoryLabel} dengan tingkat keyakinan ${confidence}% beserta ${primaryProfile.guidanceSteps.length} langkah perbaikan.`
    }
  ];

  return {
    tracedAt: new Date().toISOString(),
    profileId: primaryProfile.id,
    category: primaryProfile.category,
    categoryLabel: primaryProfile.categoryLabel,
    subComponent: primaryProfile.subComponent,
    diagnosisTitle: primaryProfile.title,
    severity: primaryProfile.severity,
    confidence,
    categoryBreakdown,
    rootCauseSummary: primaryProfile.rootCauseTemplate,
    traceTimeline,
    findings,
    guidanceSteps: primaryProfile.guidanceSteps.map((step, index) => ({
      stepNumber: index + 1,
      ...step,
      completed: false
    })),
    preventionTips: primaryProfile.preventionTips,
    escalationCriteria: primaryProfile.escalationCriteria,
    telemetryIncluded: telemetryChecked,
    telemetrySnapshot: liveScan
  };
}

module.exports = {
  PROFILES,
  traceProblem
};
