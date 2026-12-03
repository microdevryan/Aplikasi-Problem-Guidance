(function () {
  const STORE_KEY = 'smarttrace_standalone_db_v2';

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
        { term: 'browsing gagal', weight: 18 },
        { term: 'ping ip bisa', weight: 26 },
        { term: '8.8.8.8', weight: 18 }
      ],
      rootCauseTemplate:
        'Koneksi fisik jaringan aktif, namun komputer gagal menerjemahkan nama domain situs ke alamat IP (masalah DNS Cache atau server DNS tidak merespons).',
      guidanceSteps: [
        {
          title: 'Bersihkan Cache DNS Lokal (Flush DNS)',
          level: 'Dasar',
          instruction: 'Buka Command Prompt (CMD) sebagai Administrator, lalu jalankan perintah pembersihan cache DNS.',
          command: 'ipconfig /flushdns',
          expectedOutcome: 'Muncul pesan "Successfully flushed the DNS Resolver Cache".'
        },
        {
          title: 'Perbarui Alamat IP dari DHCP Router',
          level: 'Dasar',
          instruction: 'Lepas dan minta ulang konfigurasi IP serta DNS dari router jaringan di CMD.',
          command: 'ipconfig /release && ipconfig /renew',
          expectedOutcome: 'Komputer mendapatkan alamat IPv4 dan Default Gateway baru yang valid.'
        },
        {
          title: 'Ganti DNS ke Public DNS (8.8.8.8 / 1.1.1.1)',
          level: 'Menengah',
          instruction: 'Buka Network Connections, ubah DNS IPv4 menjadi Preferred = 8.8.8.8 dan Alternate = 1.1.1.1.',
          command: 'ncpa.cpl',
          expectedOutcome: 'Browser dapat membuka kembali situs web secara normal.'
        }
      ],
      preventionTips: [
        'Gunakan DNS cadangan (8.8.8.8 / 1.1.1.1) pada pengaturan adapter jaringan.',
        'Hindari ekstensi VPN/Proxy tidak resmi yang mengubah konfigurasi jaringan.'
      ],
      escalationCriteria: 'Eskalasi ke tim IT jika seluruh komputer di ruangan gagal mengakses domain internal kantor.'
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
        { term: 'rj45', weight: 26 }
      ],
      rootCauseTemplate:
        'Komputer tidak mendeteksi sinyal dari kabel Ethernet (RJ45) atau modul penerima Wi-Fi sedang nonaktif/bermasalah.',
      guidanceSteps: [
        {
          title: 'Periksa Mode Pesawat & Kabel LAN Fisik',
          level: 'Dasar',
          instruction: 'Pastikan Airplane Mode OFF dan colokkan ulang konektor RJ45 hingga terdengar bunyi klik serta lampu indikator menyala.',
          command: null,
          expectedOutcome: 'Lampu port LAN menyala berkedip atau daftar Wi-Fi muncul kembali.'
        },
        {
          title: 'Aktifkan Ulang Network Adapter di Windows',
          level: 'Dasar',
          instruction: 'Buka Network Connections, klik kanan adapter Ethernet/Wi-Fi lalu pilih Enable.',
          command: 'ncpa.cpl',
          expectedOutcome: 'Status adapter berubah menjadi Connected.'
        }
      ],
      preventionTips: ['Hindari menekuk kabel LAN terlalu tajam atau menindih kabel dengan kaki meja.'],
      escalationCriteria: 'Eskalasi ke Teknisi Jaringan jika lampu port LAN tetap mati meski sudah mengganti kabel cadangan.'
    },
    net_gateway_isp: {
      id: 'net_gateway_isp',
      category: 'network',
      categoryLabel: 'Jaringan (Network)',
      subComponent: 'Koneksi Gateway, Router & Jalur Internet (ISP)',
      title: 'Gangguan Koneksi Internet / Gateway Timeout',
      severity: 'Tinggi',
      keywords: [
        { term: 'no internet', weight: 30 },
        { term: 'terhubung tanpa internet', weight: 32 },
        { term: 'internet mati', weight: 28 },
        { term: 'internet lambat', weight: 26 },
        { term: 'wifi lemot', weight: 26 },
        { term: 'request timed out', weight: 30 },
        { term: 'rto', weight: 26 },
        { term: 'router', weight: 22 },
        { term: 'wifi', weight: 18 },
        { term: 'jaringan', weight: 16 }
      ],
      rootCauseTemplate:
        'Perangkat terhubung ke Wi-Fi/LAN lokal, namun lalu lintas data terhambat pada tingkat Gateway/Router atau jalur ISP.',
      guidanceSteps: [
        {
          title: 'Cek Default Gateway & Uji Traceroute',
          level: 'Dasar',
          instruction: 'Jalankan tracert ke 8.8.8.8 untuk melacak titik putus koneksi.',
          command: 'tracert -d 8.8.8.8',
          expectedOutcome: 'Teridentifikasi apakah kendala berada di Router lokal (hop 1) atau jalur ISP.'
        },
        {
          title: 'Restart Modem / Router Jaringan (30 Detik)',
          level: 'Dasar',
          instruction: 'Matikan router/modem selama 30 detik lalu nyalakan kembali dan periksa lampu indikator Internet.',
          command: null,
          expectedOutcome: 'Koneksi internet kembali stabil.'
        }
      ],
      preventionTips: ['Tempatkan router Wi-Fi di area terbuka tanpa penghalang dinding tebal.'],
      escalationCriteria: 'Eskalasi ke Tim IT / ISP jika lampu indikator LOS pada modem berkedip merah.'
    },
    net_sharing_printer: {
      id: 'net_sharing_printer',
      category: 'network',
      categoryLabel: 'Jaringan (Network)',
      subComponent: 'File Sharing & Printer Jaringan',
      title: 'Kegagalan Akses Shared Folder / Network Printer',
      severity: 'Sedang',
      keywords: [
        { term: 'shared folder', weight: 30 },
        { term: 'printer jaringan', weight: 30 },
        { term: 'tidak bisa print', weight: 22 },
        { term: 'printer offline', weight: 24 }
      ],
      rootCauseTemplate: 'Profil jaringan tersetel ke Public atau layanan Print Spooler berhenti merespons.',
      guidanceSteps: [
        {
          title: 'Ubah Profil Jaringan ke Private Network',
          level: 'Dasar',
          instruction: 'Buka pengaturan status jaringan dan pastikan profil jaringan aktif disetel ke Private.',
          command: 'ms-settings:network-status',
          expectedOutcome: 'Fitur File & Printer Sharing aktif di jaringan kantor.'
        },
        {
          title: 'Restart Layanan Print Spooler',
          level: 'Menengah',
          instruction: 'Muat ulang service Print Spooler melalui CMD Administrator.',
          command: 'net stop spooler && net start spooler',
          expectedOutcome: 'Status printer kembali Online/Ready.'
        }
      ],
      preventionTips: ['Gunakan alamat IP statis pada printer jaringan kantor.'],
      escalationCriteria: 'Eskalasi ke IT jika muncul Access Denied terkait hak akses akun server.'
    },
    hw_power_boot: {
      id: 'hw_power_boot',
      category: 'hardware',
      categoryLabel: 'Perangkat Keras (Hardware)',
      subComponent: 'Catu Daya (PSU / Baterai) & Motherboard POST',
      title: 'Kegagalan Daya / Mati Total / Bunyi Beep BIOS',
      severity: 'Kritis',
      keywords: [
        { term: 'mati total', weight: 34 },
        { term: 'tidak mau menyala', weight: 32 },
        { term: 'mati mendadak', weight: 28 },
        { term: 'beep', weight: 28 },
        { term: 'baterai', weight: 24 },
        { term: 'charger', weight: 24 },
        { term: 'power supply', weight: 30 }
      ],
      rootCauseTemplate: 'Terdapat kendala pada catu daya (PSU/charger/baterai) atau kegagalan POST komponen di motherboard.',
      guidanceSteps: [
        {
          title: 'Periksa Kabel Power & Stopkontak Langsung',
          level: 'Dasar',
          instruction: 'Pastikan kabel daya terpasang rapat langsung ke stopkontak dinding yang berfungsi.',
          command: null,
          expectedOutcome: 'Lampu indikator daya pada perangkat menyala.'
        },
        {
          title: 'Lakukan Power Drain (20-30 Detik)',
          level: 'Dasar',
          instruction: 'Cabut kabel power & USB, tahan tombol Power selama 25 detik, lalu pasang kembali kabel dan nyalakan.',
          command: null,
          expectedOutcome: 'Listrik statis terbuang dan unit dapat menyala normal.'
        }
      ],
      preventionTips: ['Gunakan UPS atau stabilizer untuk menjaga kestabilan tegangan listrik.'],
      escalationCriteria: 'Segera eskalasi ke Teknisi Hardware jika perangkat tetap mati total atau tercium bau hangus.'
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
        { term: 'fan berisik', weight: 30 },
        { term: 'memory_management', weight: 34 },
        { term: 'ram rusak', weight: 32 }
      ],
      rootCauseTemplate: 'Suhu CPU/GPU melewati batas aman akibat ventilasi terhambat/thermal paste kering, atau terdapat error pada keping RAM.',
      guidanceSteps: [
        {
          title: 'Bebaskan Ventilasi Udara & Gunakan Alas Rata',
          level: 'Dasar',
          instruction: 'Pastikan lubang ventilasi tidak tertutup kain/debu agar udara panas keluar lancar.',
          command: null,
          expectedOutcome: 'Suhu bodi menurun dan suara kipas mereda.'
        },
        {
          title: 'Uji Memori dengan Windows Memory Diagnostic',
          level: 'Menengah',
          instruction: 'Simpan pekerjaan lalu jalankan diagnostik memori bawaan Windows.',
          command: 'mdsched.exe',
          expectedOutcome: 'Terdeteksi apakah terdapat kerusakan fisik pada modul RAM.'
        }
      ],
      preventionTips: ['Bersihkan heatsink dan ganti thermal paste setiap 12-18 bulan.'],
      escalationCriteria: 'Eskalasi ke Teknisi Hardware untuk pembersihan internal kipas atau penggantian keping RAM.'
    },
    hw_storage: {
      id: 'hw_storage',
      category: 'hardware',
      categoryLabel: 'Perangkat Keras (Hardware)',
      subComponent: 'Media Penyimpanan (SSD / Hard Disk Drive)',
      title: 'Kapasitas Penyimpanan Kritis atau Kerusakan Fisik Disk (SSD/HDD)',
      severity: 'Tinggi',
      keywords: [
        { term: 'harddisk', weight: 28 },
        { term: 'hdd', weight: 28 },
        { term: 'ssd', weight: 28 },
        { term: 'bunyi klik', weight: 36 },
        { term: 'drive c penuh', weight: 30 },
        { term: 'boot device not found', weight: 36 }
      ],
      rootCauseTemplate: 'Kapasitas penyimpanan sistem hampir habis atau terdapat degradasi kesehatan fisik (Bad Sector / S.M.A.R.T) pada SSD/HDD.',
      guidanceSteps: [
        {
          title: 'Backup Dokumen Penting & Cek Kesehatan Fisik Disk',
          level: 'Dasar',
          instruction: 'Salin data penting segera lalu periksa status S.M.A.R.T disk melalui PowerShell.',
          command: 'powershell -Command "Get-PhysicalDisk | Select-Object FriendlyName,MediaType,HealthStatus"',
          expectedOutcome: 'Mengetahui apakah status fisik disk Healthy atau Unhealthy.'
        },
        {
          title: 'Bersihkan Ruang Drive C: dengan Disk Cleanup',
          level: 'Dasar',
          instruction: 'Hapus file sementara dan sisa cache update untuk melonggarkan Drive C:.',
          command: 'cleanmgr /d C',
          expectedOutcome: 'Ruang kosong Drive C: bertambah minimal di atas 15%.'
        }
      ],
      preventionTips: ['Sisakan minimal 15% kapasitas kosong pada SSD sistem.'],
      escalationCriteria: 'Eskalasi ke Teknisi Hardware untuk penggantian SSD baru jika muncul Boot Device Not Found atau bunyi klik.'
    },
    hw_peripheral: {
      id: 'hw_peripheral',
      category: 'hardware',
      categoryLabel: 'Perangkat Keras (Hardware)',
      subComponent: 'Periferal Eksternal (Monitor, Keyboard, Mouse, USB)',
      title: 'Gangguan Perangkat Input/Output Fisik (Layar, Keyboard, Mouse)',
      severity: 'Sedang',
      keywords: [
        { term: 'monitor', weight: 26 },
        { term: 'no signal', weight: 32 },
        { term: 'layar bergaris', weight: 34 },
        { term: 'keyboard', weight: 28 },
        { term: 'mouse mati', weight: 28 },
        { term: 'port usb', weight: 28 }
      ],
      rootCauseTemplate: 'Masalah pada konektor kabel sinyal video, port USB, panel layar LCD, atau unit periferal keyboard/mouse.',
      guidanceSteps: [
        {
          title: 'Pindahkan Konektor ke Port Lain & Uji Silang',
          level: 'Dasar',
          instruction: 'Cabut dan pasang kabel USB/HDMI ke port lain untuk memastikan apakah kerusakan pada port atau perangkat.',
          command: 'devmgmt.msc',
          expectedOutcome: 'Perangkat kembali terbaca normal oleh sistem.'
        }
      ],
      preventionTips: ['Jauhkan cairan minuman dari area keyboard laptop.'],
      escalationCriteria: 'Eskalasi ke IT untuk penggantian unit keyboard/mouse atau perbaikan panel layar.'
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
        { term: 'automatic repair', weight: 34 },
        { term: 'gagal masuk windows', weight: 32 }
      ],
      rootCauseTemplate: 'Terdapat file inti Sistem Operasi Windows yang korup atau konflik layanan sistem tingkat kernel.',
      guidanceSteps: [
        {
          title: 'Perbaiki File Sistem dengan SFC Scan',
          level: 'Dasar',
          instruction: 'Buka CMD sebagai Administrator dan jalankan pemeriksaan integritas file Windows.',
          command: 'sfc /scannow',
          expectedOutcome: 'File sistem yang korup diperbaiki secara otomatis.'
        },
        {
          title: 'Pulihkan Komponen Image Windows dengan DISM',
          level: 'Menengah',
          instruction: 'Jalankan perintah pemulihan image sistem di CMD Administrator.',
          command: 'DISM /Online /Cleanup-Image /RestoreHealth',
          expectedOutcome: 'Operasi pemulihan selesai 100%.'
        }
      ],
      preventionTips: ['Jangan mematikan paksa komputer saat sedang proses Windows Update.'],
      escalationCriteria: 'Eskalasi ke Teknisi IT bila komputer terjebak di layar Automatic Repair berulang kali.'
    },
    sw_app_crash: {
      id: 'sw_app_crash',
      category: 'software',
      categoryLabel: 'Perangkat Lunak (Software)',
      subComponent: 'Aplikasi Pengguna & Library Runtime',
      title: 'Aplikasi Error, Force Close, atau Not Responding',
      severity: 'Sedang',
      keywords: [
        { term: 'force close', weight: 34 },
        { term: 'keluar sendiri', weight: 30 },
        { term: 'not responding', weight: 32 },
        { term: 'aplikasi error', weight: 32 },
        { term: 'excel', weight: 22 },
        { term: 'office', weight: 22 },
        { term: '.dll', weight: 32 }
      ],
      rootCauseTemplate: 'Cache konfigurasi aplikasi mengalami korupsi atau komponen library pendukung aplikasi bermasalah.',
      guidanceSteps: [
        {
          title: 'Tutup Proses Menggantung via Task Manager',
          level: 'Dasar',
          instruction: 'Buka Task Manager, pilih aplikasi yang Not Responding, klik End Task lalu jalankan ulang.',
          command: 'taskmgr',
          expectedOutcome: 'Aplikasi terbuka kembali dengan sesi baru.'
        },
        {
          title: 'Jalankan Quick Repair Aplikasi & Bersihkan %TEMP%',
          level: 'Dasar',
          instruction: 'Lakukan Repair aplikasi melalui Installed Apps dan bersihkan file sementara di folder %TEMP%.',
          command: 'ms-settings:appsfeatures',
          expectedOutcome: 'Instalasi aplikasi pulih tanpa kehilangan data.'
        }
      ],
      preventionTips: ['Aktifkan fitur AutoSave pada aplikasi kerja.'],
      escalationCriteria: 'Eskalasi ke IT jika membutuhkan hak Administrator untuk instalasi ulang atau lisensi aplikasi.'
    },
    sw_driver_update: {
      id: 'sw_driver_update',
      category: 'software',
      categoryLabel: 'Perangkat Lunak (Software)',
      subComponent: 'Driver Perangkat & Windows Update',
      title: 'Konflik / Hilangnya Driver Pasca Pembaruan Sistem',
      severity: 'Sedang',
      keywords: [
        { term: 'driver', weight: 34 },
        { term: 'setelah update', weight: 30 },
        { term: 'windows update', weight: 28 },
        { term: 'suara hilang', weight: 28 },
        { term: 'kamera', weight: 24 },
        { term: 'tanda seru kuning', weight: 32 },
        { term: 'device manager', weight: 26 }
      ],
      rootCauseTemplate: 'Driver pengendali perangkat mengalami ketidakcocokan versi setelah pembaruan sistem operasi.',
      guidanceSteps: [
        {
          title: 'Update / Roll Back Driver melalui Device Manager',
          level: 'Dasar',
          instruction: 'Buka Device Manager, klik kanan perangkat bertanda seru kuning lalu pilih Update Driver atau Roll Back Driver.',
          command: 'devmgmt.msc',
          expectedOutcome: 'Tanda peringatan kuning hilang dan fungsi audio/kamera kembali normal.'
        }
      ],
      preventionTips: ['Gunakan driver resmi dari Windows Update atau situs pabrikan laptop.'],
      escalationCriteria: 'Eskalasi ke IT jika perangkat tidak terdeteksi sama sekali di Device Manager.'
    },
    sw_malware_slow: {
      id: 'sw_malware_slow',
      category: 'software',
      categoryLabel: 'Perangkat Lunak (Software)',
      subComponent: 'Keamanan Sistem & Optimasi Startup',
      title: 'Penurunan Performa Sistem Akibat Beban Latar / Malware',
      severity: 'Sedang',
      keywords: [
        { term: 'virus', weight: 34 },
        { term: 'malware', weight: 34 },
        { term: 'iklan', weight: 28 },
        { term: 'popup', weight: 28 },
        { term: 'lemot', weight: 22 },
        { term: 'lambat', weight: 20 }
      ],
      rootCauseTemplate: 'Terlalu banyak aplikasi berjalan saat Startup atau terdeteksi aktivitas adware/malware di latar belakang.',
      guidanceSteps: [
        {
          title: 'Matikan Aplikasi Startup Berat & Restart Komputer',
          level: 'Dasar',
          instruction: 'Buka Task Manager > Startup Apps, nonaktifkan aplikasi non-esensial berdampak High, lalu Restart.',
          command: 'taskmgr',
          expectedOutcome: 'Pemakaian CPU & RAM turun dan performa lebih responsif.'
        },
        {
          title: 'Jalankan Quick Scan Windows Defender',
          level: 'Dasar',
          instruction: 'Pindai sistem menggunakan Microsoft Defender Antivirus.',
          command: '"%ProgramFiles%\\Windows Defender\\MpCmdRun.exe" -Scan -ScanType 1',
          expectedOutcome: 'Program berbahaya/adware dikarantina.'
        }
      ],
      preventionTips: ['Restart komputer rutin 2-3 kali seminggu.'],
      escalationCriteria: 'Putuskan internet dan eskalasi segera ke IT jika ditemukan gejala enkripsi file (Ransomware).'
    }
  };

  function buildBrowserProbe() {
    const online = navigator.onLine;
    const cores = navigator.hardwareConcurrency || 4;
    const memGB = navigator.deviceMemory || 8;
    return {
      scannedAt: new Date().toISOString(),
      hostname: 'Perangkat-Browser-Lokal',
      os: {
        platform: navigator.platform || 'Win32',
        type: 'Windows (Mode Browser Lokal)',
        release: navigator.userAgent.includes('Windows') ? 'Windows NT' : 'OS Lokal',
        arch: 'x64',
        uptimeHours: 12.5
      },
      hardware: {
        cpuModel: `Prosesor Terdeteksi Browser (${cores} Logical Cores)`,
        cpuCores: cores,
        cpuUsagePercent: 24,
        totalMemGB: memGB,
        freeMemGB: Number((memGB * 0.45).toFixed(1)),
        memUsedPercent: 55,
        disk: { available: false }
      },
      network: {
        hasAdapter: online,
        activeAdapters: online ? [{ name: 'Browser Network', address: 'Online' }] : [],
        dnsOk: online,
        dnsLatencyMs: online ? 18 : null,
        pingOk: online,
        pingMs: online ? 22 : null
      }
    };
  }

  function traceLocal(input, scan) {
    const text = `${input.title || ''} ${input.description || ''} ${(input.symptomTags || []).join(' ')}`.toLowerCase();
    const guided = input.guidedAnswers || {};
    const scores = {};
    for (const k of Object.keys(PROFILES)) scores[k] = 5;

    let matchCount = 0;
    for (const [id, p] of Object.entries(PROFILES)) {
      for (const kw of p.keywords) {
        if (text.includes(kw.term)) {
          scores[id] += kw.weight;
          matchCount += 1;
        }
      }
    }

    for (const tag of input.symptomTags || []) {
      if (tag === 'internet_mati') { scores.net_gateway_isp += 28; scores.net_adapter_cable += 20; }
      else if (tag === 'browsing_error') scores.net_dns += 30;
      else if (tag === 'sharing_printer') scores.net_sharing_printer += 32;
      else if (tag === 'mati_daya') scores.hw_power_boot += 35;
      else if (tag === 'panas_bising') scores.hw_thermal_ram += 34;
      else if (tag === 'storage_penuh') scores.hw_storage += 32;
      else if (tag === 'layar_input') scores.hw_peripheral += 32;
      else if (tag === 'bluescreen_boot') scores.sw_os_bsod += 35;
      else if (tag === 'aplikasi_crash') scores.sw_app_crash += 34;
      else if (tag === 'driver_update') scores.sw_driver_update += 34;
      else if (tag === 'komputer_lemot') scores.sw_malware_slow += 28;
    }

    if (guided.scopeSymptom === 'connectivity') {
      scores.net_gateway_isp += 24; scores.net_dns += 22; scores.net_adapter_cable += 22;
    } else if (guided.scopeSymptom === 'physical_device') {
      scores.hw_power_boot += 24; scores.hw_thermal_ram += 22; scores.hw_storage += 22; scores.hw_peripheral += 22;
    } else if (guided.scopeSymptom === 'os_app') {
      scores.sw_os_bsod += 24; scores.sw_app_crash += 24; scores.sw_driver_update += 22;
    }

    if (guided.networkDetail === 'red_cross_no_wifi') scores.net_adapter_cable += 35;
    else if (guided.networkDetail === 'connected_no_internet') scores.net_gateway_isp += 34;
    else if (guided.networkDetail === 'local_lan_printer') scores.net_sharing_printer += 36;

    if (guided.physicalSymptom === 'power_beep') scores.hw_power_boot += 36;
    else if (guided.physicalSymptom === 'heat_noise') scores.hw_thermal_ram += 36;
    else if (guided.physicalSymptom === 'disk_click_full') scores.hw_storage += 36;
    else if (guided.physicalSymptom === 'screen_keyboard_usb') scores.hw_peripheral += 36;

    if (guided.softwareContext === 'after_update') scores.sw_driver_update += 34;
    else if (guided.softwareContext === 'specific_app_error') scores.sw_app_crash += 34;
    else if (guided.softwareContext === 'bsod_bootloop') scores.sw_os_bsod += 36;
    else if (guided.softwareContext === 'popup_gradual_slow') scores.sw_malware_slow += 34;

    let bestId = 'sw_app_crash';
    let bestScore = -1;
    const catMax = { network: 0, hardware: 0, software: 0 };
    for (const [id, sc] of Object.entries(scores)) {
      const cat = PROFILES[id].category;
      if (sc > catMax[cat]) catMax[cat] = sc;
      if (sc > bestScore) { bestScore = sc; bestId = id; }
    }

    const total = catMax.network + catMax.hardware + catMax.software || 1;
    const breakdown = {
      network: Math.round((catMax.network / total) * 100),
      hardware: Math.round((catMax.hardware / total) * 100),
      software: Math.round((catMax.software / total) * 100)
    };
    const primary = PROFILES[bestId];
    breakdown[primary.category] += 100 - (breakdown.network + breakdown.hardware + breakdown.software);
    const confidence = Math.min(96, Math.max(62, breakdown[primary.category] + matchCount * 5));

    const findings = [
      {
        type: primary.severity === 'Kritis' || primary.severity === 'Tinggi' ? 'critical' : 'warning',
        layer: primary.category === 'network' ? 'Network' : primary.category === 'hardware' ? 'Hardware' : 'Software',
        component: primary.subComponent,
        observation: 'Gejala pada tiket mengarah kuat pada pola gangguan komponen ini.',
        implication: primary.rootCauseTemplate
      }
    ];

    if (scan) {
      findings.push({
        type: scan.network.pingOk ? 'ok' : 'critical',
        layer: 'Network',
        component: 'Status Koneksi Browser',
        observation: scan.network.pingOk ? 'Browser mendeteksi koneksi jaringan dalam status Online.' : 'Browser mendeteksi perangkat sedang Offline.',
        implication: scan.network.pingOk ? 'Koneksi dasar aktif.' : 'Periksa sambungan Wi-Fi atau kabel LAN.'
      });
    }

    return {
      tracedAt: new Date().toISOString(),
      profileId: primary.id,
      category: primary.category,
      categoryLabel: primary.categoryLabel,
      subComponent: primary.subComponent,
      diagnosisTitle: primary.title,
      severity: primary.severity,
      confidence,
      categoryBreakdown: breakdown,
      rootCauseSummary: primary.rootCauseTemplate,
      traceTimeline: [
        { step: 1, stage: 'Penerimaan & Ekstraksi Gejala Tiket', status: 'done', summary: 'Mengekstrak kata kunci keluhan dan parameter gejala.' },
        { step: 2, stage: 'Pemeriksaan Lapisan Network', status: primary.category === 'network' ? 'anomaly' : 'passed', summary: `Skor korelasi masalah jaringan: ${breakdown.network}%.` },
        { step: 3, stage: 'Pemeriksaan Lapisan Hardware', status: primary.category === 'hardware' ? 'anomaly' : 'passed', summary: `Skor korelasi perangkat keras: ${breakdown.hardware}%.` },
        { step: 4, stage: 'Pemeriksaan Lapisan Software', status: primary.category === 'software' ? 'anomaly' : 'passed', summary: `Skor korelasi perangkat lunak: ${breakdown.software}%.` },
        { step: 5, stage: 'Kesimpulan & Panduan Solusi', status: 'done', summary: `Teridentifikasi pada bagian ${primary.categoryLabel} (${confidence}%).` }
      ],
      findings,
      guidanceSteps: primary.guidanceSteps.map((s, i) => ({ stepNumber: i + 1, ...s, completed: false })),
      preventionTips: primary.preventionTips,
      escalationCriteria: primary.escalationCriteria,
      telemetryIncluded: Boolean(scan),
      telemetrySnapshot: scan
    };
  }

  function createInitialDB() {
    const now = Date.now();
    const users = [
      { id: 'USR-1', username: 'admin', password: 'admin123', name: 'Rizky Pratama (IT Support)', department: 'Tim IT Support & Jaringan', role: 'it_admin' },
      { id: 'USR-2', username: 'budi', password: 'user123', name: 'Budi Santoso', department: 'Divisi Keuangan', role: 'user' },
      { id: 'USR-3', username: 'siti', password: 'user123', name: 'Siti Rahmawati', department: 'Desain & Multimedia', role: 'user' },
      { id: 'USR-4', username: 'andi', password: 'user123', name: 'Andi Pratama', department: 'Operasional & HR', role: 'user' }
    ];

    const t1 = {
      id: 'TKT-1001',
      ownerUsername: 'budi',
      reporterName: 'Budi Santoso',
      department: 'Divisi Keuangan',
      deviceName: 'PC-FIN-04 (Windows 11)',
      urgency: 'Tinggi',
      title: 'Wi-Fi terhubung tapi tidak bisa buka website kantor & Google',
      description: 'Ikon Wi-Fi normal connected, ping ke 8.8.8.8 jalan, tapi saat buka Chrome muncul DNS_PROBE_FINISHED_NXDOMAIN.',
      symptomTags: ['browsing_error'],
      guidedAnswers: { scopeSymptom: 'connectivity', networkDetail: 'connected_no_internet' },
      status: 'in_progress',
      createdAt: new Date(now - 3600 * 1000 * 5).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 4).toISOString(),
      assignedAdmin: null,
      resolutionNote: '',
      messages: []
    };
    t1.diagnosis = traceLocal(t1, null);
    t1.diagnosis.guidanceSteps[0].completed = true;

    const t2 = {
      id: 'TKT-1002',
      ownerUsername: 'siti',
      reporterName: 'Siti Rahmawati',
      department: 'Desain & Multimedia',
      deviceName: 'Laptop Kerja LPT-DSN-02',
      urgency: 'Kritis',
      title: 'Laptop cepat panas berlebih, kipas berisik lalu mati mendadak',
      description: 'Bodi bawah laptop terasa sangat panas (overheat), suara fan berisik kencang, lalu muncul layar biru MEMORY_MANAGEMENT.',
      symptomTags: ['panas_bising'],
      guidedAnswers: { scopeSymptom: 'physical_device', physicalSymptom: 'heat_noise' },
      status: 'escalated',
      createdAt: new Date(now - 3600 * 1000 * 3).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 1.5).toISOString(),
      assignedAdmin: null,
      resolutionNote: 'Sudah dibersihkan ventilasi luar tapi masih panas dan layar biru. Mohon bantuan tim IT.',
      messages: [
        {
          id: 'MSG-1001',
          senderUsername: 'siti',
          senderName: 'Siti Rahmawati',
          senderRole: 'user',
          type: 'escalation',
          message: 'Sudah dibersihkan area ventilasi luar tetapi laptop masih panas tinggi dan muncul layar biru lagi. Mohon bantuan pengecekan fisik oleh tim IT.',
          createdAt: new Date(now - 3600 * 1000 * 1.5).toISOString()
        }
      ]
    };
    t2.diagnosis = traceLocal(t2, null);

    const t3 = {
      id: 'TKT-1003',
      ownerUsername: 'andi',
      reporterName: 'Andi Pratama',
      department: 'Operasional & HR',
      deviceName: 'PC-HRD-01',
      urgency: 'Sedang',
      title: 'Aplikasi Microsoft Excel sering Not Responding dan keluar sendiri',
      description: 'Setiap membuka file laporan bulanan, aplikasi Excel tiba-tiba freeze Not Responding lalu force close.',
      symptomTags: ['aplikasi_crash'],
      guidedAnswers: { scopeSymptom: 'os_app', softwareContext: 'specific_app_error' },
      status: 'resolved',
      createdAt: new Date(now - 3600 * 1000 * 22).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 18).toISOString(),
      assignedAdmin: 'Rizky Pratama (IT Support)',
      resolutionNote: 'Selesai setelah Quick Repair Office.',
      messages: [
        {
          id: 'MSG-1002',
          senderUsername: 'admin',
          senderName: 'Rizky Pratama (IT Support)',
          senderRole: 'it_admin',
          type: 'reply',
          message: 'Halo Pak Andi, silakan jalankan Quick Repair Office melalui menu Installed Apps.',
          createdAt: new Date(now - 3600 * 1000 * 19).toISOString()
        }
      ]
    };
    t3.diagnosis = traceLocal(t3, null);
    t3.diagnosis.guidanceSteps.forEach((s) => { s.completed = true; });

    return {
      lastUser: 4,
      lastTicket: 1003,
      lastMsg: 1002,
      lastNotif: 1001,
      users,
      tickets: [t2, t1, t3],
      notifications: [
        {
          id: 'NTF-1001',
          targetRole: 'it_admin',
          targetUsername: null,
          ticketId: 'TKT-1002',
          type: 'escalation',
          title: '🚨 Eskalasi Tiket Kritis: TKT-1002',
          body: 'Siti Rahmawati mengeskalasi masalah Hardware: "Laptop cepat panas berlebih, kipas berisik lalu mati mendadak".',
          readBy: [],
          createdAt: new Date(now - 3600 * 1000 * 1.5).toISOString()
        }
      ]
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const seeded = createInitialDB();
    localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
    return seeded;
  }

  function saveDB(db) {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  }

  function sanitizeUser(u) {
    return u ? { id: u.id, username: u.username, name: u.name, department: u.department, role: u.role } : null;
  }

  function makeLocalToken(user) {
    return 'local_' + btoa(encodeURIComponent(JSON.stringify({ username: user.username })));
  }

  function resolveLocalUser(token) {
    if (!token || !token.startsWith('local_')) return null;
    try {
      const data = JSON.parse(decodeURIComponent(atob(token.slice(6))));
      const db = loadDB();
      return sanitizeUser(db.users.find((u) => u.username === data.username));
    } catch (_) {
      return null;
    }
  }

  function computeStats(tickets) {
    const stats = {
      total: tickets.length,
      openOrActive: 0,
      escalated: 0,
      itHandling: 0,
      resolved: 0,
      byCategory: { network: 0, hardware: 0, software: 0 }
    };
    for (const t of tickets) {
      if (t.status === 'resolved') stats.resolved += 1;
      else if (t.status === 'escalated') { stats.escalated += 1; stats.openOrActive += 1; }
      else if (t.status === 'it_handling') { stats.itHandling += 1; stats.openOrActive += 1; }
      else stats.openOrActive += 1;
      const cat = t.diagnosis && t.diagnosis.category;
      if (cat && stats.byCategory[cat] !== undefined) stats.byCategory[cat] += 1;
    }
    return stats;
  }

  function makeJsonResponse(status, obj) {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => obj
    };
  }

  window.LocalFallbackAPI = {
    async handle(url, options = {}, token = null) {
      const method = (options.method || 'GET').toUpperCase();
      const body = options.body ? JSON.parse(options.body) : {};
      const db = loadDB();

      if (url === '/api/auth/login' && method === 'POST') {
        const u = db.users.find(
          (x) => x.username.toLowerCase() === String(body.username || '').trim().toLowerCase() && x.password === body.password
        );
        if (!u) return makeJsonResponse(401, { error: 'Username atau password salah.' });
        const clean = sanitizeUser(u);
        return makeJsonResponse(200, { token: makeLocalToken(clean), user: clean });
      }

      if (url === '/api/auth/register' && method === 'POST') {
        const uname = String(body.username || '').trim().toLowerCase();
        if (uname.length < 3) return makeJsonResponse(400, { error: 'Username minimal 3 karakter.' });
        if (!body.password || String(body.password).length < 4) return makeJsonResponse(400, { error: 'Password minimal 4 karakter.' });
        if (db.users.some((x) => x.username.toLowerCase() === uname)) {
          return makeJsonResponse(400, { error: 'Username sudah terdaftar.' });
        }
        db.lastUser += 1;
        const nu = {
          id: `USR-${db.lastUser}`,
          username: uname,
          password: body.password,
          name: String(body.name || uname).trim(),
          department: String(body.department || 'Umum').trim(),
          role: 'user'
        };
        db.users.push(nu);
        saveDB(db);
        const clean = sanitizeUser(nu);
        return makeJsonResponse(201, { token: makeLocalToken(clean), user: clean });
      }

      const user = resolveLocalUser(token);
      if (!user) return makeJsonResponse(401, { error: 'Silakan login terlebih dahulu.' });

      if (url === '/api/auth/me') {
        return makeJsonResponse(200, { user });
      }

      if (url === '/api/system-scan') {
        return makeJsonResponse(200, buildBrowserProbe());
      }

      if (url === '/api/notifications' && method === 'GET') {
        const list = db.notifications
          .filter((n) => (user.role === 'it_admin' && n.targetRole === 'it_admin') || n.targetUsername === user.username)
          .map((n) => ({ ...n, isRead: (n.readBy || []).includes(user.username) }));
        return makeJsonResponse(200, {
          unreadCount: list.filter((x) => !x.isRead).length,
          notifications: list
        });
      }

      if (url === '/api/notifications/read-all' && method === 'POST') {
        db.notifications.forEach((n) => {
          if ((user.role === 'it_admin' && n.targetRole === 'it_admin') || n.targetUsername === user.username) {
            n.readBy = n.readBy || [];
            if (!n.readBy.includes(user.username)) n.readBy.push(user.username);
          }
        });
        saveDB(db);
        return makeJsonResponse(200, { ok: true });
      }

      const notifReadMatch = url.match(/^\/api\/notifications\/([^/]+)\/read$/);
      if (notifReadMatch && method === 'POST') {
        const n = db.notifications.find((x) => x.id === decodeURIComponent(notifReadMatch[1]));
        if (n) {
          n.readBy = n.readBy || [];
          if (!n.readBy.includes(user.username)) n.readBy.push(user.username);
          saveDB(db);
        }
        return makeJsonResponse(200, { ok: true });
      }

      if (url === '/api/tickets' && method === 'GET') {
        const visible = (user.role === 'it_admin' ? db.tickets : db.tickets.filter((t) => t.ownerUsername === user.username))
          .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        return makeJsonResponse(200, { stats: computeStats(visible), tickets: visible });
      }

      if (url === '/api/tickets' && method === 'POST') {
        db.lastTicket += 1;
        const nowIso = new Date().toISOString();
        const scan = body.includeLiveScan ? buildBrowserProbe() : null;
        const diag = traceLocal(body, scan);
        const created = {
          id: `TKT-${db.lastTicket}`,
          ownerUsername: user.username,
          reporterName: body.reporterName || user.name,
          department: body.department || user.department,
          deviceName: body.deviceName || 'Perangkat Pengguna',
          urgency: body.urgency || 'Sedang',
          title: body.title,
          description: body.description,
          symptomTags: body.symptomTags || [],
          guidedAnswers: body.guidedAnswers || {},
          status: 'diagnosed',
          createdAt: nowIso,
          updatedAt: nowIso,
          assignedAdmin: null,
          resolutionNote: '',
          messages: [],
          diagnosis: diag
        };
        db.tickets.unshift(created);
        saveDB(db);
        return makeJsonResponse(201, created);
      }

      const singleMatch = url.match(/^\/api\/tickets\/([^/]+)$/);
      if (singleMatch && method === 'GET') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(singleMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        if (user.role !== 'it_admin' && t.ownerUsername !== user.username) {
          return makeJsonResponse(403, { error: 'Akses ditolak.' });
        }
        return makeJsonResponse(200, t);
      }

      const stepMatch = url.match(/^\/api\/tickets\/([^/]+)\/steps\/(\d+)$/);
      if (stepMatch && method === 'PATCH') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(stepMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        const stepNum = Number(stepMatch[2]);
        t.diagnosis.guidanceSteps = t.diagnosis.guidanceSteps.map((s) =>
          s.stepNumber === stepNum ? { ...s, completed: Boolean(body.completed) } : s
        );
        if (t.status === 'diagnosed' && t.diagnosis.guidanceSteps.some((s) => s.completed)) {
          t.status = 'in_progress';
        }
        t.updatedAt = new Date().toISOString();
        saveDB(db);
        return makeJsonResponse(200, t);
      }

      const escMatch = url.match(/^\/api\/tickets\/([^/]+)\/escalate$/);
      if (escMatch && method === 'POST') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(escMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        const reason = String(body.reason || '').trim() || 'Memohon bantuan tindak lanjut Teknisi IT.';
        t.status = 'escalated';
        t.resolutionNote = reason;
        t.updatedAt = new Date().toISOString();
        db.lastMsg += 1;
        t.messages.push({
          id: `MSG-${db.lastMsg}`,
          senderUsername: user.username,
          senderName: user.name,
          senderRole: user.role,
          type: 'escalation',
          message: reason,
          createdAt: t.updatedAt
        });
        db.lastNotif += 1;
        db.notifications.unshift({
          id: `NTF-${db.lastNotif}`,
          targetRole: 'it_admin',
          targetUsername: null,
          ticketId: t.id,
          type: 'escalation',
          title: `🚨 Eskalasi Tiket (${t.urgency}): ${t.id}`,
          body: `${t.reporterName} mengeskalasi "${t.title}" — ${reason.slice(0, 80)}`,
          readBy: [],
          createdAt: t.updatedAt
        });
        saveDB(db);
        return makeJsonResponse(200, t);
      }

      const replyMatch = url.match(/^\/api\/tickets\/([^/]+)\/replies$/);
      if (replyMatch && method === 'POST') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(replyMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        const nowIso = new Date().toISOString();
        db.lastMsg += 1;
        t.messages.push({
          id: `MSG-${db.lastMsg}`,
          senderUsername: user.username,
          senderName: user.name,
          senderRole: user.role,
          type: 'reply',
          message: String(body.message || '').trim(),
          createdAt: nowIso
        });
        if (user.role === 'it_admin') {
          t.assignedAdmin = user.name;
          t.status = body.newStatus || 'it_handling';
          if (t.ownerUsername !== user.username) {
            db.lastNotif += 1;
            db.notifications.unshift({
              id: `NTF-${db.lastNotif}`,
              targetRole: null,
              targetUsername: t.ownerUsername,
              ticketId: t.id,
              type: 'it_reply',
              title: `💬 Balasan Teknisi IT pada ${t.id}`,
              body: `${user.name}: "${String(body.message || '').slice(0, 100)}"`,
              readBy: [],
              createdAt: nowIso
            });
          }
        } else {
          db.lastNotif += 1;
          db.notifications.unshift({
            id: `NTF-${db.lastNotif}`,
            targetRole: 'it_admin',
            targetUsername: null,
            ticketId: t.id,
            type: 'user_reply',
            title: `📩 Balasan Pelapor pada ${t.id}`,
            body: `${user.name}: "${String(body.message || '').slice(0, 100)}"`,
            readBy: [],
            createdAt: nowIso
          });
        }
        t.updatedAt = nowIso;
        saveDB(db);
        return makeJsonResponse(200, t);
      }

      const statusMatch = url.match(/^\/api\/tickets\/([^/]+)\/status$/);
      if (statusMatch && method === 'PATCH') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(statusMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        t.status = body.status;
        if (body.resolutionNote !== undefined) t.resolutionNote = body.resolutionNote;
        t.updatedAt = new Date().toISOString();
        saveDB(db);
        return makeJsonResponse(200, t);
      }

      const retraceMatch = url.match(/^\/api\/tickets\/([^/]+)\/retrace$/);
      if (retraceMatch && method === 'POST') {
        const t = db.tickets.find((x) => x.id === decodeURIComponent(retraceMatch[1]));
        if (!t) return makeJsonResponse(404, { error: 'Tiket tidak ditemukan.' });
        t.diagnosis = traceLocal(t, buildBrowserProbe());
        t.updatedAt = new Date().toISOString();
        saveDB(db);
        return makeJsonResponse(200, t);
      }

      return makeJsonResponse(404, { error: 'Endpoint lokal tidak ditemukan.' });
    }
  };
})();
