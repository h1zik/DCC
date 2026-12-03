/**
 * Changelog / Update Log DCC — sumber data tunggal.
 *
 * CARA MENAMBAH ENTRY (dibaca semua pengguna):
 *  1. Tambahkan objek baru di PALING ATAS array `CHANGELOG_ENTRIES`
 *     (urutan harus terbaru → terlama; UI & badge "baru" mengandalkan ini).
 *  2. `id` harus unik & stabil — gunakan pola `YYYY-MM-DD-slug`. Jangan
 *     pernah mengubah/menghapus `id` lama, karena dipakai untuk melacak
 *     entry mana yang sudah dilihat tiap pengguna (localStorage).
 *  3. Isi `date` dengan tanggal rilis (format `YYYY-MM-DD`).
 *  4. Pilih `category`: "new" | "improved" | "fixed".
 *  5. (Opsional) `roles` membatasi badge & relevansi ke peran tertentu;
 *     kosongkan untuk semua peran. (Opsional) `highlights` untuk poin ringkas.
 *
 * File ini ikut ter-deploy bersama commit fitur, jadi changelog otomatis
 * ter-update begitu perubahan di-push & di-deploy. Tidak perlu DB/admin UI.
 */

export type ChangelogCategory = "new" | "improved" | "fixed";

export interface ChangelogEntry {
  /** Unik & stabil. Pola: `YYYY-MM-DD-slug`. Jangan diubah setelah rilis. */
  id: string;
  /** Tanggal rilis `YYYY-MM-DD`. */
  date: string;
  /** Judul singkat fitur/perubahan. */
  title: string;
  category: ChangelogCategory;
  /** Penjelasan 1–3 kalimat untuk pengguna non-teknis. */
  description: string;
  /** Poin ringkas opsional. */
  highlights?: string[];
}

/**
 * Daftar perubahan — TERBARU DI ATAS.
 */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: "2026-12-03-mcp-draf-jurnal-finance",
    date: "2026-12-03",
    title: "Claude kini bisa menyiapkan draf jurnal Finance",
    category: "new",
    description:
      "Lewat koneksi DCC di Claude, tim Finance bisa meminta Claude menginput jurnal. Jurnal dari Claude selalu masuk sebagai draf dan tidak memengaruhi laporan sampai tim Finance memeriksa lalu mempostingnya di DCC.",
    highlights: [
      "Draf muncul di Keuangan > Jurnal, bagian Draf belum diposting, dengan pembuat \"Claude (MCP)\"",
      "Posting tetap hanya bisa dilakukan tim Finance di DCC; Claude tidak bisa memposting maupun membalik jurnal",
      "Nomor referensi yang sama tidak akan menghasilkan dua jurnal, jadi aman bila permintaan terkirim ulang",
      "Jurnal yang tidak seimbang, akun yang tidak dikenal, dan tanggal di periode tutup buku langsung ditolak",
      "Claude bisa menghapus draf buatannya sendiri bila salah; jurnal buatan tim tidak bisa disentuh",
      "Baris hutang dan piutang usaha tetap diinput di DCC karena membutuhkan data tagihan",
      "Daftar draf kini menampilkan siapa pembuat tiap draf",
    ],
  },
  {
    id: "2026-12-03-nonaktifkan-akun",
    date: "2026-12-03",
    title: "Admin kini bisa menonaktifkan akun karyawan yang sudah keluar",
    category: "new",
    description:
      "Di halaman Pengguna, CEO dan Administrator bisa menonaktifkan akun tanpa menghapusnya. Akun yang dinonaktifkan langsung dikeluarkan dari semua perangkat dan tidak bisa login lagi, sementara tugas, komentar, chat, dan datanya tetap utuh.",
    highlights: [
      "Tombol Nonaktifkan dan Aktifkan kembali di tiap baris pengguna, lengkap dengan filter Aktif / Nonaktif",
      "Berlaku seketika: sesi yang sedang terbuka ikut diputus, tidak menunggu sampai kedaluwarsa",
      "Link publik dokumen yang dibuat akun itu tidak bisa dibuka selama akunnya nonaktif",
      "Akun nonaktif tidak lagi menerima notifikasi dan tidak muncul saat memilih anggota room, peserta jadwal, atau penerima pesan baru",
      "Mereset kata sandi pengguna dari halaman ini kini juga memutus sesi lamanya",
    ],
  },
  {
    id: "2026-12-02-carousel-slide-video",
    date: "2026-12-02",
    title: "Carousel di Content Plan kini bisa berisi slide video",
    category: "improved",
    description:
      "Slide carousel sekarang boleh berupa video (misalnya MP4), tidak hanya gambar. Gambar dan video bisa dicampur dalam satu carousel dan diurutkan seperti biasa.",
    highlights: [
      "Unggah video lewat tombol Pilih file atau tarik langsung ke area slide",
      "Slide video tampil dengan cuplikan gambarnya di storyboard dan bisa diputar di preview",
      "Video yang dilampirkan di tugas design carousel ikut masuk ke Content Plan saat tugas selesai",
      "Batas ukuran yang tertulis kini 300 MB per file, sesuai batas yang memang berlaku",
      "Unduhan zip berisi banyak video kini lebih ringan dan stabil",
    ],
  },
  {
    id: "2026-12-02-mcp-rincian-transaksi-finance",
    date: "2026-12-02",
    title: "Claude kini bisa membaca rincian transaksi Finance untuk rekonsiliasi bank",
    category: "new",
    description:
      "Koneksi DCC di Claude sekarang memberi rincian uang masuk dan uang keluar per transaksi, bukan hanya angka total per bulan. Tim Finance bisa mencocokkan mutasi m-banking dengan catatan DCC satu per satu.",
    highlights: [
      "Daftar akun kas dan bank beserta saldonya",
      "Mutasi per transaksi lengkap dengan tanggal, nomor jurnal, nominal, memo, akun lawan, dan pihak terkait",
      "Saldo awal dan saldo akhir periode untuk dibandingkan dengan rekening koran",
      "Transfer antar rekening dan jurnal pembalik ditandai supaya tidak membingungkan",
      "Hanya membaca data: tidak ada catatan Finance yang berubah",
    ],
  },
  {
    id: "2026-11-21-product-discovery-detail-shopee",
    date: "2026-11-21",
    title: "Product Discovery Shopee kini mengambil detail lengkap tiap produk",
    category: "improved",
    description:
      "Pencarian Shopee di Product Discovery sekarang membuka halaman tiap produk, jadi detailnya ikut tersimpan dan tampil di halaman detail produk. Karena itu pencarian Shopee berjalan lebih lama dari sebelumnya.",
    highlights: [
      "Deskripsi, brand, jalur kategori, spesifikasi, varian, dan galeri gambar tampil di halaman detail produk",
      "Rentang harga antar varian dan sebaran rating ditampilkan bila tersedia",
      "Waktu pencarian sekitar 10 detik per produk: 50 produk kurang lebih 8 menit",
      "Pencarian yang terhenti karena batas waktu tetap menyimpan produk yang sudah terkumpul",
      "Angka terjual tetap dihitung bila Shopee menampilkannya; bila tidak, kolomnya kosong",
      "Hasil pencarian lama tidak berubah; jalankan ulang untuk mendapat detailnya",
    ],
  },
  {
    id: "2026-11-21-riset-langsung-apify",
    date: "2026-11-21",
    title: "Riset Shopee, Tokopedia, TikTok Shop, Instagram, dan TikTok kini langsung lewat Apify",
    category: "improved",
    description:
      "Semua pengambilan data riset untuk kelima platform ini di Dominatus Lab sekarang langsung memakai Apify, tidak lagi mencoba scraper VPS lebih dulu. Berlaku di Research Hub, Brand Hub, dan Marketplace SEO.",
    highlights: [
      "Competitor Tracker, Product Discovery, Review Intelligence, Keyword Intel, dan Social Listening langsung ke Apify untuk kelima platform",
      "Tokopedia kini punya jalur Apify sendiri untuk pencarian, produk toko, detail produk, dan review",
      "Label Sumber data menampilkan Apify sebagai sumber utama, bukan lagi sebagai cadangan",
      "Data lama yang diambil lewat VPS tetap berlabel VPS",
      "Lazada, Female Daily, Sociolla, dan Pinterest tidak berubah",
    ],
  },
  {
    id: "2026-11-18-lampiran-campaign",
    date: "2026-11-18",
    title: "Campaign di kalender ruangan kini bisa dilampiri file dan tautan",
    category: "improved",
    description:
      "Brief, deck, rate card, dan dokumen lain sekarang bisa ditaruh langsung di campaign-nya. Buka campaign di view Kalender, lalu pakai bagian Lampiran di panelnya.",
    highlights: [
      "Unggah beberapa file sekaligus, atau seret file ke panel campaign: PDF, Word, Excel, PowerPoint, gambar, video, dan zip",
      "Tempel tautan Google Docs, Drive, atau Canva sebagai lampiran, dengan judul sendiri bila perlu",
      "PDF dan gambar terbuka langsung di tab baru, file lain bisa diunduh",
      "Lampiran bisa ditambahkan sejak membuat campaign baru; file dikirim begitu campaign disimpan",
      "Hanya anggota ruangan yang bisa membuka lampiran campaign",
      "Jumlah lampiran terlihat di daftar campaign di panel kanan kalender",
    ],
  },
  {
    id: "2026-11-12-kalender-campaign",
    date: "2026-11-12",
    title: "Kalender ruangan kini untuk merencanakan campaign brand",
    category: "improved",
    description:
      "View Kalender di ruangan dirombak menjadi papan perencanaan campaign. Campaign tampil sebagai pita berwarna yang merentang di kalender, aktivitas seperti shoot, posting, dan live bisa dikaitkan ke campaign, dan tanggal penting ikut terlihat. Acara lama tetap ada dan tidak berubah.",
    highlights: [
      "Campaign baru: nama, rentang tanggal, warna, status, objective, channel, PIC, budget, dan target KPI",
      "Tiga tampilan: Bulan, Linimasa untuk membandingkan rentang antar campaign, dan Agenda yang nyaman di ponsel",
      "Aktivitas punya jenis (Produksi, Posting, Live, Promo, KOL, dan lainnya) dan bisa ditandai selesai, progresnya terlihat per campaign",
      "Seret aktivitas ke tanggal lain di tampilan Bulan; di Linimasa, geser pita campaign atau tarik ujungnya untuk mengubah durasi",
      "Klik tanggal untuk melihat semua isinya, termasuk yang dulu tersembunyi di balik +N lainnya",
      "Lapisan yang bisa dimatikan: tanggal merah, tanggal kembar, periode gajian, jadwal posting Content Plan, dan jadwal KOL brand bagi yang punya akses KOL Hub",
      "Panel Berikutnya menghitung mundur ke campaign dan momen terdekat, misalnya H-30 menuju 12.12",
      "Jam aktivitas kini selalu ditulis dalam WIB",
    ],
  },
  {
    id: "2026-11-10-content-plan-view",
    date: "2026-11-10",
    title: "Content Plan bisa ditambahkan sebagai view, tampilannya dirapikan",
    category: "new",
    description:
      "Manager ruangan kini bisa menambah Content Plan lewat Tambah view di ruangan mana pun, termasuk ruangan tim dan HQ. Setiap view punya tabel, Gantt, dan simulasi feed sendiri, jadi akun atau campaign berbeda bisa dijadwalkan terpisah. Halaman Content Plan juga dirapikan agar jadwal dua minggu ke depan terbaca sekilas.",
    highlights: [
      "Tambah view, pilih Content Plan: konten, urutan, dan profil feed tiap view terpisah dari Content Plan bawaan ruangan",
      "Ritme posting: strip dua minggu yang menunjukkan hari kosong, hari padat, dan jam yang bentrok; klik satu hari untuk menyaring tabel",
      "Ringkasan tahap (Belum mulai, Dikerjakan, Tertahan, Selesai) bisa diklik untuk menyaring, lengkap dengan tombol arsipkan yang selesai",
      "Centang konten untuk memunculkan bar Buat tugas Kanban (Copy, Design, atau keduanya)",
      "Gantt: bar Copy dan Design lebih tebal dan berlabel, legenda warna status, tombol lompat ke konten yang lewat tenggat, hari Minggu dan awal bulan lebih mudah dikenali",
      "Feed: pengaturan dipecah jadi tab Di luar feed, Aturan, dan Profil yang ikut menempel saat menggulir; menu tile kini terlihat di layar sentuh",
      "Tombol Baris baru berganti nama menjadi Tambah konten",
    ],
  },
  {
    id: "2026-11-10-account-modes",
    date: "2026-11-10",
    title: "Mode akun: satu akun untuk beberapa peran",
    category: "new",
    description:
      "Satu akun kini bisa berpindah ke beberapa peran tanpa login ulang, misalnya dari Logistik ke Finance. Admin mengatur peran mana saja yang boleh dimasuki tiap akun di halaman Pengguna, lalu pemilik akun berpindah lewat kartu profil di sidebar.",
    highlights: [
      "Admin: centang Mode tambahan di dialog Edit pengguna",
      "Pengguna: klik kartu profil di sidebar, pilih mode, dan menu langsung berganti",
      "Hanya satu mode aktif; aksesnya sama persis dengan peran yang dipilih",
      "Peran Administrator dan CEO tidak bisa dijadikan mode tambahan",
    ],
  },
  {
    id: "2026-11-10-finance-stock-movements",
    date: "2026-11-10",
    title: "Finance: notifikasi barang masuk & keluar dari Inventori",
    category: "new",
    description:
      "Setiap barang masuk atau keluar yang dicatat tim logistik kini langsung mengirim notifikasi ke tim Finance dan masuk ke halaman baru Stock Movements. Dari sana, tombol Masukkan ke pencatatan membuat draf jurnal bertanggal mutasi, lengkap dengan keterangan produk, untuk diperiksa lalu diposting.",
    highlights: [
      "Antrean Menunggu dicatat, Sudah dicatat, dan Diabaikan",
      "Akun debit dan kredit disarankan sesuai jenis mutasi; nilai diisi Finance",
      "Mutasi yang di-void sebelum dicatat otomatis keluar dari antrean; yang sudah dijurnal memunculkan pengingat untuk dibalik",
      "Hanya mutasi baru yang masuk antrean; riwayat stok lama tidak berubah",
    ],
  },
  {
    id: "2026-11-08-research-hub-ui-foundation",
    date: "2026-11-08",
    title: "Research Hub: tampilan baru di semua modul",
    category: "improved",
    description:
      "Navigasi Research Hub kini mengikuti alur riset (temukan peluang, pahami pasar, susun strategi) dan bisa diciutkan agar tabel lebih lega. Setiap modul menampilkan status semua job dalam satu bar, daftar bisa dicari, difilter per status, dan diurutkan. Halaman detail lebih rapi, menjelaskan kenapa sebuah bagian masih kosong, dan aksi hapus atau ambil ulang kini meminta konfirmasi.",
    highlights: [
      "Overview disusun per tahap riset dengan status kesehatan data tiap modul",
      "Teks minimal 12px dan angka sejajar agar mudah dibandingkan",
      "Progress palsu diganti status nyata; loading dan pesan error per halaman",
    ],
  },
  {
    id: "2026-11-08-kimi-k3-1-pro-shopee-actors",
    date: "2026-11-08",
    title: "Semua fitur AI kini memakai Kimi K3.1 Pro & scraper Shopee baru",
    category: "improved",
    description:
      "Seluruh analisis AI (Research Hub, Brand Hub, SEO, Content) dan AI Agent kini berjalan di Kimi K3.1 Pro, termasuk analisis gambar untuk Brand Strategy dan Creative Guideline. Scraper cadangan Shopee diganti ke actor baru untuk pencarian produk, katalog toko, detail produk, dan review.",
    highlights: [
      "AI Agent memakai Kimi K3.1 Pro dengan dukungan tool",
      "Analisis visual Brand Strategy/Creative Guideline tidak lagi butuh Gemini",
      "Review Shopee diambil dari review toko lalu disaring per produk",
    ],
  },
  {
    id: "2026-10-28-content-planning-edit-sheet-storyboard",
    date: "2026-10-28",
    title: "Content Planning: form edit baru & urutan slide carousel bisa diseret",
    category: "improved",
    description:
      "Panel edit baris content planning dirombak agar lebih ringkas: bagian form bisa dilompati lewat navigasi di atas, PIC dipilih lewat chip, file bisa ditarik langsung ke area unggah, dan footer menampilkan apa yang akan terjadi saat Simpan. Untuk carousel, slide tampil sebagai storyboard yang bisa diseret untuk mengubah urutan, termasuk file baru yang belum diunggah.",
    highlights: [
      "Seret slide carousel (mouse, sentuh, atau keyboard) untuk mengatur urutan; nomor slide dan tanda Cover mengikuti.",
      "File baru bisa diselipkan di antara slide lama; urutan final disimpan saat klik Simpan.",
      "Cover di simulasi Feed tetap menunjuk gambar yang sama setelah slide diurutkan atau dihapus.",
      "Konfirmasi saat menutup panel dengan perubahan belum disimpan, dan Ctrl/Cmd+Enter untuk menyimpan.",
    ],
  },
  {
    id: "2026-10-28-seo-toolkit-reliability",
    date: "2026-10-28",
    title: "SEO Toolkit: angka yang lebih bisa dipercaya di semua modul",
    category: "fixed",
    description:
      "Hasil audit menyeluruh SEO Toolkit diperbaiki: pengecekan ranking selalu memakai data segar, kegagalan tidak lagi disamarkan sebagai hasil bagus, proses yang macet otomatis ditandai dan bisa dijalankan ulang, serta sejumlah rumus dan label diluruskan.",
    highlights: [
      "Rank Tracker: cek posisi tidak lagi memakai SERP dari cache; satu snapshot per hari WIB sehingga panah perubahan tidak hilang saat cek ulang",
      "Rank Tracker: grafik harian memakai hari WIB dan meneruskan posisi terakhir tiap keyword (tidak ada lagi lonjakan palsu); ringkasan mingguan mengabaikan keyword yang baru ditambah",
      "Rank Tracker: status sinkron terakhir tampil di proyek (termasuk jumlah keyword gagal & alasannya); cek pertama tidak lagi dihitung sebagai kenaikan",
      "Crawler: hasil tidak lagi terduplikasi saat beberapa tab/cron memproses crawl yang sama; crawl 0 halaman ditandai gagal, bukan Health 100",
      "Crawler: crawl yang tasknya hilang di DataForSEO tidak lagi berputar selamanya; hitungan isu dibedakan antara halaman bermasalah dan jenis isu",
      "On-Page Audit: audit ulang selalu segar; tanpa data DataForSEO cek title/meta/H1 tetap berjalan dan diberi label HTML-only; cek HTTPS kini benar-benar bekerja",
      "Keyword Gap: keyword Missing diverifikasi langsung ke DataForSEO bila sampel domain terpotong, atau diberi label \"dalam sampel\"",
      "Keyword Research: keyword terkait tidak lagi terbuang, keyword utama selalu punya volume/difficulty, impor dari Keyword Gap aman saat riset ulang",
      "Content Opportunities: item yang disimpan manual tidak lagi terhapus saat refresh; keyword yang sudah ranking 1–4 tidak disarankan jadi artikel baru",
      "Content Draft: tanda klaim yang perlu verifikasi tersimpan terpisah dan bisa ditandai terverifikasi; cek orisinalitas dilabeli jujur sebagai cek sampel",
      "Content Audit & GSC: penurunan klik kecil tidak lagi berlabel Stabil; perbandingan 28 hari kini setara; data GSC dibaca lengkap (paginasi)",
      "AI Visibility & Marketplace: jumlah cek gagal tampil di samping mention rate; scrape yang diblokir tidak lagi dilaporkan sebagai \"tidak ada listing\"",
      "Semua modul: proses yang terhenti >15 menit otomatis ditandai gagal dan tombol jalankan ulang aktif kembali; refresh ganda dicegah; batas waktu request DataForSEO",
      "Keamanan: URL yang di-audit diverifikasi agar tidak mengarah ke jaringan internal",
    ],
  },
  {
    id: "2026-10-21-whiteboard-ux-overhaul",
    date: "2026-10-21",
    title: "Whiteboard: dock alat baru, konektor yang menempel, dan banyak perbaikan",
    category: "improved",
    description:
      "Whiteboard ditata ulang agar lebih nyaman dipakai: alat dikumpulkan di dock bawah, garis dan panah menempel ke objek, dan sejumlah bug yang membuat perubahan hilang sudah diperbaiki.",
    highlights: [
      "Dock alat di bawah kanvas: bentuk, garis, dan pena dikelompokkan; warna sticky dipilih langsung dari dock",
      "Panah & konektor menempel ke objek dan ikut bergeser saat objeknya dipindah",
      "Menggeser frame ikut membawa isinya; frame baru tidak lagi menutupi objek di bawahnya",
      "Salin–tempel objek antarpapan, tempel teks jadi beberapa sticky sekaligus",
      "Tekan Tab saat menulis sticky untuk langsung membuat sticky berikutnya",
      "Laser pointer kini meninggalkan jejak yang terlihat semua peserta",
      "Zoom dengan cubit dua jari di tablet & layar sentuh, plus mode layar penuh",
      "Tautan langsung ke papan tertentu, judul papan bisa diedit di tempat",
      "Daftar pintasan papan tik (tekan ?) dan petunjuk di papan kosong",
      "Perbaikan: undo setelah menghapus kini benar-benar memulihkan objek di server",
      "Perbaikan: perubahan saat koneksi putus tidak lagi hilang — dikirim ulang otomatis",
      "Perbaikan: objek terkunci bisa dibuka lagi lewat klik kanan",
    ],
  },
  {
    id: "2026-10-09-documents-ux-redesign",
    date: "2026-10-09",
    title: "Dokumen: tampilan baru yang lebih mudah dicari",
    category: "improved",
    description:
      "Halaman Dokumen ruangan ditata ulang: kolom cari lebih lebar, filter yang aktif selalu terlihat, dan kartu file menampilkan jenis file dengan jelas.",
    highlights: [
      "Nama folder yang sedang dibuka kini jadi judul halaman",
      "Filter aktif tampil sebagai chip dan bisa dilepas satu per satu",
      "Kartu file non-gambar menampilkan ekstensinya (PDF, DOCX, ZIP) dengan besar",
      "Tanda favorit dan versi terlihat langsung di kartu",
      "Tampilan daftar lebih rapi: kolom sejajar dan aksi lebih ringkas",
      "Di ponsel, folder dibuka lewat panel samping agar layar tidak penuh",
      "Pencarian kini juga menampilkan folder yang cocok",
    ],
  },
  {
    id: "2026-10-09-influencer-audit-trust-v2",
    date: "2026-10-09",
    title: "Influencer Audit: skor lebih bisa dipercaya & tampilan baru",
    category: "improved",
    description:
      "Penilaian influencer kini menunjukkan seberapa pasti angkanya — rentang skor, indeks keandalan data, dan posisi di antara akun sekelas — dan halaman daftar serta detail dirombak supaya kandidat mudah dibandingkan dan keputusannya terbaca lebih dulu. Skor audit baru bisa bergeser dibanding audit lama; audit lama ditandai \"Metode lama\" — jalankan Audit ulang untuk skor terbaru.",
    highlights: [
      "Rentang skor (kemungkinan terendah–tertinggi) dan vonis terbaik hanya untuk angka yang tetap bagus walau sampelnya diacak ulang",
      "Indeks keandalan 0–100 dengan rincian faktornya",
      "Data yang tidak ada (mis. view) tidak lagi diberi nilai netral — bobotnya dibagi ke komponen yang terukur",
      "Sampel post yang tipis ditarik ke median tier; feed vs Reels hanya dipisah bila selisihnya nyata",
      "Benchmark dikalibrasi dengan akun sekelas yang pernah diaudit, plus persentil ER",
      "Sinyal baru: lonjakan follower tanpa konten yang menjelaskannya",
      "Daftar berbentuk tabel peringkat, dengan fitur bandingkan 2–4 influencer",
      "Detail: vonis & alasannya di atas, bukti di tab Performa, Keaslian, Keamanan merek, Post, Riwayat, Metodologi",
    ],
  },
  {
    id: "2026-10-07-kol-hub-edit-schedule",
    date: "2026-10-07",
    title: "KOL Hub: isi jadwal bisa diedit",
    category: "improved",
    description:
      "Setiap jadwal KOL — termasuk yang sudah tayang — kini bisa diedit lengkap — akun, placement, jenis endorse, tujuan, tanggal, brief, PIC, produk, dan nominal — langsung dari halaman detail jadwal.",
    highlights: [
      "Tombol baru \"Edit jadwal\" di halaman detail jadwal",
      "Nominal masih bisa diubah selama belum disetujui; kenaikan dicek ke sisa budget",
      "Setelah disetujui, nominal terkunci karena pengajuan dana sudah masuk Finance",
      "Setelah link post dicatat, akun terkunci karena metriknya milik akun itu",
    ],
  },
  {
    id: "2026-09-27-kol-hub-analytics-spk-finance",
    date: "2026-09-27",
    title: "KOL Hub: analytics, SPK otomatis, dan pembayaran lewat Finance",
    category: "new",
    description:
      "Fee KOL kini mengalir ke Finance secara otomatis, kontrak kerja sama (SPK) terisi sendiri dari data jadwal, dan performa endorsement bisa dibedah per KOL, campaign, produk, kategori, brief, PIC, tier, dan platform.",
    highlights: [
      "Jadwal yang disetujui otomatis menjadi pengajuan dana di Finance › Expense Approvals (akun Beban pemasaran & iklan); status bayar di KOL Hub selalu mengikuti Finance",
      "Jadwal yang dibatalkan menarik pengajuan dananya bila belum dibayar",
      "Halaman Analytics: views, FYP rate, CPM, CPV, views per Rp1.000, biaya & yang sudah dibayar, dibanding periode sebelumnya, plus KOL baru / repeat / tidak terpakai",
      "Template SPK dengan 35 variabel (data KOL, rekening, campaign, jadwal, fee + terbilang); buat PDF, tandai terkirim, dan unggah salinan bertanda tangan — jadwal otomatis jadi Siap tayang",
      "Data KOL Hub bisa ditanyakan ke AI Agent & MCP (tanpa data pribadi KOL)",
    ],
  },
  {
    id: "2026-09-27-kol-hub-tracking-rate-card",
    date: "2026-09-27",
    title: "KOL Hub: performa post otomatis & rekomendasi rate card",
    category: "new",
    description:
      "Setelah link post dicatat, views, likes, komentar, dan share diambil otomatis setiap hari. KOL Hub juga menghitung harga wajar tiap akun dari median views-nya, sehingga rate yang diminta KOL langsung terlihat wajar atau kemahalan.",
    highlights: [
      "Grafik views per hari, puncak kenaikan, momentum, dan penanda FYP (views melewati ambang, default 1 juta)",
      "CPV, CPM, dan views per Rp1.000 untuk setiap jadwal, juga di kolom daftar jadwal",
      "Harga wajar = median views ÷ 1.000 × CPM acuan per tier; tampil di profil KOL, form KOL, dan schedule builder lengkap dengan tombol “Pakai harga wajar”",
      "Approver bisa mengatur CPM acuan, batas bawah/atas, ambang FYP, dan lama pelacakan di Master data › Rate card & FYP",
      "Tombol “Sinkron sekarang” untuk mengambil metrik terbaru tanpa menunggu jadwal harian",
    ],
  },
  {
    id: "2026-09-27-kol-hub-fondasi",
    date: "2026-09-27",
    title: "KOL Hub: kelola endorsement KOL dari database sampai jadwal tayang",
    category: "new",
    description:
      "Modul baru di Dominatus Lab untuk mengurus kerja sama KOL tanpa spreadsheet: database KOL milik sendiri, campaign dengan budget, jadwal endorsement per konten, approval, dan kalender tayang. Akses diatur di menu Roles & Access: centang “KOL Hub”, dan “KOL Hub — Approver” untuk yang boleh menyetujui.",
    highlights: [
      "Database KOL dengan banyak akun Instagram/TikTok per orang, rate card per akun, rekening, dan status aktif/blacklist — perubahan pada KOL aktif menunggu approval",
      "Hasil Audit Influencer Brand Hub (verdict keaslian, follower, median views) langsung tampil di profil KOL dan di kartu approval",
      "Buat jadwal sekali untuk brand + campaign + KOL, lalu tambahkan beberapa slot konten; total biaya dicek terhadap sisa budget secara langsung",
      "Approver menyetujui atau menolak per slot atau sekaligus; pengaju tidak bisa menyetujui pengajuannya sendiri",
      "Catat link post, status kirim produk, dan lihat semua jadwal di kalender WIB",
      "Tombol “Tambah ke KOL Hub” di KOL Radar dan Audit Influencer",
    ],
  },
  {
    id: "2026-09-26-keuangan-tampilan-overview-coa-jurnal",
    date: "2026-09-26",
    title: "Tampilan baru Financial Overview, Chart of Accounts, dan Jurnal",
    category: "improved",
    description:
      "Tiga halaman keuangan ditata ulang agar lebih cepat dibaca dan dipakai. Menu modul di atas konten dihapus karena sudah ada di sidebar. Data dan cara kerja pembukuan tidak berubah.",
    highlights: [
      "Financial Overview menampilkan laba rugi bulan ini sebagai Pendapatan − Beban = Laba bersih, lengkap dengan margin, posisi kas, dan daftar hal yang perlu ditindaklanjuti",
      "Chart of Accounts kini menampilkan saldo tiap akun dan subtotal per kelompok; klik Aktiva, Kewajiban, Ekuitas, Pendapatan, atau Beban untuk menyaring",
      "Daftar jurnal bisa dicari dan disaring per status atau bulan; draf tampil di atas dan jurnal posted dikelompokkan per hari",
      "Editor jurnal punya bar keseimbangan debit–kredit di bawah layar, dan posting maupun hapus draf kini meminta konfirmasi",
      "Audit Log kini ada di sidebar",
    ],
  },
  {
    id: "2026-09-26-keuangan-rekening-dari-coa",
    date: "2026-09-26",
    title: "Rekening bank kini diatur dari Chart of Accounts",
    category: "improved",
    description:
      "Menu “Rekonsiliasi bank” dihapus. Akun Aktiva yang dicentang “Akun kas / arus kas” di Chart of Accounts kini otomatis jadi rekening yang bisa dipilih saat bayar hutang, terima piutang, mencairkan pengajuan dana, dan transfer. Rekening dan data yang sudah ada tidak berubah.",
    highlights: [
      "Saat menambah akun kas/bank baru, isi institusi, nomor rekening, dan saldo awal langsung di form akun — saldo awal dijurnal otomatis ke Modal pemilik",
      "Akun kas lama yang belum terdaftar sebagai rekening cukup dibuka lalu disimpan ulang (biarkan saldo awal 0 bila sudah pernah dijurnal)",
      "Label “Rekening” di kolom Arus kas menandai akun yang sudah bisa dipilih di pembayaran",
      "Impor mutasi CSV ikut dihapus karena pencocokannya belum pernah tersedia; mutasi yang sudah diimpor tetap tersimpan",
    ],
  },
  {
    id: "2026-09-26-content-plan-usage-tofu-mofu-bofu",
    date: "2026-09-26",
    title: "Content Plan: label Usage jadi TOFU / MOFU / BOFU",
    category: "improved",
    description:
      "Kolom Usage di Content Planning kini memakai istilah funnel TOFU, MOFU, dan BOFU menggantikan Awareness, Consideration, dan Conversion. Data lama tidak berubah, hanya tampilannya.",
    highlights: [
      "TOFU = Awareness, MOFU = Consideration, BOFU = Conversion.",
      "Berlaku di tabel, form, filter, badge, dan saran jam posting.",
    ],
  },
  {
    id: "2026-09-21-keuangan-ekspor-jejak-audit",
    date: "2026-09-21",
    title: "Keuangan: ekspor CSV, jejak audit yang bisa dibaca, dan bukti susulan",
    category: "new",
    description:
      "Tiga hal yang biasa diminta akuntan eksternal dan auditor kini tersedia di modul Keuangan. Tidak ada data lama yang diubah — semuanya penambahan.",
    highlights: [
      "Ekspor CSV: tombol “Ekspor CSV” di halaman Laporan dan Buku Besar — neraca saldo, laba rugi, neraca, buku besar, seluruh jurnal terposting, serta daftar hutang & piutang. Angkanya sama persis dengan yang tampil di layar dan bisa dibuka di Excel",
      "Menu baru “Audit Log”: daftar siapa melakukan apa dan kapan, bisa difilter per tanggal dan jenis aksi, serta diekspor. Sebelumnya catatan ini tersimpan tetapi tidak bisa dilihat siapa pun",
      "Jejak audit kini mencakup jauh lebih banyak aksi: perubahan akun (dengan nilai sebelum → sesudah), tagihan & invoice baru, pembayaran, anggaran, kurs, rekening & impor mutasi bank, transfer, aset tetap & penyusutan, serta pengajuan/persetujuan/pembayaran pengeluaran",
      "Bukti susulan: lampiran kini bisa ditambahkan ke jurnal yang SUDAH diposting (mis. pembayaran hutang, transfer) — sebelumnya hanya bisa saat draf. Penambahan ini tercatat di jejak audit; menghapus lampiran tetap hanya bisa saat draf",
      "Transfer antar rekening kini ditolak bila kedua rekening memakai akun buku yang sama, dan nominalnya divalidasi seperti form lain",
      "Catatan: jejak audit yang lebih lengkap berlaku untuk aktivitas mulai sekarang; aktivitas lama tidak dibuat-buat catatannya",
    ],
  },
  {
    id: "2026-09-21-keuangan-perbaikan-akurasi",
    date: "2026-09-21",
    title: "Keuangan: perbaikan akurasi laporan & form hutang-piutang",
    category: "fixed",
    description:
      "Serangkaian perbaikan hasil audit modul Keuangan. Tidak ada data jurnal, tagihan, invoice, atau pembayaran lama yang diubah — hanya cara sistem membaca dan menampilkannya. Beberapa angka TAMPILAN bisa bergeser (lihat poin bertanda ⚠️), tetapi saldo akun, laba rugi, dan neraca tetap sama.",
    highlights: [
      "⚠️ Laporan Arus Kas: pelunasan hutang usaha dan penerimaan piutang kini masuk “Aktivitas operasi”. Sebelumnya keliru tampil sebagai “pendanaan” dan “investasi”. Total kas masuk/keluar tidak berubah, hanya pengelompokannya",
      "⚠️ “Bulan berjalan” dan batas tanggal laporan kini seragam memakai kalender WIB — sebelumnya antara pukul 00.00–07.00 WIB tanggal 1, sebagian layar masih menganggap bulan lalu",
      "⚠️ Anggaran vs realisasi di halaman Anggaran, PDF bulanan, dashboard CEO, dan asisten AI kini dihitung oleh satu rumus yang sama; PDF per-brand hanya menampilkan anggaran brand itu",
      "Impor mutasi bank: tanggal format dd/mm/yyyy dengan hari 1–12 (mis. 05/01/2026) kini terbaca 5 Januari, bukan 1 Mei. Mutasi yang SUDAH diimpor tidak diubah — mohon cek ulang impor lama bila perlu",
      "Hutang & piutang: kini bisa mengisi nomor dan tanggal tagihan/invoice, serta tanggal pembayaran/penerimaan (sebelumnya selalu tercatat “hari ini”)",
      "Aging piutang kini tampil di tab Piutang; label aging diperjelas (“Belum jatuh tempo”, “Lewat 1–30 hari”, dst.)",
      "Chart of Accounts: tipe akun yang sudah punya jurnal terposting tidak bisa diubah lagi, agar histori tidak berpindah antara Neraca dan Laba Rugi",
      "Akun kontrol hutang/piutang kini dikenali dari tandanya di Chart of Accounts, bukan dari kode 2000/1200 — mengganti kode akun tidak lagi mematikan pencatatan tagihan",
      "Dashboard: status “Rekonsiliasi Pending” disembunyikan sementara karena fitur pencocokan mutasi belum tersedia",
    ],
  },
  {
    id: "2026-09-21-laporan-keuangan-bulanan-pdf",
    date: "2026-09-21",
    title: "Laporan keuangan bulanan siap presentasi (PDF)",
    category: "new",
    description:
      "Tim Finance kini bisa membuat laporan keuangan per bulan dengan satu tombol. Hasilnya dokumen PDF A4 yang rapi — lengkap dengan sampul, ringkasan, tabel, dan grafik — sehingga bisa langsung dipresentasikan atau dicetak tanpa perlu disusun ulang di aplikasi lain.",
    highlights: [
      "Tombol “Laporan Bulanan (PDF)” ada di Dashboard Keuangan dan halaman Laporan — pilih bulan dan cakupan (semua brand atau satu brand), lalu unduh",
      "Isi lengkap: ringkasan eksekutif, laba rugi, neraca, arus kas, laba rugi per brand, anggaran vs realisasi, umur piutang & hutang, rekap pajak, dan lampiran neraca saldo",
      "Sorotan otomatis: kalimat ringkas seperti “Pendapatan naik 12,4% dibanding bulan lalu” atau “2 pos anggaran terlampaui”, dihitung langsung dari angka",
      "Setiap angka dibandingkan dengan bulan sebelumnya, dilengkapi grafik tren 6 bulan",
      "Laporan ditandai FINAL bila periode sudah dikunci, atau DRAFT bila belum — plus lembar pengesahan untuk tanda tangan",
    ],
  },
  {
    id: "2026-09-21-ceo-akses-administrator",
    date: "2026-09-21",
    title: "CEO kini punya semua menu & fitur Administrator",
    category: "improved",
    description:
      "Sebelumnya beberapa menu hanya bisa dibuka akun Administrator, sehingga CEO harus meminta bantuan admin untuk hal seperti menambah pengguna atau mengatur brand. Sekarang akun CEO mewarisi seluruh akses Administrator, di samping menu eksekutifnya sendiri.",
    highlights: [
      "Menu baru di sidebar CEO: Home, Dominatus Lab, Brands, Users, Roles & Access, dan App Settings",
      "CEO bisa menambah, mengubah, mereset kata sandi, dan menghapus pengguna, serta mengelola peran & akses Lab per orang",
      "Seluruh modul Dominatus Lab (Brand & Creative Hub, Research Hub, SEO Toolkit, Content Studio) terbuka untuk CEO",
      "Diperbaiki: menu Gamifikasi di sidebar CEO sebelumnya memantul kembali ke Executive Overview — kini terbuka normal",
      "Perlindungan lama tetap berlaku: akun CEO tidak bisa dihapus atau diubah perannya, dan tidak ada yang bisa mengubah akses akunnya sendiri",
    ],
  },
  {
    id: "2026-09-20-finance-pesan-pribadi",
    date: "2026-09-20",
    title: "Pesan pribadi kini tersedia untuk akun Finance",
    category: "new",
    description:
      "Sebelumnya akun Finance tidak punya akses ke pesan pribadi dan tidak muncul di daftar kontak. Sekarang tim Finance bisa berkirim pesan 1:1 dengan seluruh tim — misalnya untuk menanyakan pengajuan dana atau bukti transaksi — langsung dari tombol pesan di pojok kanan atas.",
    highlights: [
      "Tombol Pesan pribadi (dengan penanda belum dibaca) muncul di header semua halaman Finance",
      "Akun Finance kini bisa dipilih sebagai kontak saat memulai percakapan baru",
      "Semua fitur chat ikut tersedia: lampiran, pencarian riwayat, arsip media/file/tautan, dan notifikasi",
      "Diperbaiki: akun Market Analyst kini juga muncul di daftar kontak — sebelumnya mereka bisa memakai chat tetapi tidak bisa dihubungi lebih dulu oleh orang lain",
    ],
  },
  {
    id: "2026-09-20-voice-call-soundboard",
    date: "2026-09-20",
    title: "Voice call: soundboard, reaksi, angkat tangan, dan tampilan baru",
    category: "new",
    description:
      "Voice call di Team Chat kini punya soundboard ala Discord — tekan satu pad dan semua orang di call mendengarnya — plus reaksi emoji, angkat tangan, dan tampilan peserta yang lebih hidup.",
    highlights: [
      "Soundboard: 9 suara bawaan (airhorn, ba dum tss, sad trombone, tepuk tangan, dst.) dan suara khas ruangan yang bisa diunggah sendiri (MP3/WAV, maks. 10 detik)",
      "Volume soundboard diatur per orang, bisa dibisukan, dan otomatis senyap saat Anda memakai mode Tuli; mode Pratinjau untuk mendengar suara tanpa mengirimnya",
      "Tile peserta baru: foto profil dengan aura yang membesar mengikuti suara, tanda mic mati, koneksi lemah, dan siapa yang sedang memutar suara",
      "Reaksi emoji yang melayang di layar dan tombol angkat tangan untuk minta giliran bicara",
      "Durasi call, jumlah orang, kualitas koneksi, dan peringatan saat sambungan terputus sementara",
      "Klik tile siapa pun untuk memperbesarnya, dan tombol layar penuh untuk share screen/kamera",
      "Nada saat ada yang masuk/keluar dan saat mic dinyalakan/dimatikan (bisa dimatikan di Pengaturan suara), plus meter level mic untuk uji suara",
      "Pintasan keyboard: Ctrl+Shift+M untuk mic, Ctrl+Shift+D untuk tuli",
    ],
  },
  {
    id: "2026-09-20-kelompok-fase-tidak-muncul-lagi",
    date: "2026-09-20",
    title: "Kelompok & fase yang dihapus tidak muncul lagi sendiri",
    category: "fixed",
    description:
      "Di ruangan HQ/Team, kelompok seperti Market Research, Product Development, dst. bisa muncul kembali setelah dihapus — dipicu saat ada anggota ruangan yang ditambah atau diubah — dan tugas di tab \"Umum\" ikut berpindah ke kelompok Market Research. Sekarang kelompok yang dihapus tetap terhapus.",
    highlights: [
      "Ruangan HQ/Team tidak lagi dibuatkan kelompok bawaan secara otomatis, dan tugas di tab \"Umum\" tidak dipindahkan",
      "Di ruangan brand, fase proses bawaan yang sengaja dihapus tidak dibuat ulang selama ruangan masih punya minimal satu fase",
      "Jika kelompok bawaan terlanjur muncul, hapus sekali lagi — tugas di dalamnya otomatis kembali ke tab \"Umum\"",
    ],
  },
  {
    id: "2026-09-20-pesan-pribadi-cari-arsip",
    date: "2026-09-20",
    title: "Pesan pribadi: cari riwayat chat & arsip media, file, tautan",
    category: "new",
    description:
      "Pesan pribadi kini bisa dicari sampai pesan paling lama, dan semua foto, dokumen, serta tautan yang pernah dikirim terkumpul di satu panel — tidak perlu lagi menggulir ke atas. Tampilan chat juga dirapikan agar lebih nyaman dibaca.",
    highlights: [
      "Cari di percakapan (tombol kaca pembesar atau Ctrl+F): mencari isi pesan dan nama file di seluruh riwayat, lalu klik hasil untuk melompat ke pesannya",
      "Arsip percakapan: tab Media, File, dan Tautan yang dikelompokkan per bulan, masing-masing dengan tombol \"Lihat di chat\"",
      "Klik kutipan balasan kini selalu membawa ke pesan aslinya, termasuk pesan yang sangat lama",
      "Gambar terbuka di penampil dalam aplikasi (geser antar gambar, unduh) dan video bisa diputar langsung di chat",
      "Tombol ke pesan terbaru dengan jumlah pesan baru saat Anda sedang membaca riwayat, plus pembatas \"Pesan baru\" ketika membuka chat",
      "Seret & lepas file ke area chat untuk melampirkan, dan salin teks pesan dari menu pesan",
      "Gelembung chat lebih ringkas: jam di tiap pesan, aksi muncul saat kursor diarahkan, status Terkirim/Dibaca di bawah pesan terakhir",
    ],
  },
  {
    id: "2026-09-20-executive-overview-diperkaya",
    date: "2026-09-20",
    title: "Executive overview lebih kaya: 4 kategori barang keluar, keuangan, tren & tim",
    category: "improved",
    description:
      "Dashboard CEO kini memecah barang keluar menjadi Penjualan, Sampling, Retur, dan Rusak/expired (sebelumnya retur & rusak ikut terhitung sebagai penjualan), serta menambah ringkasan keuangan, tren mingguan, performa SKU, dan kesehatan tim dalam satu halaman.",
    highlights: [
      "Pilihan rentang 30 / 90 / 180 hari untuk data barang keluar, lengkap dengan perbandingan terhadap periode sebelumnya",
      "Grafik tren mingguan per kategori + komposisi, dan breakdown per brand dengan rasio sampling",
      "Ringkasan keuangan bulan berjalan: pendapatan, beban, laba bersih, kas & bank, piutang/tagihan jatuh tempo, pengajuan dana menunggu, anggaran terlampaui",
      "SKU terlaris dan SKU dengan retur/rusak tertinggi",
      "Kartu Tim & tugas: overdue, terblokir, tenggat 7 hari, kehadiran hari ini, dan tenggat terdekat",
      "Strip \"perlu perhatian\" di bagian atas merangkum hal paling mendesak hari ini",
      "Asisten AI/MCP memakai perhitungan yang sama, jadi angka penjualannya kini penjualan murni",
    ],
  },
  {
    id: "2026-09-15-voice-livekit-self-hosted",
    date: "2026-09-15",
    title: "Voice channel pindah ke server LiveKit milik sendiri",
    category: "improved",
    description:
      "Panggilan suara/video di ruangan kini dijalankan lewat server LiveKit yang di-host sendiri di VPS DCC, bukan lagi LiveKit Cloud. Tidak ada perubahan cara pakai; sesi voice yang sedang berjalan saat rilis perlu join ulang.",
    highlights: [
      "Tidak lagi bergantung kuota/limit LiveKit Cloud.",
      "Konfigurasi cukup lewat tiga variabel env LIVEKIT_* (tanpa ubah kode).",
    ],
  },
  {
    id: "2026-09-15-overdue-tab-tugas-belum-lengkap",
    date: "2026-09-15",
    title: "Tugas Overdue: tab Belum lengkap (tanpa tenggat / tanpa PIC)",
    category: "new",
    description:
      "Halaman Tugas Overdue CEO kini punya tab \"Belum lengkap\" yang mendaftar semua tugas aktif lintas ruangan yang belum diberi tenggat dan/atau belum punya PIC. CEO bisa memakainya sebagai daftar pengingat agar tim melengkapi tugas sebelum jadi masalah.",
    highlights: [
      "Filter kekurangan: Semua, Tanpa tenggat, Tanpa PIC, atau Tanpa keduanya, lengkap dengan jumlah per kategori",
      "Tiap baris menampilkan status, ruangan, fase, prioritas, PIC, tanggal dibuat, dan tautan Buka papan",
      "Pencarian dan filter ruangan sama seperti tab Overdue",
      "Kartu Tugas overdue di dashboard CEO menampilkan jumlah tugas belum lengkap dan menautkan langsung ke tab ini",
    ],
  },
  {
    id: "2026-09-14-content-plan-tugas-copy-ke-kanban",
    date: "2026-09-14",
    title: "Content Plan: tugas Copy bisa dikirim ke Kanban",
    category: "new",
    description:
      "Tombol \"Tambahkan ke Kanban\" di Content Plan kini menawarkan pilihan Tugas Copy, Tugas Design, atau keduanya untuk baris yang dicentang. Tugas copy memakai DL Copy sebagai tenggat dan, saat selesai, dokumen naskah dari lampiran tugas disalin ke file copywriting baris lalu status copy menjadi Dipublikasikan.",
    highlights: [
      "Baris bisa dicentang selama sisi copy atau design-nya masih berstatus Baru dan belum punya tugas; angka di menu menunjukkan jumlah tugas yang akan dibuat",
      "Deskripsi tugas kini memuat jenis, tujuan, platform, rencana tayang, detail konten, tautan referensi, dan tautan balik ke halaman Content Plan",
      "Kegagalan satu baris tidak membatalkan baris lain; hasilnya dilaporkan (dibuat, dilewati, gagal)",
      "Tugas design yang diselesaikan tanpa lampiran tidak lagi menghapus file design yang sudah ada di baris",
    ],
  },
  {
    id: "2026-09-14-overdue-selesai-terlambat-filter-waktu",
    date: "2026-09-14",
    title: "Tugas Overdue: filter waktu di tab Diselesaikan terlambat",
    category: "improved",
    description:
      "Tab \"Diselesaikan terlambat\" di halaman Tugas Overdue CEO kini punya filter waktu penyelesaian: Hari ini, Kemarin, 7 hari, 30 hari, 90 hari, atau 1 tahun terakhir. Tiap pilihan menampilkan jumlah tugasnya, dan angka di tab serta kartu ringkasan mengikuti rentang yang dipilih.",
    highlights: [
      "Rentang default 30 hari terakhir; riwayat tersedia hingga 1 tahun ke belakang",
      "Perhitungan hari mengikuti kalender WIB, sama seperti label keterlambatan",
      "Filter waktu bisa dipadukan dengan pencarian dan filter ruangan",
    ],
  },
  {
    id: "2026-09-14-ceo-tugas-overdue",
    date: "2026-09-14",
    title: "CEO: halaman Tugas Overdue lintas ruangan",
    category: "new",
    description:
      "CEO kini punya halaman Tugas Overdue yang menampilkan semua tugas melewati tenggat dari seluruh ruangan dan proyek, lengkap dengan PIC, tenggat, dan lama keterlambatan. Tugas bisa langsung ditandai selesai (terlambat) satu per satu atau sekaligus tanpa membuka papan tiap ruangan.",
    highlights: [
      "Kartu \"Tugas overdue\" di Executive Overview dan menu samping mengarah ke halaman ini",
      "Menyelesaikan dari sini memindahkan kartu ke kolom Selesai di papan ruangannya dan mencatat komentar jejak audit berisi jumlah hari terlambat",
      "Tab \"Diselesaikan terlambat\" merekap tugas yang ditutup melewati tenggat",
      "Tugas yang masih menunggu persetujuan CEO otomatis disetujui saat CEO menutupnya",
    ],
  },
  {
    id: "2026-09-08-content-plan-jenis-story",
    date: "2026-09-08",
    title: "Content Plan: jenis konten Story",
    category: "new",
    description:
      "Jenis konten Story kini bisa dipilih di Content Plan, di samping Reels, Carousel, dan Single Feed. Karena Story tidak menempati grid profil Instagram, baris Story tidak pernah masuk simulasi Feed.",
    highlights: [
      "Story memakai satu file design (gambar atau video vertikal); preview menampilkan simulasi tampilan story 9:16",
      "Di tab Feed, baris Story tercantum di panel \"Di luar feed\" dengan keterangan dan tidak bisa ditambahkan ke grid",
      "Tugas Kanban dari baris Story ikut diberi label jenis Story dan menerima satu file gambar/video",
    ],
  },
  {
    id: "2026-09-07-finance-bukti-jurnal-hilang",
    date: "2026-09-07",
    title: "Bukti pembayaran jurnal tidak lagi hilang setelah update aplikasi",
    category: "fixed",
    description:
      "File bukti yang diunggah pada baris jurnal Keuangan sebelumnya tersimpan di penyimpanan sementara server, sehingga hilang setiap kali aplikasi di-update dan muncul error \"File fisik hilang\" saat dibuka. Sekarang file disimpan di penyimpanan permanen.",
    highlights: [
      "Bukti yang sudah telanjur hilang ditandai jelas di daftar lampiran dengan keterangan \"File hilang dari server\" dan perlu diunggah ulang.",
      "Unggahan baru aman dan tetap tersedia setelah update aplikasi.",
    ],
  },
  {
    id: "2026-09-06-content-plan-simulasi-feed-instagram",
    date: "2026-09-06",
    title: "Content Plan: simulasi feed Instagram",
    category: "new",
    description:
      "Tab baru Feed di Content Plan menampilkan tiruan profil Instagram lengkap dengan grid 3 kolom, supaya tim bisa melihat bagaimana rencana konten akan terlihat setelah semuanya tayang. Urutan tile mengikuti tanggal dan jam posting (terbaru di kiri atas), dan profilnya bisa disesuaikan per ruangan.",
    highlights: [
      "Tombol Feed di sebelah Tabel dan Gantt; tile memakai file design baris sebagai thumbnail, dengan ikon carousel/reels seperti Instagram",
      "Seret tile untuk mengatur posisi post secara manual; tombol Reset mengembalikan ke urutan tanggal & jam posting",
      "Tambah atau keluarkan post dari feed: tombol X di tile (saat hover) mengeluarkan, panel Di luar feed memasukkan kembali, tombol Baris baru membuat konten baru",
      "Konten yang belum tayang diberi chip tanggal, baris tanpa tanggal ditaruh paling atas dengan chip kuning",
      "Panel kanan untuk menyesuaikan username, nama, bio, avatar, dan angka pengikut (default dari brand/logo ruangan)",
      "Pilih slide mana yang jadi cover grid, atau unggah cover khusus (mis. thumbnail reels) lewat menu titik tiga di tile",
      "Aturan otomatis untuk baris yang belum diatur manual: arsip, platform non-Instagram, dan baris tanpa tanggal bisa disertakan atau tidak",
      "Klik tile untuk membuka preview Reels/Carousel/Single Feed yang sudah ada; tab Reels menampilkan hanya konten reels",
    ],
  },
  {
    id: "2026-09-05-content-plan-platform-arsip",
    date: "2026-09-05",
    title: "Content Plan: kolom Platform dan arsip konten selesai",
    category: "new",
    description:
      "Tabel Content Plan sekarang punya kolom Platform untuk mencatat di mana konten tayang (Instagram, TikTok, Threads, Facebook, YouTube, X, LinkedIn), dan satu baris boleh punya lebih dari satu platform. Konten yang sudah selesai kini bisa diarsipkan supaya tidak memenuhi tabel utama, tanpa menghapus datanya.",
    highlights: [
      "Kolom Platform bisa diisi langsung dari tabel (centang beberapa sekaligus) maupun dari form tambah/edit baris",
      "Filter baru: tampilkan hanya konten untuk platform tertentu",
      "Menu baris (titik tiga) punya pilihan Arsipkan; baris arsip hilang dari tabel utama, Gantt, saran jam AI, dan daftar tugas PIC di My Work",
      "Tombol Arsip di toolbar membuka daftar arsip; dari sana baris bisa dipulihkan kembali",
      "Tombol Arsipkan selesai muncul otomatis bila ada baris yang copy dan design-nya sudah Dipublikasikan, untuk mengarsipkan semuanya sekaligus",
    ],
  },
  {
    id: "2026-09-03-logistik-akses-ruang-kerja-studio",
    date: "2026-09-03",
    title: "Tim Logistik kini punya seluruh ruang kerja studio",
    category: "new",
    description:
      "Sebelumnya akun Logistik hanya bisa membuka Inventori, Produk & SKU, Vendor Maklon, Kalender, dan Absensi — bahkan pesan pribadi pun tidak tersedia. Sekarang Logistik mendapat semua fitur yang dipakai tim studio, sementara modul inventorinya tetap ada dan tetap hanya bisa diubah oleh Logistik.",
    highlights: [
      "Home, Workspaces, My Work, dan Projects muncul di menu samping Logistik",
      "Pesan pribadi 1:1 dan AI Agent kini bisa dipakai akun Logistik",
      "Logistik bisa ditambahkan sebagai anggota ruangan dan ditunjuk jadi PIC tugas",
      "Dominatus Lab terbuka dengan modul Content Studio, sama seperti tim studio — Administrator tetap bisa menambah atau mencabut modul lain dari menu Roles & Access",
      "Login tetap mendarat di Inventori, dan menu inventori tetap di posisi paling atas",
    ],
  },
  {
    id: "2026-08-08-content-plan-urutan-baris",
    date: "2026-08-08",
    title: "Urutan baris Content Plan sekarang bisa disusun sendiri",
    category: "new",
    description:
      "Selama ini baris Content Plan selalu tersusun mengikuti urutan pembuatannya. Konten yang ditambahkan belakangan tapi tayang lebih dulu akan tetap nangkring di bawah, dan satu-satunya cara membaca rencana sesuai alurnya adalah mengurutkan kolom — yang hanya berlaku selama halaman itu dibuka dan tidak ikut terlihat oleh anggota lain. Sekarang urutan baris bisa diatur langsung dan tersimpan untuk semua orang di ruangan tersebut.",
    highlights: [
      "Ada pegangan seret di kolom paling kiri tabel — tarik satu baris ke atas atau ke bawah untuk memindahkannya",
      "Urutan baru langsung tersimpan dan terlihat sama oleh seluruh anggota ruangan, bukan cuma di layar sendiri",
      "Bisa juga lewat keyboard: fokuskan pegangannya, tekan spasi, lalu panah atas/bawah untuk memindahkan baris",
      "Di layar ponsel, menu titik tiga tiap kartu punya pilihan Pindah ke atas / Pindah ke bawah",
      "Menyeret saat filter atau pencarian aktif tetap aman — baris yang sedang tersembunyi tidak ikut berpindah",
      "Kalau tabel sedang diurutkan lewat klik judul kolom, pegangan seret dimatikan sementara supaya urutan tersimpan tidak tertimpa keliru",
      "Baris baru tetap masuk di posisi paling bawah seperti biasa",
    ],
  },
  {
    id: "2026-08-08-akses-lab-fleksibel",
    date: "2026-08-08",
    title: "Akses Dominatus Lab kini bisa diatur per modul, per orang",
    category: "new",
    description:
      "Sebelumnya akses Dominatus Lab menempel mati pada peran: hanya Project Manager, Market Analyst, dan Administrator yang bisa masuk, dan pembagian modulnya sudah dipatok. Mau meminjamkan SEO Toolkit ke seorang Copywriter? Satu-satunya jalan adalah menaikkan perannya jadi Market Analyst — yang ikut memberinya Research Hub dan mengubah halaman awal serta menu sidebar-nya. Sekarang akses tiap modul Lab diberikan terpisah dari peran, jadi bisa dipas-kan ke kebutuhan orangnya.",
    highlights: [
      "Halaman Peran punya matriks baru: centang modul Lab mana yang boleh dibuka tiap peran — Brand & Creative Hub, Research Hub, SEO Toolkit, Content Studio",
      "Peran kustom akhirnya benar-benar berarti: \"SEO Specialist\" bisa dibuat hanya dengan SEO Toolkit, tanpa ikut kebagian modul lain",
      "Di halaman Pengguna ada pengecualian per orang — beri satu modul ke satu orang, atau cabut modul yang seharusnya ia dapat dari perannya",
      "Pemberian akses bisa dibatasi waktu: isi tanggal berakhirnya, dan akses kembali mengikuti peran dengan sendirinya tanpa perlu diingat-ingat",
      "Setiap pengecualian menyimpan alasan dan siapa yang memberikannya, jadi keputusan akses masih bisa ditelusuri berbulan-bulan kemudian",
      "Siapa pun bisa diberi akses Lab sekarang — termasuk tim Finance atau Logistik — dan entri Dominatus Lab langsung muncul di sidebar mereka",
      "Perubahan akses berlaku di halaman berikutnya yang dibuka; tidak perlu menunggu orangnya keluar-masuk akun",
      "Akses semua orang persis sama seperti sebelumnya pada hari pertama — yang bertambah hanya keleluasaan mengubahnya",
    ],
  },
  {
    id: "2026-08-07-audit-hanya-yang-diaudit",
    date: "2026-08-07",
    title: "Influencer Audit kembali hanya berisi yang benar-benar diaudit",
    category: "improved",
    description:
      "Kreator hasil crawl KOL Radar ikut muncul di Influencer Audit meski belum pernah diperiksa siapa pun — satu crawl hashtag saja bisa menambahkan ratusan nama, sehingga influencer yang sungguh-sungguh diaudit tenggelam di antaranya. Sekarang Influencer Audit hanya memuat orang yang auditnya sudah dijalankan atau sedang berjalan. Kandidat mentah tetap aman di KOL Radar, dan pindah ke Influencer Audit begitu tombol \"Audit penuh\" ditekan.",
    highlights: [
      "Angka statistik di Influencer Audit ikut dibersihkan — \"Influencer\" tidak lagi menghitung kandidat yang belum diperiksa",
      "Tidak ada data yang hilang: kreator hasil crawl tetap lengkap di KOL Radar beserta hashtag penemunya",
      "Saringan \"Belum diaudit\" berganti nama jadi \"Belum ada vonis\" — isinya audit yang masih berjalan atau gagal",
    ],
  },
  {
    id: "2026-08-07-kol-radar-crawl-macet",
    date: "2026-08-07",
    title: "KOL Radar: crawl yang berputar tanpa pernah selesai",
    category: "fixed",
    description:
      "Crawl hashtag bisa menampilkan \"Job berjalan\" selamanya tanpa memulangkan satu kreator pun. Crawl memang dikerjakan bertahap — permintaan pertama hanya menyalakan scraper, dan tahap \"panen hasilnya\" menunggu pemicu berikutnya. Pemicu itu ternyata cuma terpasang di penjadwal latar, tidak di halamannya, sehingga di lingkungan yang penjadwalnya belum aktif crawl tidak pernah maju selangkah pun. Sekarang halaman KOL Radar ikut memajukan crawl-nya sendiri, persis seperti Influencer Audit.",
    highlights: [
      "Cukup buka halaman KOL Radar — crawl dan pengukuran berjalan maju sendiri tanpa menunggu penjadwal latar",
      "Crawl yang benar-benar bermasalah kini berhenti sebagai pesan error yang bisa dibaca, bukan baris yang berputar tanpa batas",
      "Crawl yang terlanjur tersangkut lebih dari 30 menit akan ditandai gagal dan perlu dijalankan ulang — hasilnya tidak bisa diselamatkan",
    ],
  },
  {
    id: "2026-08-07-kol-radar",
    date: "2026-08-07",
    title: "KOL Radar — cari influencer yang belum Anda kenal",
    category: "new",
    description:
      "Selama ini Influencer Audit hanya bisa menilai orang yang sudah Anda tahu namanya: Anda tempel link, sistem memeriksanya. KOL Radar bekerja terbalik — Anda isi hashtag seperti #skincarelokal, sistem menyisir post terbarunya, mengambil pemilik akunnya, lalu mengukur follower dan engagement mereka secara otomatis. Hasilnya daftar kreator yang bisa disaring per niche, ukuran, dan platform, sebelum Anda memutuskan siapa yang layak diaudit penuh.",
    highlights: [
      "Sisir sampai 5 hashtag sekaligus di TikTok dan Instagram — kreator yang muncul di banyak pencarian naik ke urutan atas karena lebih pasti berada di niche itu",
      "Follower dan engagement setiap kreator diukur otomatis setelah crawl, tanpa perlu menekan apa pun lagi — daftar juga menunjukkan kapan terakhir diukur, jadi angka basi kelihatan",
      "Perkiraan jumlah post yang akan disisir muncul sebelum crawl dijalankan; pengendali biaya scraping ada di depan mata, bukan baru terbaca di tagihan",
      "Riwayat crawl mencatat platform, batas post, dan siapa yang menjalankan. Catatan yang sudah selesai bisa dihapus, dan kreator yang ditemukannya tetap ada di daftar",
      "Niche kreator (skincare, makeup, kuliner, parenting, dan 14 lainnya) diberi label otomatis; yang tebakannya lemah ditandai kuning lengkap dengan persentase keyakinannya agar dicek manual",
      "Tombol \"Audit penuh\" membawa kandidat terpilih ke pemeriksaan mendalam yang sudah ada — lengkap dengan deteksi engagement palsu dan risiko merek",
      "Angka di sini sengaja dari sampel kecil dan TIDAK memberi vonis apa pun; vonis hanya keluar dari audit penuh",
    ],
  },
  {
    id: "2026-08-06-voice-tetap-hidup-di-lab",
    date: "2026-08-06",
    title: "Voice call tidak putus lagi saat membuka Dominatus Lab",
    category: "fixed",
    description:
      "Sebelumnya, siapa pun yang sedang di voice channel langsung terlempar keluar begitu pindah ke Dominatus Lab — paling terasa saat sedang share screen, karena share-nya hilang dan harus memilih ulang jendelanya. Penyebabnya: Dominatus Lab punya kerangka halaman sendiri, dan mesin voice dulu hanya dipasang di kerangka DCC, jadi ikut mati saat berpindah. Sekarang mesin voice dipasang di lapisan paling luar sehingga call bertahan lintas halaman.",
    highlights: [
      "Call, mic, dan share screen tetap jalan saat masuk Brand & Creative Hub, Research Hub, SEO Toolkit, atau Content Studio",
      "Jendela call mengambang ikut muncul di dalam Lab — bisa digeser, dan tombol perbesarnya membawa kembali ke ruangannya",
      "Call tetap diputus otomatis saat keluar dari aplikasi, misalnya sesi berakhir dan halaman login muncul",
    ],
  },
  {
    id: "2026-08-06-dominatus-lab-administrator",
    date: "2026-08-06",
    title: "Administrator kini bisa membuka Dominatus Lab",
    category: "new",
    description:
      "Sebelumnya Administrator ditolak masuk ke Dominatus Lab — menunya tidak ada di sidebar, dan membuka alamatnya langsung akan dilempar balik ke Home. Padahal Administrator-lah yang menyiapkan data, membantu pengguna, dan memeriksa masalah di semua modul. Sekarang menu Dominatus Lab muncul di sidebar Administrator dan keempat modulnya terbuka penuh.",
    highlights: [
      "Brand & Creative Hub, Research Hub, SEO Toolkit, dan Content Studio semuanya terbuka — tidak ada lagi kartu terkunci di beranda Lab",
      "Terbuka penuh, bukan hanya melihat: menjalankan riset, membuat dan mengubah data, serta mengunduh laporan Word/DOCX ikut bisa dilakukan",
      "Hak akses peran lain tidak berubah sama sekali — Market Analyst dan tim studio tetap tidak bisa masuk Brand & Creative Hub seperti sebelumnya",
    ],
  },
  {
    id: "2026-08-06-influencer-like-disembunyikan",
    date: "2026-08-06",
    title: "Menyembunyikan jumlah like tidak lagi menaikkan skor influencer",
    category: "improved",
    description:
      "Kalau sebuah akun menyembunyikan jumlah like-nya, angka itu tidak bisa dibaca — dan sebelumnya audit memberi nilai netral untuk bagian engagement-nya. Akibatnya terbalik dari yang seharusnya: akun yang performanya buruk justru DIUNTUNGKAN dengan menyembunyikan like, sementara akun yang bagus dirugikan. Sekarang jumlah like yang disembunyikan diperkirakan dari jumlah komentarnya, yang tetap terlihat, sehingga penilaiannya kembali ke level akun yang sebenarnya.",
    highlights: [
      "Contoh nyata: akun lemah yang menyembunyikan like sebelumnya bisa mencetak skor 82; sekarang 67 — hampir sama dengan 66 yang didapatnya bila angkanya ditampilkan apa adanya",
      "Perkiraan tidak pernah dianggap sepasti angka terukur: makin besar porsi post yang disembunyikan, makin rendah plafon nilainya, dan di atas 30% vonis \"Sangat bagus\" tidak lagi diberikan",
      "Tingkat keyakinan ikut turun. Sebelumnya sampel yang separuhnya disembunyikan masih bisa dilaporkan berkeyakinan \"tinggi\"",
      "Sinyal baru: bila yang disembunyikan justru post berbayarnya sementara post organik dibiarkan terlihat, itu ditandai sebagai peringatan keaslian — brand diminta membeli persis format yang angkanya ditutup",
      "Menyembunyikan like di SELURUH akun tetap tidak dianggap kecurangan — itu setelan wajar yang dipakai banyak akun besar; yang berubah hanya angkanya jadi perkiraan, bukan hadiah",
    ],
  },
  {
    id: "2026-08-05-tiktok-scraper-cadangan",
    date: "2026-08-05",
    title: "Audit TikTok punya scraper cadangan saat yang utama diblokir",
    category: "fixed",
    description:
      "Sejak siang tadi, scraper TikTok yang dipakai DCC berhenti mengembalikan video — TikTok mulai memblokirnya. Anehnya, prosesnya tetap dilaporkan \"berhasil\" dengan nol video, sehingga audit gagal seolah-olah akunnya yang kosong. Sekarang, kalau scraper utama pulang dengan tangan kosong, audit otomatis mengulang lewat penyedia lain yang cara kerjanya berbeda.",
    highlights: [
      "Pergantian terjadi otomatis, dan kembali ke penyedia utama sendiri begitu penyedia itu pulih — tanpa perlu deploy",
      "Cadangannya sengaja dari penyedia berbeda: cadangan dari pembuat yang sama akan ikut patah oleh perubahan yang sama",
      "Video yang dipin tetap dikenali walau penyedia cadangan tidak menandainya, supaya video pin lama tidak terhitung sebagai post terbaru",
      "Pesan gagal jadi jujur: kalau dua-duanya kosong, disebutkan bahwa bisa jadi kedua scraper sedang diblokir — bukan langsung menyalahkan akun influencer-nya",
      "Selama jalur cadangan aktif, thumbnail post TikTok tidak tampil: penyedia cadangan mengirim gambar dalam format HEIC yang tidak bisa ditampilkan browser. Semua angka auditnya tetap lengkap dan benar",
    ],
  },
  {
    id: "2026-08-05-influencer-filter-persist",
    date: "2026-08-05",
    title: "Filter Influencer Audit tidak hilang lagi saat membuka profil",
    category: "fixed",
    description:
      "Sebelumnya, memasang filter lalu membuka salah satu influencer dan kembali membuat semua filter tereset — daftar harus disaring ulang dari awal setiap kali. Sekarang filter tersimpan di alamat halaman, jadi bertahan lewat tombol kembali (baik tombol di halaman maupun tombol browser) dan juga saat halaman di-refresh.",
    highlights: [
      "Filter, pencarian, dan urutan bertahan saat membuka satu influencer lalu kembali",
      "Tampilan yang sudah disaring bisa langsung dikirim ke rekan sebagai link — filternya ikut terbawa",
      "Refresh halaman tidak lagi mengosongkan filter",
    ],
  },
  {
    id: "2026-08-05-influencer-brand-safety",
    date: "2026-08-05",
    title: "Cek risiko merek sebelum merekrut influencer",
    category: "new",
    description:
      "Engagement bagus tidak menolong kalau merek Anda berdiri di samping konten yang salah. Caption seluruh post yang diambil kini dipindai untuk judi online, pinjol, investasi bodong, klaim kesehatan berlebihan, konten dewasa, alkohol/vape, dan kampanye politik. Temuan berat menahan rekomendasi di \"Perlu dicek\" sebagus apa pun angkanya, dan langsung terlihat di daftar kandidat.",
    highlights: [
      "Panel \"Risiko asosiasi merek\" dengan tautan ke post yang perlu diperiksa manual",
      "Penyamaran angka-huruf ala iklan judi (\"sl0t g4c0r\") dan hashtag tergabung (\"#slotgacor\") ikut tertangkap",
      "Temuan tidak memotong skor — skor mengukur performa, ini soal risiko — tapi menahan vonis sampai ada yang memeriksa",
      "Peringatan saat isi profil didominasi endorse: audiens yang tiap hari disuguhi iklan cenderung melewatinya, jadi post Anda ikut tenggelam",
      "Kualitas komentar dinilai bila datanya terbawa: 500 komentar \"🔥\" tidak sama nilainya dengan 500 pertanyaan harga",
      "Batasnya disebutkan terbuka: ini pencocokan kata pada caption, jadi post yang justru mengkritik judi bisa ikut tertangkap dan konten di dalam video tidak terbaca",
    ],
  },
  {
    id: "2026-08-05-influencer-permukaan-adil",
    date: "2026-08-05",
    title: "Reels yang kuat tidak lagi diseret turun oleh feed yang lemah",
    category: "improved",
    description:
      "Meski Reels sudah diambil terpisah, seluruh penilaian masih dihitung dari grid saja — Reels tidak pernah ikut menentukan skor. Akun yang grid-nya biasa saja tapi Reels-nya kuat divonis lemah. Sekarang kedua permukaan dihitung penuh dengan rumus yang sama, dan angka utama diambil dari yang terkuat, karena itulah format yang akan dipesan brand.",
    highlights: [
      "ER feed dan ER Reels dihitung terpisah dengan rumus identik, jadi keduanya bisa dibandingkan langsung",
      "Skor memakai permukaan terkuat, dan halaman menyebut format mana yang harus dipesan beserta angkanya kalau salah pesan",
      "Post yang jumlah like-nya disembunyikan pemilik akun tidak lagi dihitung sebagai nol like — dulu ini membuat akun sehat terbaca mati",
      "Satu post giveaway dengan puluhan ribu komentar tidak bisa lagi memicu tuduhan \"engagement pod\"",
      "Ambang tuduhan beli-like kini mengikuti tier: audiens akun mega memang lebih pasif, jadi tidak lagi disamakan dengan akun kecil",
      "Perbandingan post berbayar vs organik kini juga membaca endorse berupa Reels, yang sebelumnya tidak terlihat sama sekali",
      "Vonis \"Sangat bagus\" ditahan bila sampelnya masih tipis — empat post belum cukup untuk janji terbaik",
    ],
  },
  {
    id: "2026-08-05-influencer-reels",
    date: "2026-08-05",
    title: "Audit Instagram akhirnya membaca Reels yang sebenarnya",
    category: "fixed",
    description:
      "Di Instagram, grid profil dan tab Reels adalah dua koleksi terpisah — dan selama ini DCC hanya membaca grid. Akibatnya jangkauan Reels salah hitung sangat jauh: satu akun 49 ribu follower terbaca jangkauannya 0,81% padahal sebenarnya 8,94%, meleset sekitar 11 kali lipat. Sekarang Reels diambil lewat panggilan terpisah, dan engagement feed dilaporkan terpisah dari jangkauan Reels.",
    highlights: [
      "Reels diambil dari tab Reels-nya langsung, bukan menebak dari grid profil",
      "Engagement dihitung dari post feed, jangkauan dari Reels — tidak lagi dicampur",
      "Panel baru \"Feed vs Reels\" memberi tahu format apa yang sebaiknya diminta: feed bila mengejar engagement, Reels bila mengejar jangkauan",
      "Label \"Paid partnership\" resmi Instagram kini terbaca — sebelumnya deteksi endorse hanya mengandalkan hashtag",
      "Post yang dipin dikeluarkan dari perhitungan; post pin biasanya post terbaik yang sengaja dipajang, sehingga membuat performa terlihat lebih bagus dari kenyataan",
      "Tingkat keyakinan kini melihat jumlah post yang benar-benar menghasilkan angkanya, bukan total post yang terambil",
    ],
  },
  {
    id: "2026-08-05-influencer-filter",
    date: "2026-08-05",
    title: "Filter & urutkan daftar Influencer Audit",
    category: "new",
    description:
      "Daftar influencer sekarang bisa disaring dan diurutkan. Ada kotak pencarian username, plus filter platform, vonis, dan tier follower. Dua pilihan vonis dibuat mengikuti cara kerja sehari-hari: \"Layak dipakai\" langsung memunculkan kandidat yang bisa dipertimbangkan, dan \"Perlu diperiksa\" memunculkan antrean yang masih harus dicek manual.",
    highlights: [
      "Cari cepat berdasarkan username atau nama — tanda @ boleh ikut ditempel",
      "Saring per platform (Instagram/TikTok), vonis, dan tier follower",
      "Pintasan \"Layak dipakai\" dan \"Perlu diperiksa\" untuk dua alur kerja yang paling sering dipakai",
      "Urutkan menurut skor, perkiraan hasil campaign, engagement rate, atau jumlah follower",
      "Influencer yang belum diaudit tidak dianggap berskor nol — selalu diletakkan di bawah",
      "Terlihat jelas berapa yang sedang ditampilkan dari total, dengan tombol mengosongkan filter",
    ],
  },
  {
    id: "2026-08-05-influencer-vonis-kalibrasi",
    date: "2026-08-05",
    title: "Influencer Audit tidak lagi gampang menuduh \"Mencurigakan\"",
    category: "improved",
    description:
      "Terlalu banyak influencer yang sehat divonis mencurigakan. Dua penyebabnya sudah diperbaiki. Pertama, Reels Instagram yang sepi dianggap tanda follower palsu — padahal di Instagram, Reels disebarkan lewat rekomendasi dan bukan ke follower, jadi Reels sepi sama sekali tidak membuktikan follower palsu. Aturan itu sekarang hanya berlaku untuk TikTok, tempat view memang jalur distribusinya. Kedua, satu sinyal saja langsung memvonis; sekarang butuh dua sinyal yang saling menguatkan.",
    highlights: [
      "Vonis baru \"Perlu dicek\" untuk kasus satu sinyal — ditahan dan diperiksa manual, bukan langsung dituduh",
      "\"Mencurigakan\" hanya keluar bila ada dua sinyal keaslian yang saling menguatkan",
      "Reels Instagram yang jangkauannya rendah kini jadi catatan performa, bukan tuduhan engagement palsu",
      "Nilai jangkauan tidak lagi dihitung dari view bila hanya sebagian post yang berupa video — akun campuran carousel dan Reels tidak lagi dihukum",
      "Diuji ulang terhadap audit yang sudah ada: tuduhan palsu hilang, sementara akun yang engagement-nya memang lemah tetap ketahuan lemah",
    ],
  },
  {
    id: "2026-08-05-apify-run-hilang",
    date: "2026-08-05",
    title: "Scrape yang run-nya sudah hilang tidak lagi nyangkut selamanya",
    category: "fixed",
    description:
      "Bila sebuah proses scrape (Ad Library, Influencer Audit) sudah lewat masa simpan di Apify, DCC terus-menerus mencoba menanyakan statusnya dan gagal. Akibatnya proses itu berstatus \"berjalan\" tanpa henti dan indikator background job tidak pernah selesai. Sekarang kondisi ini dikenali sebagai kegagalan final, ditandai gagal dengan penjelasan, dan bisa langsung dijalankan ulang.",
    highlights: [
      "Proses yang run Apify-nya hilang langsung ditandai gagal, bukan menggantung",
      "Indikator background job berhenti berputar setelah proses ditandai gagal",
      "Gangguan jaringan sesaat tetap diperlakukan sebagai sementara dan dicoba lagi",
    ],
  },
  {
    id: "2026-08-05-influencer-audit",
    date: "2026-08-05",
    title: "Influencer Audit — cek engagement KOL sebelum bayar",
    category: "new",
    description:
      "Modul baru di Brand & Creative Hub. Tempel link profil Instagram atau TikTok, lalu DCC mengambil post terbaru influencer tersebut dan menghitung seberapa bagus engagement-nya. Angka engagement dibandingkan dengan median influencer se-tier follower, karena 3% di akun 5 ribu follower artinya berbeda jauh dengan 3% di akun 1 juta follower.",
    highlights: [
      "Memisahkan engagement post berbayar dari post organik — post endorse hampir selalu lebih rendah, dan angka itulah yang akan brand dapatkan",
      "Memakai nilai tengah (median), bukan rata-rata, supaya satu post viral tidak membuat influencer terlihat lebih bagus dari kenyataannya",
      "Engagement rate dihitung tiga cara: terhadap follower, termasuk share & simpan, dan terhadap jumlah view",
      "Deteksi engagement yang dibeli: like tanpa komentar, view jauh di bawah follower, engagement terlalu seragam antar post, dan taktik follow/unfollow",
      "Satu sinyal kecurangan berat langsung menurunkan vonis, walau angka engagement-nya terlihat tinggi",
      "Sinyal dipisah menurut dampaknya — keterbatasan data (mis. post foto tanpa hitungan view) tidak lagi ikut menurunkan skor keaslian",
      "Setiap hasil disertai tingkat keyakinan, supaya penilaian dari sampel yang tipis tidak dibaca sebagai kesimpulan final",
      "Panel \"Bagaimana penilaian ini dibuat\" membuka seluruh rumus, ambang batas, dan rincian skor influencer tersebut — angka akhirnya bisa diperiksa manual",
      "Riwayat audit tersimpan — bisa cek ulang influencer yang sama dan lihat apakah performanya turun sejak terakhir di-scout",
    ],
  },
  {
    id: "2026-08-03-vendor-chain-form-overflow",
    date: "2026-08-03",
    title: "Form rantai vendor tidak lagi meluber ke kanan",
    category: "fixed",
    description:
      "Di form Edit produk, baris rantai vendor melebar keluar kotak begitu nama vendornya panjang — kolom \"LT override\" dan tombol hapus jadi terpotong, dan muncul geser kanan-kiri di dalam form. Sekarang setiap baris menyesuaikan lebar form: nama vendor yang panjang dipotong rapi dengan titik tiga, dan semua kolom tetap terlihat.",
    highlights: [
      "Nama vendor panjang tidak lagi mendorong isi form keluar layar",
      "Kolom \"LT override\" dan tombol hapus vendor selalu terjangkau",
      "Kolom \"Label peran kustom\" (peran Lainnya) kini selebar penuh barisnya",
      "Pilihan Tipe & Kategori keluar di dialog Koreksi mutasi ikut dirapikan selebar kolomnya",
    ],
  },
  {
    id: "2026-08-01-chat-scroll-keyboard",
    date: "2026-08-01",
    title: "Chat langsung turun ke pesan terbaru, composer tidak lagi tertutup keyboard",
    category: "fixed",
    description:
      "Dua gangguan di Chat Pribadi diperbaiki. Di komputer, mengirim pesan kadang tidak menggeser tampilan ke bawah sehingga pesan yang baru saja dikirim tidak terlihat. Di ponsel, kolom tulis pesan tertutup keyboard begitu Anda hendak mengetik lagi. Sekarang tampilan selalu mengikuti pesan terbaru, dan kolom tulis berhenti tepat di atas keyboard.",
    highlights: [
      "Pesan yang baru dikirim langsung terlihat tanpa perlu menggulir manual",
      "Kolom tulis pesan tetap di atas keyboard ponsel selama percakapan",
      "Tampilan tetap menempel di pesan terbaru saat gambar/GIF selesai dimuat",
      "Berlaku untuk Chat Pribadi maupun chat di ruangan",
    ],
  },
  {
    id: "2026-08-01-chat-full-history",
    date: "2026-08-01",
    title: "Riwayat chat bisa dibuka sampai pesan pertama",
    category: "improved",
    description:
      "Sebelumnya tombol \"Muat pesan lama\" berhenti setelah beberapa ratus pesan terakhir, sehingga percakapan yang ramai terasa seperti hanya menyimpan riwayat sekitar seminggu. Sekarang tombol itu terus mengambil riwayat berikutnya dari server sampai benar-benar habis — dan Anda akan melihat tanda \"Awal percakapan\" begitu sampai di pesan pertama. Tidak ada pesan lama yang pernah terhapus; selama ini hanya tidak ikut ditampilkan.",
    highlights: [
      "Berlaku untuk Chat Pribadi maupun chat di ruangan (per channel)",
      "Posisi baca tetap di tempat saat pesan lama disisipkan — tampilan tidak melompat",
      "Riwayat diambil bertahap, jadi membuka percakapan tetap secepat sebelumnya",
      "Penanda \"Awal percakapan\" / \"Awal channel\" muncul saat sudah sampai pesan pertama",
    ],
  },
  {
    id: "2026-07-30-direct-chat-typing-lag",
    date: "2026-07-30",
    title: "Mengetik di chat pribadi tidak lagi delay",
    category: "fixed",
    description:
      "Di percakapan dengan riwayat panjang, huruf yang diketik sempat muncul terlambat sementara chat yang riwayatnya sedikit terasa normal. Sekarang composer bekerja terpisah dari daftar pesan, dan hanya pesan terbaru yang ditampilkan lebih dulu — jadi ketikan langsung responsif berapa pun panjang riwayatnya.",
    highlights: [
      "Ketikan tetap responsif di percakapan yang sudah ratusan pesan",
      "Pesan baru masuk tanpa membuat seluruh riwayat berkedip/tersendat",
      "Riwayat lama dibuka lewat tombol \"Muat pesan lama\" di atas percakapan",
    ],
  },
  {
    id: "2026-07-30-direct-chat-performance",
    date: "2026-07-30",
    title: "Chat pribadi terasa lebih ringan",
    category: "improved",
    description:
      "Halaman Pesan sekarang lebih lancar saat percakapan sudah panjang. Menggulir riwayat dan mengetik tidak lagi tersendat, dan berpindah percakapan tidak membuat layar berkedip kosong sesaat.",
    highlights: [
      "Riwayat pesan yang panjang digulir lebih mulus",
      "Berpindah antar percakapan tidak lagi mengosongkan layar sebelum pesan baru muncul",
    ],
  },
  {
    id: "2026-07-30-room-whiteboard",
    date: "2026-07-30",
    title: "Whiteboard kolaboratif di ruangan",
    category: "new",
    description:
      "Sekarang setiap ruangan bisa punya kanvas whiteboard tak terbatas untuk brainstorming bareng — sticky note, bentuk, panah, coretan tangan, teks, frame, dan gambar. Semua yang Anda lakukan langsung terlihat oleh rekan yang membuka papan yang sama, lengkap dengan kursor mereka. Satu view Whiteboard bisa menampung banyak papan, jadi tiap topik atau sesi bisa punya papannya sendiri.",
    highlights: [
      "Tambahkan lewat \"Tambah view\" di ruangan, lalu pilih jenis \"Whiteboard\"",
      "Banyak papan per ruangan: buat papan baru, ubah nama, duplikat, atau hapus — lewat menu ⋯ di daftar papan sisi kiri maupun di header papan yang sedang dibuka, lengkap dengan pratinjau tiap papan",
      "Kolaborasi realtime: kursor rekan, avatar siapa saja yang sedang membuka, dan objek yang bergerak terlihat langsung saat digeser",
      "Alat lengkap: pilih, tangan, sticky note, teks, persegi, elips, diamond, segitiga, panah, garis, konektor yang menempel ke objek, pena, stabilo, penghapus, frame, gambar, dan laser pointer",
      "Rapi otomatis: garis bantu perataan saat menggeser, tahan Shift untuk mengunci arah atau menjaga proporsi, dan menu perataan/sebar untuk banyak objek sekaligus",
      "Panel gaya kontekstual: warna isi & garis, gaya isian, tebal/jenis garis, ujung panah, font, ukuran teks, transparansi, dan radius sudut",
      "Pintasan ala Figma/Miro: V pilih, N sticky, T teks, R persegi, O elips, P pena, H tangan, Ctrl+Z urungkan, Ctrl+D duplikat, Del hapus, 1 muat seluruh papan",
      "Tempel gambar langsung dari clipboard atau seret file ke kanvas; klik ganda di area kosong langsung membuat sticky note",
      "Peta mini untuk melompat cepat di papan yang luas, plus ekspor papan (atau hanya objek terpilih) ke PNG, SVG, atau JSON",
      "Latar kanvas bisa diganti: titik, kotak, garis, atau polos — dan seluruh papan mengikuti tema terang/gelap aplikasi",
    ],
  },
  {
    id: "2026-07-28-gantt-inline-create",
    date: "2026-07-28",
    title: "Buat tugas langsung di kanvas Gantt",
    category: "new",
    description:
      "Tidak perlu lagi membuka dialog \"Tugas baru\" hanya untuk menaruh satu tugas di linimasa. Di baris paling bawah kanvas Gantt, tarik rentang tanggal yang Anda mau, ketik judulnya, lalu tekan Enter — tugas langsung muncul sebagai bar di tanggal itu, mirip cara kerja Notion.",
    highlights: [
      "Tarik rentang di baris \"Tambah tugas\" untuk menentukan tanggal mulai dan tenggat sekaligus",
      "Klik sekali (tanpa menarik) memakai durasi default 5 hari mulai dari tanggal yang diklik — bayangan rentangnya sudah terlihat saat kursor diarahkan ke kanvas",
      "Tombol \"Tambah tugas\" di kolom kiri membuka draf 5 hari mulai dari hari ini",
      "Saat mengetik judul: Enter menyimpan, Esc membatalkan, Ctrl+panah menggeser tanggal mulai, Alt+panah menggeser tenggat",
      "Tugas dibuat dengan pengaturan default papan (tahap awal, prioritas Sedang, ikut tab kelompok/fase yang sedang dibuka) — PIC, tag, dan detail lain diisi menyusul lewat panel detail tugas",
      "Kalau penyimpanan gagal, judul dan rentang yang sudah diketik tidak hilang",
      "Perbaikan: tanggal yang dibuat/digeser di kanvas Gantt kini sama persis dengan yang tampil di panel detail tugas dan daftar — sebelumnya bisa meleset satu hari",
      "Perbaikan: bar yang sedang digeser tidak lagi menembus kolom daftar tugas di kiri, dan kartu ringkasan tugas tidak lagi menggantung di layar selama bar digeser",
    ],
  },
  {
    id: "2026-07-28-room-task-groups",
    date: "2026-07-28",
    title: "Kelompok tugas di ruangan non-brand",
    category: "new",
    description:
      "Ruangan HQ/Team yang tidak terikat brand kini bisa memecah papan tugasnya menjadi beberapa kelompok — misalnya Rekrutmen, Acara kantor, Operasional — lengkap dengan tab pemilih di atas papan, seperti tab fase di ruangan brand. Tab pertama, \"Umum\", berisi tugas yang belum dikelompokkan.",
    highlights: [
      "Manager ruangan menambah/mengurutkan/menghapus kelompok lewat tombol \"Kelola kelompok\"",
      "Semua kelompok memakai kolom papan yang sama, jadi List, Linimasa, dan Kalender tetap menggabungkan seluruh tugas ruangan dengan status yang sejajar",
      "Pindahkan tugas antar kelompok dari panel detail tugas",
      "Tugas yang sudah ada tidak berpindah ke mana pun — semuanya tetap di tab \"Umum\"",
      "Menghapus kelompok tidak menghapus tugasnya: tugas kembali ke \"Umum\"",
      "Ruangan yang belum membuat kelompok tampil persis seperti sebelumnya, tanpa tab",
    ],
  },
  {
    id: "2026-07-28-task-start-date",
    date: "2026-07-28",
    title: "Tugas punya tanggal mulai — bar Gantt bisa dipindah utuh",
    category: "new",
    description:
      "Selain Deadline, tugas kini punya kolom Mulai yang bisa Anda isi sendiri. Karena awal bar tidak lagi terpaku pada tanggal tugas dibuat, bar di Gantt bisa digeser utuh ke tanggal lain tanpa mengubah durasinya. Tanggal tugas dibuat tetap disimpan dan dipakai sebagai awal bar selama tanggal mulai belum diisi.",
    highlights: [
      "Kolom \"Mulai\" di form Tugas baru dan di panel detail tugas — opsional, boleh dikosongkan",
      "Geser bar Gantt untuk memindahkan mulai + tenggat sekaligus (durasi tetap)",
      "Tarik ujung kiri bar untuk mengubah tanggal mulai, ujung kanan untuk mengubah tenggat",
      "Keyboard: panah kiri/kanan menggeser jadwal, Alt+panah ubah tenggat, Ctrl+panah ubah tanggal mulai, Shift untuk per minggu",
      "Kartu Kanban: tugas yang belum waktunya mulai menampilkan \"Mulai 3 Agu\" (biru) alih-alih hitung mundur tenggat; rentang lengkap muncul saat kursor diarahkan ke chip",
      "Chip tanggal di kartu Kanban sekaligus jadi tempat mengatur tanggal mulai dan deadline",
      "Tanggal mulai tidak boleh lewat dari deadline — ditolak dengan pesan jelas",
    ],
  },
  {
    id: "2026-07-27-content-plan-gantt-view",
    date: "2026-07-27",
    title: "Tampilan Gantt di Content Plan",
    category: "new",
    description:
      "Content Plan sekarang punya dua tampilan: Tabel seperti biasa, dan Gantt untuk melihat seluruh jadwal konten dalam satu linimasa. Setiap konten digambar sebagai dua bar — Copywriting di atas, Design di bawah — dengan wajik berwarna sebagai tanggal posting, jadi kelihatan mana yang menumpuk, mana yang lewat tenggat.",
    highlights: [
      "Tombol Tabel / Gantt di baris alat; filter dan pencarian yang aktif tetap berlaku di kedua tampilan",
      "Warna bar mengikuti status kerja, dan bar yang tenggatnya lewat tapi belum terbit diberi garis merah",
      "Geser bar (atau tekan panah kiri/kanan saat bar dipilih, Shift untuk per minggu) untuk mengubah tenggat — langsung tersimpan",
      "Skala Hari / Minggu / Bulan, tombol \"Hari ini\", dan pengelompokan per PIC, jenis, atau usage",
      "Arahkan mouse ke bar untuk kartu ringkasan: status, tenggat, tanggal posting, progres, dan PIC",
      "Konten yang belum punya tenggat maupun tanggal posting didaftar terpisah di bawah linimasa",
    ],
  },
  {
    id: "2026-07-27-content-plan-sticky-title-column",
    date: "2026-07-27",
    title: "Judul konten tetap terlihat saat menggeser tabel Content Plan",
    category: "improved",
    description:
      "Tabel Content Plan lebih lebar dari layar, jadi begitu digeser ke kanan kolom \"Konten\" ikut hilang dan sulit tahu baris yang sedang diisi itu konten yang mana. Kolom judul (beserta kotak centang di sebelahnya) kini menempel di tepi kiri dan tetap terlihat sejauh apa pun tabel digeser.",
    highlights: [
      "Kolom \"Konten\" dan kotak centang Kanban tetap menempel di kiri saat tabel digeser ke kanan/kiri",
      "Ada garis pemisah tipis sebagai penanda batas kolom yang dikunci",
      "Baris tetap ikut menyala saat disorot mouse, dan judul kolom tetap menempel di atas seperti sebelumnya",
      "Berlaku di tampilan desktop; tampilan ponsel tetap memakai kartu per konten",
    ],
  },
  {
    id: "2026-07-25-wiki-slash-menu-position",
    date: "2026-07-25",
    title: "Perbaikan: menu \"/\" di Wiki tidak lagi melompat keluar layar",
    category: "fixed",
    description:
      "Saat mengetik \"/\" di Wiki Space Pribadi maupun Wiki Ruangan, daftar perintah kadang muncul jauh dari kursor — melompat ke atas sampai terpotong di luar layar, atau bergeser ke kanan. Posisinya ternyata bergantung pada letak pointer mouse, sehingga gangguannya muncul-hilang tanpa pola yang jelas. Menu kini selalu menempel tepat di bawah kursor ketik.",
    highlights: [
      "Menu \"/\" muncul persis di bawah kursor, tidak lagi melompat ke atas layar atau bergeser ke kanan",
      "Kalau ruang di bawah kursor tidak cukup (mis. mengetik di bagian bawah halaman), menu otomatis membuka ke atas kursor — bukan dipaksa menempel ke tepi layar",
      "Berlaku untuk Wiki Space Pribadi dan Wiki Ruangan",
    ],
  },
  {
    id: "2026-07-25-logistics-schedule-integrity-fixes",
    date: "2026-07-25",
    title: "Perbaikan penting: data stok & jadwal berulang kini akurat",
    category: "fixed",
    description:
      "Dua masalah yang bisa merusak data ditemukan dan diperbaiki setelah perombakan tampilan Logistik & Kalender kemarin. Mengedit acara berulang dengan pilihan \"Seluruh seri\" tidak lagi menghapus kejadian-kejadian sebelumnya, dan mengoreksi mutasi stok untuk kedua kalinya tidak lagi membuat stok produk melenceng. Sejumlah gangguan pemakaian sehari-hari ikut dibereskan: filter tidak lagi ter-reset saat pindah tab, perpindahan tab jadi instan, dan angka \"Perlu perhatian\" konsisten di seluruh halaman.",
    highlights: [
      "Kalender: edit acara berulang dengan \"Seluruh seri\" kini benar-benar mengubah semua kejadian — yang sudah lewat tetap tersimpan. Kalau jam/tanggal diubah, seluruh seri bergeser dengan selisih yang sama",
      "Kalender: tampilan Agenda punya tombol \"Tampilkan acara sebelumnya\", sehingga acara yang sudah lewat bisa dibuka lagi dari HP",
      "Inventori: koreksi mutasi yang sudah pernah dikoreksi tidak lagi membuat stok produk salah hitung — form koreksi juga menampilkan angka terkini, bukan angka lama",
      "Inventori: mutasi yang sudah di-void tidak bisa dikoreksi/di-void ulang, dan kartu \"Mutasi terakhir\" di Ringkasan kini menampilkan nilai setelah koreksi lengkap dengan penanda \"Di-void\" / \"Dikoreksi\"",
      "Inventori: pindah tab kini instan tanpa halaman berkedip, dan filter di tab Mutasi maupun Stok & Reorder tidak hilang saat berpindah tab",
      "Inventori: angka \"Perlu perhatian\" di kartu KPI, label tab, dan filter tabel kini memakai satu perhitungan yang sama",
      "Inventori: pencarian di tab Stok & Reorder bisa memakai kategori produk lagi (mis. \"body lotion\")",
    ],
  },
  {
    id: "2026-07-24-personal-note-version-table-fix",
    date: "2026-07-24",
    title: "Perbaikan: menambah Catatan Pribadi tidak lagi gagal",
    category: "fixed",
    description:
      "Membuat catatan baru di Space Pribadi sempat gagal dengan pesan error karena tabel riwayat versi belum terpasang di server. Tabelnya kini dibuat, sehingga catatan tersimpan normal dan riwayat versinya langsung ikut tercatat sejak versi pertama.",
    highlights: [
      "Catatan Pribadi baru tersimpan tanpa error",
      "Riwayat versi catatan tercatat sejak awal, bisa ditelusuri seperti Wiki ruangan",
    ],
  },
  {
    id: "2026-07-24-logistics-ui-redesign",
    date: "2026-07-24",
    title: "Tampilan baru modul Logistik & Kalender: lebih simpel dan intuitif",
    category: "improved",
    description:
      "Halaman Inventori, Produk & SKU, dan Vendor Maklon dirombak total mengikuti bahasa visual dashboard eksekutif — header konsisten, kartu KPI berwarna status, dan tabel yang lebih mudah dipindai. Duplikasi yang membingungkan dibersihkan: navigasi pil ganda dihapus, form catat mutasi kini satu panel samping dengan tombol yang selalu terlihat, dan info forecast/reorder dikumpulkan di satu tempat. Kalender (semua peran) juga diperbarui: klik tanggal kini membuka detail hari, plus tampilan Agenda baru yang ramah HP.",
    highlights: [
      "Inventori: 4 tab baru (Ringkasan · Mutasi · Stok & Reorder · Audit) — tab Stok dan Forecast yang tumpang tindih digabung jadi satu; posisi tab tersimpan di alamat halaman sehingga bisa dibagikan",
      "Kartu \"Perlu perhatian\" bisa diklik langsung menuju daftar SKU yang harus dipesan, sudah terfilter",
      "Catat mutasi stok kini lewat panel samping dengan tombol \"Catat mutasi\" yang selalu terlihat — tidak ada lagi form dobel di dua tab",
      "Editor produk pindah ke panel samping 4 seksi (Identitas · Stok & reorder · Rantai vendor · Pipeline) — tidak perlu lagi scroll dialog panjang",
      "Vendor Maklon: kartu ringkasan baru (rata-rata lead time, SKU terhubung, penerimaan 30 hari) dan penjelasan permanen untuk parameter lead time / safety / review PO",
      "Kalender: klik tanggal membuka daftar acara hari itu (bukan langsung form buat acara), tampilan Agenda baru untuk HP, filter \"Acara saya\", dan warna acara per pembuat",
      "Semua konfirmasi hapus kini memakai dialog aplikasi yang jelas, bukan popup browser",
      "Label menu diseragamkan ke Bahasa Indonesia: Inventori, Produk & SKU, Kalender, Absensi, Vendor Maklon",
    ],
  },
  {
    id: "2026-07-23-pdf-list-marker-clipping",
    date: "2026-07-23",
    title: "PDF: nomor daftar tidak lagi terpotong di tepi halaman",
    category: "fixed",
    description:
      "Saat mengunduh PDF dari konten yang memuat daftar bernomor, penanda daftar yang lebar — seperti \"10.\", \"12.\", atau angka romawi \"viii.\" — meluber ke luar area daftar dan terpotong di batas cetak halaman. Ruang untuk penanda kini dilebarkan sehingga nomor selalu tampil utuh, sekaligus tidak pernah menyentuh tepi kertas.",
    highlights: [
      "Daftar bernomor dua digit atau lebih (10, 11, 12, …) tampil penuh di PDF",
      "Daftar angka romawi (i, ii, …, viii, ix) juga tidak lagi terpotong",
      "Berlaku di semua unduhan PDF yang memakai editor: Wiki, Catatan Pribadi, dan draft konten",
    ],
  },
  {
    id: "2026-07-23-server-side-pdf-engine",
    date: "2026-07-23",
    title: "PDF makin rapi & ringan: kini dirender server, bukan lagi screenshot browser",
    category: "improved",
    description:
      "Semua unduhan PDF di aplikasi (Wiki, Catatan Pribadi, Laporan Riset, Concept Lab, Strategi Brand, Creative Guideline, laporan SEO) kini dirender di server oleh headless Chromium menjadi PDF vektor asli — bukan lagi screenshot halaman (html2canvas) yang ditempel jadi gambar via jsPDF. Teks jadi bisa diseleksi/dicari di PDF, ukuran file jauh lebih kecil, dan tampilan warna/tabel/gambar mengikuti persis apa yang ada di editor.",
    highlights: [
      "Ukuran file PDF turun drastis untuk konten teks/tabel biasa — dulu bisa puluhan MB karena berupa gambar raster",
      "Teks di PDF kini bisa diseleksi, dicari, dan disalin — bukan lagi gambar pixel",
      "Berlaku di semua unduhan PDF: Wiki ruangan, Catatan Pribadi, Laporan Riset, Concept Lab, Strategi Brand, Creative Guideline, dan laporan SEO",
      "Mesin PDF lama berbasis html2canvas + jsPDF dibuang seluruhnya",
    ],
  },
  {
    id: "2026-07-23-personal-notes-wiki-parity",
    date: "2026-07-23",
    title: "Catatan Pribadi: kini selengkap Wiki ruangan",
    category: "improved",
    description:
      "Catatan di Space Pribadi disamakan dengan Wiki ruangan versi terbaru. Tampilannya kini ala Notion — judul besar, baris properti kalem, konten di kolom tengah tanpa toolbar permanen (format lewat menu melayang dan perintah /) — plus Daftar Isi otomatis, riwayat versi dengan pulihkan, unduh ke berbagai format, dan bagian backlink. Fitur kolaborasi (komentar, presence, kunci edit) sengaja tidak dibawa karena catatan pribadi hanya milikmu.",
    highlights: [
      "Riwayat versi otomatis: setiap perubahan di-checkpoint berkala dan bisa dibandingkan lalu dipulihkan kapan saja",
      "Unduh catatan sebagai PDF, Word (DOCX), HTML, Markdown, atau teks biasa",
      "Daftar Isi otomatis dari heading, dan daftar backlink dari catatan lain yang menaut ke catatan yang sedang dibuka",
      "Draft lokal yang tertunda kini dikirim ulang otomatis begitu koneksi internet kembali",
    ],
  },
  {
    id: "2026-07-23-wiki-editor-notion-upgrade",
    date: "2026-07-23",
    title: "Wiki: editor rasa Notion — tabel lebih pintar, blok baru, dan PDF rapi",
    category: "new",
    description:
      "Editor wiki (juga Catatan Pribadi dan draft konten SEO) dirombak besar. Tabel kini punya kontrol ala Notion: arahkan kursor ke tabel untuk memunculkan grip baris/kolom berisi menu sisip, duplikat, gabung/pisah cell, sampai hapus baris/kolom — plus tombol + di tepi tabel dan garis bantu resize yang lebih mudah ditarik. Ada juga rata teks, warna & highlight, menu format melayang saat menyeleksi teks, blok Callout dan Toggle, geser-susun blok dengan handle ⠿, serta Daftar Isi otomatis. Export PDF diperbaiki total: bullet tidak lagi hilang, tabel dan gambar tampil sesuai editor, dan teks tidak terpotong di batas halaman.",
    highlights: [
      "Tampilan halaman ala Notion: judul besar, aksi halaman dirapikan ke ikon di pojok, tag & halaman induk jadi baris properti yang kalem, konten di kolom tengah — tanpa toolbar permanen; format lewat menu melayang saat seleksi dan perintah /",
      "Komentar kini terbuka sebagai panel geser di sisi kanan (bukan lagi menumpuk di bawah halaman), dibuka lewat tombol Komentar berlonceng jumlah di pojok kanan atas",
      "Tabel: hapus/sisip/duplikat baris & kolom lewat grip hover atau toolbar, gabung/pisah cell, toggle header, tombol + di tepi tabel",
      "Format baru: rata kiri/tengah/kanan/justify, warna teks & highlight, callout (info/tips/peringatan/bahaya), toggle list yang bisa dilipat",
      "Menu melayang muncul saat teks diseleksi; slash menu (/) kini berikon, berkelompok, dan hasilnya diurutkan sesuai relevansi",
      "Drag handle ⠿ untuk memindah blok, dan panel Daftar Isi otomatis dari heading di halaman wiki",
      "Export PDF: bullet point selalu tampil, tabel berbingkai rapi, gambar mengikuti perataan, dan halaman dipotong di antara blok — bukan di tengah kalimat",
    ],
  },
  {
    id: "2026-07-23-performance-overhaul",
    date: "2026-07-23",
    title: "Aplikasi lebih cepat dan ringan di seluruh halaman",
    category: "improved",
    description:
      "Perombakan performa menyeluruh: server tidak lagi mengulang pekerjaan yang sama di setiap klik, halaman kini hanya mengunduh komponen berat (chart, editor, panel suara, pratinjau PDF) saat benar-benar dipakai, dan unduhan file besar tidak lagi membebani memori server. Efeknya terasa sebagai pindah halaman yang lebih gesit dan halaman yang lebih cepat terbuka — tanpa ada fitur yang berubah cara pakainya.",
    highlights: [
      "Navigasi antar halaman lebih responsif — data sidebar dan pengaturan tampilan kini disimpan sementara (cache) dan diperbarui otomatis saat ada perubahan",
      "Buka halaman lebih ringan: pemutar suara, chart, editor teks, dan pratinjau PDF baru diunduh saat digunakan",
      "Unduh file atau folder besar (ZIP) kini mengalir langsung sehingga server tetap stabil walau beberapa orang mengunduh bersamaan",
      "Pencarian wiki/dokumen dan ringkasan keuangan lebih cepat berkat penataan index database",
      "Tab yang ditinggal di latar belakang berhenti membebani server dan otomatis menyegarkan diri saat dibuka kembali",
    ],
  },
  {
    id: "2026-07-22-voice-screenshare-layout",
    date: "2026-07-22",
    title: "Voice channel: tampilan saat share screen tidak lagi terpotong",
    category: "fixed",
    description:
      "Saat ada yang share screen dan peserta voice banyak, kartu peserta di sisi kiri memanjang keluar layar tanpa bisa digulir, dan tampilan share screen ikut terpotong bagian bawahnya. Sekarang daftar peserta bisa digulir dan share screen selalu tampil utuh. Bonus: bila lebih dari satu orang share screen, Anda bisa memilih tontonan dengan mengeklik kartunya.",
    highlights: [
      "Daftar peserta di samping share screen kini bisa digulir bila tidak muat",
      "Share screen tampil utuh, tidak lagi terpotong bar kontrol di bawah",
      "Share screen terbaru otomatis tampil besar; klik kartu peserta lain untuk menjadikannya tampilan utama",
      "Klik tampilan besar untuk kembali ke pilihan otomatis",
    ],
  },
  {
    id: "2026-07-22-upload-creative-file-formats",
    date: "2026-07-22",
    title: "Unggah: dukung file desain (AI, PSD, Premiere, After Effects, Blender, dll.)",
    category: "improved",
    description:
      "Sesuai masukan tim kreatif, unggahan kini menerima berkas sumber desain — Adobe Illustrator (.ai), Photoshop (.psd/.psb), Premiere Pro (.prproj), After Effects (.aep), Blender (.blend), serta banyak format 3D, video, audio, dan alat desain lain. Sebelumnya sebagian format ini bisa ditolak “Tipe file tidak diizinkan” tergantung komputer, dan di kolom chat malah tak bisa dipilih di jendela file. Berlaku di Documents, File Pribadi, lampiran tugas, dan chat.",
    highlights: [
      "Adobe: .ai, .eps, .psd, .psb, .indd, .idml, .xd, .prproj, .aep, .aepx",
      "3D & motion: .blend, .c4d, .fbx, .obj, .ma/.mb, .max, .stl, .glb/.gltf",
      "Alat desain lain: Figma, Sketch, Affinity, CorelDRAW, Procreate, Krita, GIMP",
      "Format dikenali dari ekstensi file sehingga tak lagi tergantung tebakan tipe oleh browser",
    ],
  },
  {
    id: "2026-07-22-documents-bulk-download-folders",
    date: "2026-07-22",
    title: "Documents: tombol Unduh kini aktif saat memilih folder",
    category: "fixed",
    description:
      "Saat memilih satu atau beberapa folder (atau campuran folder dan file), tombol Unduh di bar aksi mati dan tak bisa ditekan — unduhan massal dulu hanya mendukung file. Sekarang folder, file, maupun campuran keduanya bisa diunduh sekaligus sebagai satu berkas ZIP; isi tiap folder tersusun rapi di bawah nama foldernya.",
    highlights: [
      "Pilih beberapa folder lalu Unduh kini menghasilkan satu ZIP berisi semua folder beserta isinya",
      "Bisa mencampur folder dan file dalam satu kali unduh",
    ],
  },
  {
    id: "2026-07-22-documents-drag-move-not-upload",
    date: "2026-07-22",
    title: "Documents: menyeret file untuk memindahkan tidak lagi dikira unggah",
    category: "fixed",
    description:
      "Saat menyeret file di dalam folder untuk memindahkannya ke folder lain, aplikasi kadang salah mengira Anda sedang mengunggah dari komputer — panel “Lepas untuk mengunggah” muncul dan saat dilepas file malah terunggah ulang. Penyebabnya: menyeret dari thumbnail gambar memicu seret gambar bawaan browser. Sekarang seret selalu diperlakukan sebagai pemindahan item.",
    highlights: [
      "Menyeret file lewat gambar pratinjaunya kini memindahkan, bukan mengunggah ulang",
      "Panel unggah hanya muncul untuk file yang benar-benar diseret dari komputer",
    ],
  },
  {
    id: "2026-07-21-documents-drag-drop-visual-fix",
    date: "2026-07-21",
    title: "Documents: tampilan seret-lepas file/folder tidak lagi berantakan",
    category: "fixed",
    description:
      "Saat menyeret file atau folder untuk dipindahkan, yang ikut tertarik terlihat seperti potongan besar halaman, bukan item yang Anda seret. Sekarang muncul label kecil berisi ikon dan nama item yang sedang diseret, dan folder tujuan tersorot saat item melayang di atasnya sehingga jelas ke mana item akan jatuh.",
    highlights: [
      "Label seret menampilkan nama item; bila memilih beberapa item sekaligus, jumlah sisanya ditandai +N",
      "Folder tujuan tersorot saat item berada di atasnya, baik di tampilan grid maupun daftar",
      "Menyeret file dari komputer ke area Documents kembali memunculkan panel unggah walau melewati kartu folder",
    ],
  },
  {
    id: "2026-07-21-documents-pindah-folder-fix",
    date: "2026-07-21",
    title: "Documents: memindahkan folder lewat tombol Pindahkan tidak lagi ditolak",
    category: "fixed",
    description:
      "Saat memilih satu atau beberapa folder lalu menekan tombol Pindahkan, aplikasi selalu menolak dengan pesan “Anda tidak dapat memindahkan satu atau lebih file terpilih”, padahal folder tersebut memang milik Anda. Pengecekan izinnya keliru karena hanya menghitung file terpilih dan mengabaikan folder. Sekarang folder, file, maupun campuran keduanya bisa dipindahkan seperti biasa.",
    highlights: [
      "Pilih folder saja lalu Pindahkan kini berfungsi — isi folder ikut berpindah otomatis",
      "Tombol Pindahkan hanya muncul bila semua item terpilih memang boleh Anda pindahkan",
    ],
  },
  {
    id: "2026-07-21-content-plan-jam-posting",
    date: "2026-07-21",
    title: "Content Planning: jam posting dan saran jam efektif dari AI",
    category: "new",
    description:
      "Setiap konten kini bisa diberi jam posting, bukan cuma tanggal — penting saat ada lebih dari satu postingan di hari yang sama supaya pembagiannya efektif. Tombol Saran Jam AI menganalisis seluruh konten terjadwal dan mengusulkan jam yang efektif untuk audiens Indonesia, lengkap dengan alasannya, dan Anda tinggal memilih mana yang ingin diterapkan.",
    highlights: [
      "Kolom Posting menampilkan tanggal beserta jam, dan urutan tabel mengikuti jam dalam hari yang sama",
      "Penanda otomatis pada hari yang berisi lebih dari satu konten — berwarna kuning bila masih ada jam yang kosong atau bentrok",
      "Saran Jam AI menyebar konten di hari yang sama minimal berjarak tiga jam dan mempertahankan jam yang sudah Anda isi kecuali bentrok",
      "Hasil saran ditampilkan per tanggal dengan alasan singkat; centang yang ingin dipakai lalu terapkan sekaligus",
      "Jam posting ikut tampil di kartu content planning halaman Untuk Saya",
    ],
  },
  {
    id: "2026-07-21-content-plan-fixes",
    date: "2026-07-21",
    title: "Content Planning: video Reels bisa diunggah, slide carousel tidak lagi hilang diam-diam",
    category: "fixed",
    description:
      "Beberapa perbaikan penting di halaman Content Planning: file video kini muncul saat memilih file design untuk Reels dan Single Feed, mengubah jenis konten dari Carousel meminta konfirmasi lebih dulu karena slide selain yang pertama akan dihapus permanen, dan dua baris dengan nama konten sama tidak lagi ada yang terlewat saat ditambahkan ke Kanban.",
    highlights: [
      "Pemilih file design untuk Reels dan Single Feed kini menampilkan file video — sebelumnya hanya gambar dan dokumen",
      "Konfirmasi sebelum mengubah jenis dari Carousel bila ada lebih dari satu slide, karena slide sisanya dihapus permanen",
      "Tanggal tidak lagi bergeser satu hari antara tampilan tabel dan form edit",
      "Tambahkan ke Kanban tidak lagi melewati baris kedua yang judul kontennya kebetulan sama",
    ],
  },
  {
    id: "2026-07-21-room-documents-drive",
    date: "2026-07-21",
    title: "Documents: riwayat versi, berbagi tautan, sampah, dan favorit ala Google Drive",
    category: "new",
    description:
      "Documents di setiap Room naik kelas menjadi penyimpanan tim yang lengkap. File kini punya riwayat versi, bisa dibagikan ke anggota tertentu atau lewat tautan publik, dan file yang dihapus masuk ke Sampah dulu sehingga masih bisa dipulihkan. Sidebar baru menyediakan tampilan Semua file, Favorit, Terbaru, dan Sampah beserta ringkasan penyimpanan.",
    highlights: [
      "Riwayat versi: unggah versi baru dengan catatan, unduh versi lama, atau pulihkan versi lama tanpa kehilangan riwayat",
      "Sampah: hapus tidak langsung permanen — ada tombol Urungkan, bisa dipulihkan, dan baru benar-benar terhapus saat Hapus permanen",
      "Berbagi: beri anggota ruangan akses Viewer atau Editor, atau buat tautan publik hanya-baca yang bisa dibuka tanpa login (folder terunduh sebagai ZIP)",
      "Favorit dan tampilan Terbaru untuk menemukan kembali file yang sering dipakai",
      "Riwayat aktivitas: siapa mengunggah, mengganti nama, memindahkan, membagikan, atau menghapus apa dan kapan",
    ],
  },
  {
    id: "2026-07-21-room-documents-search-move",
    date: "2026-07-21",
    title: "Documents: pencarian sampai ke isi file, filter lengkap, dan pindah folder",
    category: "improved",
    description:
      "Mencari dan merapikan dokumen jadi jauh lebih cepat. Pencarian kini menjangkau teks di dalam dokumen, bukan hanya nama file dan tag, dan berlaku ke seluruh ruangan. Folder kini bisa dipindahkan beserta seluruh isinya, termasuk dengan menyeret item ke folder tujuan.",
    highlights: [
      "Cari berdasarkan kata di dalam dokumen, dengan filter tipe file, waktu unggah, pengunggah, dan tag",
      "Urutkan menurut nama, ukuran, tipe, pengunggah, atau waktu; pilih tampilan grid atau daftar dan ukuran kartu",
      "Pindahkan folder beserta isinya, pilih file dan folder sekaligus, atau seret ke folder tujuan di kartu, sidebar, maupun breadcrumb",
      "Anggota dengan akses Editor kini bisa mengganti nama, memindahkan, dan menghapus — tidak lagi khusus manager ruangan",
      "Daftar dimuat bertahap sehingga folder berisi ratusan file tetap ringan dibuka",
    ],
  },
  {
    id: "2026-07-19-voice-audio-settings",
    date: "2026-07-19",
    title: "Voice call: pengaturan suara — atur volume per orang dan pilih perangkat audio",
    category: "new",
    description:
      "Group call kini punya tombol Pengaturan suara di deret kontrol panggilan. Kecilkan atau senyapkan suara peserta tertentu tanpa memengaruhi yang lain, pilih mikrofon dan output suara yang dipakai, serta atur peredam bising, pembatalan gema, dan penguatan otomatis. Semua preferensi diingat untuk panggilan berikutnya di perangkat yang sama.",
    highlights: [
      "Volume per peserta 0–100% — peserta yang dikecilkan tetap dikecilkan di panggilan berikutnya",
      "Pilih perangkat mikrofon dan output suara langsung di tengah panggilan",
      "Toggle peredam bising, pembatalan gema, dan penguatan otomatis berlaku tanpa perlu keluar-masuk panggilan",
      "Mode tuli tetap menyenyapkan semua audio; saat dibuka, volume per peserta kembali seperti semula",
      "Tersedia di panel panggilan maupun jendela mini melayang",
    ],
  },
  {
    id: "2026-07-18-room-voice-channels",
    date: "2026-07-18",
    title: "Voice channel: group call ala Discord langsung di dalam Room",
    category: "new",
    description:
      "Setiap Room kini bisa memiliki voice channel untuk group call bersama tim — bicara lewat mikrofon, nyalakan kamera, dan share screen tanpa keluar dari DCC. Panggilan tetap tersambung saat berpindah halaman: jendela kecil melayang menampilkan video dan kontrol, dan bisa digeser ke posisi mana pun.",
    highlights: [
      "Buat channel bertipe Voice dari sidebar Team Chat (toggle # menjadi ikon suara)",
      "Kontrol lengkap: mute mic, kamera, share screen, mode tuli, dan keluar panggilan",
      "Sidebar menampilkan siapa saja yang sedang tersambung di tiap voice channel",
      "Panggilan tetap aktif di seluruh aplikasi — jendela mini melayang bisa digeser dan diperbesar kembali",
      "Tampilan panggilan mengikuti tema DCC, termasuk tema kustom dan mode terang/gelap",
    ],
  },
  {
    id: "2026-07-18-team-chat-polish",
    date: "2026-07-18",
    title: "Team Chat: navigasi riwayat dan indikator yang lebih nyaman",
    category: "improved",
    description:
      "Membaca riwayat chat kini lebih nyaman: tombol “Ke pesan terbaru” muncul saat menggulir ke atas dan berubah menjadi penanda jumlah pesan baru yang masuk. Indikator mengetik, tampilan channel kosong, dan penanda channel aktif juga diperhalus.",
    highlights: [
      "Tombol lompat ke pesan terbaru dengan hitungan pesan baru saat sedang membaca riwayat",
      "Indikator “sedang mengetik” dengan animasi titik dan nama pengirim yang jelas",
      "Channel yang sedang dibuka ditandai garis aksen di sisi kiri, ala Discord",
    ],
  },
  {
    id: "2026-07-17-attendance-multiple-sessions-details",
    date: "2026-07-17",
    title: "Absensi multi-sesi dan koreksi keterangan kini lebih akurat",
    category: "fixed",
    description:
      "Menu Absensi kini selalu menentukan Check In atau Check Out dari aktivitas terbaru, termasuk saat bekerja dalam beberapa sesi pada hari yang sama. Rencana kerja dan tugas selesai yang terlupa juga dapat ditambahkan atau diperbarui dari riwayat absensi hari ini tanpa mengubah waktu maupun status kehadiran.",
    highlights: [
      "Urutan Check In, Check Out, lalu Check In kembali kini menampilkan aksi Check Out yang benar",
      "Rencana kerja dan tugas selesai hari ini dapat ditambah, diubah, atau dikosongkan",
      "Status pengguna, rekap admin, dan ringkasan AI memakai sesi absensi terbaru secara konsisten",
      "Pergantian hari absensi mengikuti zona waktu Asia/Jakarta",
    ],
  },
  {
    id: "2026-07-16-changelog-page-redesign",
    date: "2026-07-16",
    title: "Changelog baru: lebih mudah mencari dan memindai pembaruan",
    category: "improved",
    description:
      "Halaman Apa yang Baru kini memiliki tampilan timeline yang lebih terstruktur, pencarian cepat, dan filter kategori. Setiap rilis juga menampilkan detail dengan hierarki yang lebih jelas agar perubahan penting lebih mudah ditemukan di desktop maupun perangkat mobile.",
    highlights: [
      "Cari pembaruan berdasarkan fitur, modul, deskripsi, atau poin penting",
      "Filter cepat untuk fitur baru, peningkatan, dan perbaikan",
      "Timeline dikelompokkan per tanggal dengan tampilan responsif dan ramah tema",
    ],
  },
  {
    id: "2026-07-16-gamification-admin-tabs",
    date: "2026-07-16",
    title: "Admin gamifikasi kini lebih ringkas dan mudah dinavigasi",
    category: "improved",
    description:
      "Halaman admin gamifikasi kini memisahkan ringkasan, background, frame avatar, dan achievement ke dalam tab khusus. Informasi katalog juga diringkas agar status item aktif dan visual custom lebih cepat dipantau.",
    highlights: [
      "Navigasi tab baru menjaga setiap katalog tetap fokus tanpa halaman yang terlalu panjang",
      "Ringkasan performa 28 hari dan master switch tampil lebih sederhana",
      "Kartu katalog mengutamakan nama, status unlock, dan media yang relevan",
    ],
  },
  {
    id: "2026-07-16-meta-ad-library-background-polling",
    date: "2026-07-16",
    title: "Meta Ad Library tidak lagi berhenti karena batas waktu request",
    category: "fixed",
    description:
      "Proses pengambilan iklan Meta kini berjalan bertahap di background dan dilanjutkan oleh polling Research Hub. Batch yang masih berjalan atau sempat terputus dapat dipulihkan otomatis tanpa salah ditandai gagal saat Apify belum selesai.",
    highlights: [
      "Request tidak lagi menunggu actor Apify hingga sepuluh menit",
      "Status sementara dan gangguan fetch singkat akan dicoba lagi pada polling berikutnya",
      "Cron Research Hub ikut melanjutkan batch Meta Ad Library yang tertunda",
    ],
  },
  {
    id: "2026-07-16-research-team-mcp",
    date: "2026-07-16",
    title: "Research Hub: akses AI khusus Team yang lebih aman",
    category: "new",
    description:
      "Team kini dapat memakai MCP khusus Research Hub untuk menganalisis kompetitor, harga, review, tren, keyword, konsep produk, dan laporan riset tanpa membuka akses ke data sensitif DCC lainnya. Koneksi ini memakai token dan endpoint terpisah yang dibatasi hanya untuk Research Hub.",
    highlights: [
      "25 tool Research Hub tersedia melalui koneksi MCP khusus Team",
      "Tidak menyediakan akses ke finance, tugas, pengguna, ruangan, dokumen, inventori, absensi, atau approval",
      "Token Research ditolak otomatis bila digunakan ke endpoint DCC di luar Research Hub",
    ],
  },
  {
    id: "2026-07-15-research-hub-marketplace-logos",
    date: "2026-07-15",
    title: "Research Hub: logo platform di semua tampilan marketplace",
    category: "improved",
    description:
      "Shopee, Tokopedia, Lazada, TikTok Shop, Female Daily, dan Sociolla kini tampil dengan logo berwarna khas masing-masing — bukan lagi sekadar teks — di seluruh Research Hub: pilihan marketplace saat membuat riset, kartu & tabel produk, dropdown, dan halaman detail.",
    highlights: [
      "Logo muncul di Product Discovery, Review Intelligence, Competitor Tracker, dan Keyword Intel",
      "Riset multi-marketplace menampilkan deretan logo ringkas (nama muncul saat disorot)",
      "Komponen tabel & kartu produk yang sama juga dipakai Brand Hub, jadi logonya ikut konsisten di sana",
    ],
  },
  {
    id: "2026-07-15-seo-crawler-page-inventory",
    date: "2026-07-15",
    title: "SEO Crawler: inventaris semua halaman + hasil crawl tanpa menunggu cron",
    category: "improved",
    description:
      "Halaman detail crawl kini menyimpan dan menampilkan SEMUA halaman yang ditemukan — bukan hanya yang bermasalah — lengkap dengan status HTTP, skor on-page, metadata, jumlah link internal/eksternal, kedalaman klik, dan waktu muat. Selain itu, selama halaman crawler terbuka hasil crawl diambil otomatis begitu selesai; cron kini hanya cadangan.",
    highlights: [
      "Tab inventaris halaman baru di detail crawl: filter status (2xx/3xx/4xx/5xx), pencarian URL/judul, dan kolom skor on-page",
      "Halaman sehat ikut tersimpan sehingga cakupan crawl bisa diaudit, bukan cuma daftar masalah",
      "Crawl yang sedang berjalan dipantau langsung dari halaman (polling) — selesai lebih cepat tanpa menunggu jadwal cron",
    ],
  },
  {
    id: "2026-07-15-seo-keyword-competition-fix",
    date: "2026-07-15",
    title: "Perbaikan skala angka kompetisi keyword dari DataForSEO Labs",
    category: "fixed",
    description:
      "Angka kompetisi keyword dari DataForSEO Labs ternyata sudah berskala 0–1 tetapi sempat dibagi 100 lagi, sehingga nilai kompetisi tampil jauh lebih kecil dari seharusnya. Perhitungan diperbaiki dan data lama dikoreksi otomatis lewat migrasi.",
  },
  {
    id: "2026-07-15-kanban-stage-picker-overdue-lane",
    date: "2026-07-15",
    title: "Kanban dirombak: pilih Tahap (kolom) langsung dari tugas, kolom Overdue kini otomatis dua arah",
    category: "improved",
    description:
      "Kolom papan Kanban kini menjadi \"Tahap\" tugas yang sesungguhnya. Saat mengubah tugas dari detail atau daftar, kamu memilih kolom papan (termasuk kolom custom seperti Revisi) — bukan lagi status generik — dan kartunya benar-benar pindah. Kolom Overdue tetap ada tapi kini dikelola sistem dua arah: tugas yang lewat deadline masuk otomatis, dan begitu deadline-nya diundur kartunya keluar sendiri kembali ke Berjalan (dulu nyangkut selamanya).",
    highlights: [
      "Dropdown Status di detail tugas & daftar diganti dropdown Tahap berisi kolom papan aktif — kolom custom akhirnya bisa dipilih",
      "Ubah tahap dari mana pun (detail, daftar, papan) kini selalu memindahkan kartu — tidak ada lagi tugas \"Selesai\" yang nyangkut di kolom To-Do",
      "Kolom Overdue jadi lajur otomatis: deadline lewat → kartu masuk; deadline diundur → kartu keluar sendiri (langsung saat disimpan, tanpa menunggu cron)",
      "Kartu telat diberi label merah \"Telat X hari\" agar terlihat berapa lama tertunggak",
      "Saat membuat kolom custom, pilih kolom itu \"dihitung sebagai\" Berjalan / Dalam review / Diblokir untuk pelaporan & progres proyek",
      "Perbaikan: pindah tugas ke kolom custom dari tampilan Daftar sebelumnya selalu gagal di fase bawaan",
    ],
  },
  {
    id: "2026-07-15-dominatus-lab-bento-studio",
    date: "2026-07-15",
    title: "Dominatus Lab v3: satu bahasa desain \"Bento Studio\" + sidebar bisa diciutkan",
    category: "improved",
    description:
      "Seluruh Dominatus Lab kini memakai bahasa visual yang sama — tile bento hangat, papan metrik, dan kartu kaya statistik — yang sebelumnya hanya ada di SEO Toolkit. Beranda Lab, Research Hub, Brand & Creative Hub, dan Content Studio dirombak halaman demi halaman mengikuti standar itu, dan sidebar navigasi utama sekarang bisa diciutkan jadi rail ikon untuk kerja yang lebih lega.",
    highlights: [
      "Skin \"Bento Studio\" (dulu eksklusif SEO Toolkit) kini jadi tampilan baku semua modul Lab, dengan warna aksen khas tiap modul (teal SEO, ungu Research, pink Brand, amber Content)",
      "70+ halaman didesain ulang: strip ringkasan statistik, form pembuatan yang bisa dilipat, kartu kaya mini-stat, dan tabel dengan pencarian & pengurutan",
      "Beranda Lab tampil sebagai papan bento dengan pintasan & statistik live per modul",
      "Sidebar kiri utama bisa diciutkan jadi rail ikon (tombol di footer atau Ctrl/Cmd+B) — pilihan tersimpan otomatis",
      "Latar animasi aurora lama dihapus demi tampilan yang lebih bersih dan cepat",
    ],
  },
  {
    id: "2026-07-14-dominatus-lab-v2",
    date: "2026-07-14",
    title: "Dominatus Lab v2: ruang kerja riset terpisah dengan wajah baru",
    category: "improved",
    description:
      "Dominatus Lab kini terasa seperti aplikasi tersendiri: masuk dari menu Lab akan berpindah ke shell khusus dengan sidebar dan header sendiri, tema laboratorium (gelap/terang terpisah dari tema DCC), serta latar aurora beranimasi. Seluruh halaman Brand & Creative Hub, Research Hub, SEO Toolkit, dan Content Studio didesain ulang mengikuti bahasa visual Lab — kartu kaca, aksen warna khas tiap modul, dan grafik yang mengikuti palet Lab.",
    highlights: [
      "Shell Dominatus Lab sendiri: sidebar modul, header bersih, dan tombol Kembali ke DCC",
      "Tema Lab mengambil alih seluruh tampilan selama di dalam Lab — termasuk dialog, dropdown, dan toast — lalu tema DCC dipulihkan saat keluar",
      "60+ halaman modul dimigrasikan ke komponen Lab baru dengan aksen per modul (pink, violet, cyan, amber)",
      "Semua chart kini mengikuti palet Lab (tooltip & axis ikut tema, warna hardcoded dibersihkan)",
      "URL tidak berubah — semua tautan dan bookmark lama tetap berfungsi",
    ],
  },
  {
    id: "2026-07-14-dominatus-lab",
    date: "2026-07-14",
    title: "Dominatus Lab: satu pintu untuk semua modul riset & kreatif",
    category: "new",
    description:
      "Brand & Creative Hub, Research Hub, SEO Toolkit, dan Content Studio kini diakses lewat satu halaman launcher baru bernama Dominatus Lab — menggantikan empat menu terpisah di sidebar. Halamannya dilengkapi statistik langsung dari tiap modul, pintasan ke tool populer, dan mode terang/gelap sendiri.",
    highlights: [
      "Sidebar Project Manager, Market Analyst, dan tim studio kini menampilkan satu menu Dominatus Lab",
      "Setiap modul tampil sebagai kartu dengan angka live (laporan riset, keyword terlacak, ide konten, dan lainnya)",
      "Modul di luar akses peran tetap terlihat namun terkunci — hak akses tidak berubah",
      "Toggle mode terang/gelap khusus halaman Lab, terpisah dari tema aplikasi",
    ],
  },
  {
    id: "2026-07-13-seo-ai-visibility-keyword-gap-fixes",
    date: "2026-07-13",
    title: "SEO: AI Visibility lebih stabil & Keyword Gap lebih akurat",
    category: "fixed",
    description:
      "AI Visibility kini memakai format model DataForSEO yang benar untuk Gemini dan menyediakan pilihan Claude. Mesin Keyword Gap juga diperbaiki agar membandingkan union keyword organik setiap domain, membaca Page Intersection terbaru, serta menjelaskan cakupan sampel secara transparan.",
    highlights: [
      "Gemini tidak lagi gagal karena field model_name dan Claude tersedia sebagai model AI Visibility",
      "Keyword Gap menghitung keyword organik target dan kompetitor secara utuh, maksimal 1.000 keyword teratas per domain",
      "Kategori Missing, Weak, Strong, Shared, Untapped, Unique, dan Mixed kini mengikuti posisi setiap domain dan dapat tumpang tindih",
      "Hasil dari mesin lama ditandai perlu Refresh sebelum digunakan kembali",
      "Page Intersection dan filter Keyword Gap di UI, API, serta MCP memakai kontrak data yang konsisten",
    ],
  },
  {
    id: "2026-07-13-seo-gsc-ai-visibility",
    date: "2026-07-13",
    title: "SEO: integrasi Search Console, Content Audit, AI Visibility & cek orisinalitas",
    category: "new",
    description:
      "SEO Toolkit kini terhubung ke data nyata Google Search Console: Content Audit menandai halaman yang trafiknya menurun (decay) dan bisa langsung dijadikan opportunity optimasi. Ada juga AI Visibility — cek apakah brand disebut ChatGPT/Gemini/Perplexity untuk keyword komersial — plus cek orisinalitas artikel AI, tren organik bulanan di Domain Overview, bedah halaman vs halaman kompetitor, dan grounding brief yang lebih tembus bot-wall.",
    highlights: [
      "Content Audit (GSC): klik 28 hari vs sebelumnya per halaman, deteksi decay → 1-klik ke feed Opportunities",
      "Kartu GSC di dashboard SEO: klik & impresi organik nyata + query teratas",
      "AI Visibility: mention rate brand di jawaban ChatGPT/Gemini/Perplexity per keyword",
      "Cek orisinalitas draft: kalimat sampel dicari sebagai frasa persis di Google",
      "Riset keyword lebih kaya: related keywords semantik ikut ditarik",
      "Domain Overview: tren trafik & keyword organik hingga 24 bulan",
      "Keyword Gap: bedah halaman vs halaman (URL vs URL kompetitor)",
    ],
  },
  {
    id: "2026-07-13-seo-toolkit-v2",
    date: "2026-07-13",
    title: "SEO Toolkit v2: mesin konten AI grounded SERP, Keyword Gap, Domain Overview & Rank Tracker kompetitor",
    category: "new",
    description:
      "Upgrade besar-besaran modul SEO. Brief artikel kini dibangun dari data SERP & halaman kompetitor nyata (istilah penting, People Also Ask, target panjang), AI menulis artikel 1500+ kata section-per-section dengan meta & saran internal link, dan skor konten dihitung real-time ala Surfer saat mengetik. Ada juga feed \"Content Opportunities\" (rekomendasi artikel dari riset keyword + posisi ranking), Keyword Gap vs kompetitor, Domain Overview, pelacakan posisi kompetitor + visibility score, audit teknis terjadwal dengan health score, dan ekspor artikel DOCX/Markdown/HTML siap pakai.",
    highlights: [
      "Brief grounded SERP: top-10 nyata, istilah kompetitor, People Also Ask, target kata",
      "Artikel AI 1500–2500 kata + meta title/description/slug + FAQ + ekspor DOCX/MD/HTML",
      "Skor konten real-time di editor (cakupan istilah, struktur, pertanyaan, meta, keterbacaan)",
      "Feed Content Opportunities: pipeline ide → brief → draft → terbit, 1-klik buat brief",
      "Keyword Gap (missing/weak/untapped) & Domain Overview ala Semrush",
      "Rank Tracker v2: posisi kompetitor, visibility score, share of voice, ringkasan mingguan",
      "Audit teknis terjadwal: health score, diff isu antar-crawl, deteksi keyword cannibalization",
    ],
  },
  {
    id: "2026-07-13-gamification-upload-personal-kanban-order",
    date: "2026-07-13",
    title: "Upload background gamifikasi lebih besar & kolom kanban pribadi bisa diurutkan",
    category: "improved",
    description:
      "Admin kini bisa mengunggah background animasi gamifikasi hingga 20 MB. Di Space Pribadi → Papan Tugas, urutan kolom juga bisa diubah langsung dengan drag-and-drop dan tetap tersimpan setelah halaman dimuat ulang.",
    highlights: [
      "Batas aset background animasi dinaikkan menjadi 20 MB",
      "Geser kolom Papan Tugas pribadi lewat pegangan di header kolom",
      "Urutan baru tersimpan otomatis dan tetap konsisten setelah refresh",
    ],
  },
  {
    id: "2026-07-12-personal-space",
    date: "2026-07-12",
    title: "Space Pribadi baru: catatan, kanban, bookmark & file — 100% privat",
    category: "new",
    description:
      "Menu baru \"Space Pribadi\" di sidebar bawah, tersedia untuk semua peran. Isinya murni milikmu sendiri: catatan rich-text bertingkat (folder), papan kanban pribadi, daftar bookmark, dan penyimpanan file dengan folder. Tidak ada admin, CEO, atau AI Assistant yang bisa membaca isinya — bahkan lewat panel admin sekalipun.",

    highlights: [
      "Catatan: editor rich-text (Tiptap) dengan struktur folder & autosave aman multi-tab",
      "Kanban pribadi: kolom & kartu bisa diatur bebas, terpisah total dari kanban proyek/room",
      "Bookmark: simpan tautan dengan judul, deskripsi, dan tag",
      "File pribadi: unggah & atur folder, diunduh hanya lewat endpoint ber-autentikasi milik sendiri",
      "Isolasi privasi dijaga di server (filter ownerId) — tidak pernah muncul di endpoint AI/MCP atau laporan apa pun",
    ],
  },
  {
    id: "2026-07-12-document-thumb-only-preview",
    date: "2026-07-12",
    title: "Documents — kartu & filmstrip tidak lagi memuat file mentah",
    category: "fixed",
    description:
      "Perbaikan kinerja: kartu grid, baris daftar, dan filmstrip pratinjau dokumen kini hanya menampilkan thumbnail WebP terkompres. File tanpa thumbnail jatuh ke ikon tipe file (bukan file asli yang bisa puluhan MB), yang sebelumnya bisa membuat folder tertentu macet total saat dimuat.",
  },
  {
    id: "2026-07-10-tasks-gantt-revamp",
    date: "2026-07-10",
    title: "Gantt Tasks dirombak: geser jadwal, filter, dan status berwarna",
    category: "improved",
    description:
      "Tampilan Gantt di menu Tasks kini jauh lebih interaktif. Kamu bisa menggeser bar tugas langsung di garis waktu untuk mengubah jadwal, melihat status (belum mulai/berjalan/selesai/telat) lewat warna, serta avatar penanggung jawab dan progres checklist di setiap baris. Ada panel daftar tugas yang bisa dilipat, filter status & proyek, dan tombol tambah tugas langsung dari Gantt.",
    highlights: [
      "Geser bar untuk reschedule tugas, lengkap dengan pembaruan langsung & rollback jika gagal",
      "Warna bar mengikuti status tugas, termasuk penanda telat",
      "Avatar penanggung jawab & progres checklist tampil di setiap baris",
      "Filter status/proyek, panel daftar yang bisa dilipat, dan tombol tambah tugas baru",
    ],
  },
  {
    id: "2026-07-10-theme-menu-and-header",
    date: "2026-07-10",
    title: "Menu tema baru di header + perbaikan warna tema custom",
    category: "improved",
    description:
      "Pemilihan tema (preset, tema custom tersimpan, dan mode terang/gelap) kini digabung jadi satu menu ringkas di header, menggantikan tombol toggle lama. Tombol-tombol header (notifikasi, chat langsung, panel agent, tema) sekarang duduk rapi dalam satu toolbar. Kami juga memperbaiki perhitungan kontras warna tema custom — sebelumnya beberapa pilihan warna aksen bisa membuat teks jadi kekuningan/kecokelatan; sekarang kontras dihitung dengan benar sesuai standar WCAG.",
    highlights: [
      "Satu menu tema di header untuk preset, tema custom, dan mode terang/gelap",
      "Toolbar header lebih rapi untuk notifikasi, chat, panel agent, dan tema",
      "Perbaikan bug: warna teks pada tema custom kini kontras dengan benar",
    ],
  },
  {
    id: "2026-07-10-brand-logo-upload",
    date: "2026-07-10",
    title: "Upload & crop logo brand langsung dari panel Brands",
    category: "improved",
    description:
      "Logo brand tidak lagi diisi lewat tautan URL — sekarang admin bisa mengunggah file gambar langsung dan mengatur posisi/zoom-nya lewat editor crop sebelum disimpan. File lama otomatis dibersihkan saat logo diganti atau brand dihapus.",
    highlights: [
      "Unggah file gambar untuk logo brand, lengkap editor crop & zoom",
      "Pratinjau langsung saat mengatur posisi logo",
      "File logo lama dibersihkan otomatis saat diganti/dihapus",
    ],
  },
  {
    id: "2026-07-09-cosmetic-catalog-admin",
    date: "2026-07-09",
    title: "Katalog kosmetik dikelola admin: background & frame animasi (Lottie)",
    category: "improved",
    description:
      "Semua background dan frame avatar kini berasal dari satu katalog yang dikelola admin lewat menu Gamifikasi — tim bisa menambah, mengedit, dan mengunci kosmetik (gratis atau di-unlock via achievement) langsung dari panel baru. Kosmetik kini mendukung media animasi Lottie selain gambar. Fitur 'unggah latar sendiri' di profil dilepas: pilihan latar jadi lebih rapi dan konsisten dari katalog kurasi.",
    highlights: [
      "Panel admin baru untuk mengelola background & frame avatar",
      "Dukungan aset animasi Lottie untuk kosmetik",
      "Slot 'unggah latar sendiri' dipensiunkan — semua latar dari katalog",
      "Pratinjau langsung saat admin menambah/mengedit kosmetik",
    ],
  },
  {
    id: "2026-07-08-profile-gamification",
    date: "2026-07-08",
    title: "Profil gamifikasi ala Steam: level, XP, achievement & kosmetik",
    category: "new",
    description:
      "Profilmu kini punya level & XP yang benar-benar berarti. Kumpulkan XP dari hal bernilai — check-in absensi terverifikasi tepat waktu (dengan streak beruntun), tugas selesai sebelum tenggat, dan menjaga data tetap segar — lalu buka achievement dan kosmetik. Hias profilmu di halaman Edit: background hidup, frame avatar beranimasi, nameplate, gelar, warna aksen, dan etalase pencapaian yang bisa diatur urutannya. Level lamamu tidak turun — dihitung sebagai lantai. Bisa dinyalakan/dimatikan admin lewat Pengaturan → Gamifikasi.",
    highlights: [
      "Level & XP dari outcome terverifikasi (absensi tepat waktu, task on-time, data segar) — anti-gaming",
      "Achievement + streak absensi, dengan notifikasi saat terbuka",
      "Kosmetik: background beranimasi, frame, nameplate, gelar, accent — sebagian gratis, sebagian di-unlock",
      "Editor 2-kolom dengan pratinjau langsung + galeri achievement",
      "Ikut tema aktif (tema terang/gelap/custom) & hormati preferensi 'reduce motion'",
    ],
  },
  {
    id: "2026-07-07-custom-theme-studio",
    date: "2026-07-07",
    title: "Racik & simpan tema aplikasimu sendiri",
    category: "new",
    description:
      "Selain tema jadi, kini kamu bisa meracik tema sendiri di Profil: pilih warna latar bebas (teks & kartu otomatis menyesuaikan agar tetap terbaca), warna aksen, tingkat kelengkungan sudut, serta font teks dan judul. Semua berubah dengan pratinjau langsung. Tema hasil racikan bisa kamu simpan, beri nama, dan jadi preset milikmu — buat sebanyak yang kamu mau, ganti-ganti kapan saja.",
    highlights: [
      "Warna latar & aksen bebas dengan penyesuaian kontras otomatis",
      "Atur kelengkungan sudut + pilih font teks & judul",
      "Simpan banyak tema bernama dan berpindah sesukamu",
    ],
  },
  {
    id: "2026-07-07-document-preview-revamp",
    date: "2026-07-07",
    title: "Pratinjau file didesain ulang: zoom, geser & navigasi lebih enak",
    category: "improved",
    description:
      "Jendela pratinjau dokumen dipoles jadi seperti galeri profesional: panggung gambar gelap yang fokus, tombol pindah-file di tepi, dan deretan thumbnail (filmstrip) untuk lompat antar-gambar. Sekarang gambar juga bisa di-zoom (tombol, scroll, atau klik-ganda) dan digeser saat diperbesar. Bar atasnya lebih ringkas dengan info file yang rapi, dan tag jadi chip berwarna sesuai status.",
  },
  {
    id: "2026-07-07-document-rename-toolbar",
    date: "2026-07-07",
    title: "Ganti nama file & folder, plus toolbar Documents lebih ringkas",
    category: "improved",
    description:
      "Di Documents kamu kini bisa mengganti nama file (nama tampilan) maupun folder langsung dari kartu/daftar. Toolbar-nya juga dirapikan: kontrol urutkan, ukuran kartu, filter tag, dan mode pilih digabung ke satu menu “Tampilan”, sehingga bar-nya tidak lagi penuh sesak tombol.",
  },
  {
    id: "2026-07-07-admin-pages-redesign",
    date: "2026-07-07",
    title: "Tampilan baru: halaman Brand, Web Setting, Peran & Pengguna",
    category: "improved",
    description:
      "Empat halaman pengelolaan didesain ulang agar lebih rapi dan informatif. Brand kini tampil sebagai galeri kartu dengan logo, warna tema, serta jumlah produk/proyek/room. Web Setting punya pratinjau langsung (sidebar, tab browser, dan notifikasi) saat kamu mengganti logo atau nama. Halaman Peran memakai kartu berwarna per tier, dan Pengguna menampilkan foto, status online, serta pencarian & filter peran.",
    highlights: [
      "Brand: galeri kartu dengan pratinjau langsung saat menambah/mengubah brand",
      "Web Setting: unggah logo, favicon & ikon dengan pratinjau seketika",
      "Peran & Pengguna: kartu berwarna, status online, cari & filter peran",
    ],
  },
  {
    id: "2026-07-07-dropdown-labels-fix",
    date: "2026-07-07",
    title: "Dropdown di seluruh aplikasi menampilkan label yang benar",
    category: "fixed",
    description:
      "Sebelumnya sebagian menu pilihan menampilkan kode mentah seperti \"ROOM_MANAGER\" atau \"__pick__\" alih-alih teks yang mudah dibaca. Kini semua dropdown di aplikasi — Finance, Research Hub, Brand Hub, ruangan, tugas, dan lainnya — menampilkan label yang benar dan manusiawi.",
  },
  {
    id: "2026-07-07-themed-scrollbar",
    date: "2026-07-07",
    title: "Scrollbar mengikuti warna tema pilihanmu",
    category: "improved",
    description:
      "Batang penggulir (scrollbar) di semua halaman kini mengikuti warna tema yang kamu pilih di profil, tidak lagi memakai abu-abu bawaan browser. Berlaku di seluruh area yang bisa di-scroll dan menyesuaikan otomatis begitu kamu berganti tema.",
  },
  {
    id: "2026-07-07-direct-chat-redesign",
    date: "2026-07-07",
    title: "Tampilan chat langsung diperbarui",
    category: "improved",
    description:
      "Tampilan percakapan langsung (direct chat) dipoles: gelembung pesan lebih membulat dan pesan beruntun dari orang yang sama ditampilkan lebih ringkas, sehingga percakapan terasa lebih rapi dan mudah diikuti.",
  },
  {
    id: "2026-07-06-finance-polish",
    date: "2026-07-06",
    title: "Finance — pemolesan lanjutan: koreksi periode tutup buku, aset, budget",
    category: "improved",
    description:
      "Jurnal di periode yang sudah dikunci kini bisa dikoreksi lewat jurnal pembalik bertanggal periode terbuka (tanpa membuka kunci). Aset tetap baru bisa langsung dijurnalkan perolehannya, baris budget tidak bisa dobel untuk sel yang sama, keputusan approval yang berbarengan tidak saling menimpa, dan neraca per-brand kini menjelaskan bahwa segmen memang tidak harus seimbang.",
  },
  {
    id: "2026-07-06-finance-attachment-hygiene",
    date: "2026-07-06",
    title: "Finance — lampiran diverifikasi isinya & file tidak tertinggal",
    category: "improved",
    description:
      "Lampiran struk/invoice kini diverifikasi dari isi file-nya (bukan sekadar label tipe dari browser yang bisa dipalsukan), dan menghapus draf jurnal/baris kini ikut membersihkan file lampirannya dari penyimpanan — tidak ada lagi dokumen sensitif yatim yang tertinggal di server.",
  },
  {
    id: "2026-07-06-finance-small-guards",
    date: "2026-07-06",
    title: "Finance — rekonsiliasi bank tervalidasi & tombol posting lebih akurat",
    category: "fixed",
    description:
      "Mencocokkan mutasi rekening koran kini hanya bisa ke baris jurnal terposting milik rekening yang sama. Tombol posting jurnal tidak lagi salah menonaktifkan diri karena pembulatan sen di browser, dan draf jurnal tidak bisa lagi dibuat dengan tanggal di periode yang sudah dikunci.",
  },
  {
    id: "2026-07-06-finance-dashboard-alignment",
    date: "2026-07-06",
    title: "Finance — KPI dashboard dan laporan kini memakai definisi yang sama",
    category: "fixed",
    description:
      "Angka masuk/keluar kas di dashboard kini menghitung dengan cara yang sama dengan laporan arus kas (transfer antar rekening tidak lagi dihitung dua sisi), total hutang/piutang tidak lagi mengikutkan dokumen yang dibatalkan, dan status seimbang neraca kini dihitung eksak di server — lengkap dengan nilai selisihnya bila tidak seimbang.",
  },
  {
    id: "2026-07-06-finance-utc-periods",
    date: "2026-07-06",
    title: "Finance — batas periode laporan kini konsisten lintas zona waktu",
    category: "fixed",
    description:
      "Semua rentang tanggal laporan, filter periode, kunci tutup buku, dan tanggal draf jurnal kini dihitung dengan patokan waktu yang sama (UTC, mengikuti cara tanggal jurnal disimpan). Transaksi di tanggal 1 atau akhir bulan tidak lagi berisiko masuk ke periode yang salah, dan kolom pembanding neraca untuk tanggal 29–31 tidak lagi salah cut-off.",
  },
  {
    id: "2026-07-06-finance-fx-rounding",
    date: "2026-07-06",
    title: "Finance — kurs valas selalu mengikuti tanggal jurnal & pembulatan konsisten",
    category: "fixed",
    description:
      "Mengubah tanggal draf jurnal kini otomatis menghitung ulang baris valuta asing dengan kurs tanggal baru (dulu diam-diam tetap memakai kurs tanggal lama). Semua nominal juga dibulatkan ke 2 desimal secara eksplisit sebelum divalidasi dan disimpan, sehingga jurnal tidak mungkin tersimpan timpang beda satu sen.",
  },
  {
    id: "2026-07-06-finance-depreciation-idempotent",
    date: "2026-07-06",
    title: "Finance — penyusutan bulanan aman dari posting ganda",
    category: "fixed",
    description:
      "Memposting penyusutan untuk bulan yang sama dua kali kini ditolak dengan pesan jelas (dulu bebannya tercatat dobel). Pembaruan nilai akumulasi penyusutan aset juga kini satu paket transaksi dengan jurnalnya — kegagalan di tengah tidak lagi membuat register aset menyimpang.",
  },
  {
    id: "2026-07-06-finance-journal-counter",
    date: "2026-07-06",
    title: "Finance — penomoran jurnal tahan posting bersamaan",
    category: "fixed",
    description:
      "Nomor jurnal kini diambil dari counter khusus yang terkunci per transaksi, sehingga dua posting yang berlangsung bersamaan tidak lagi bisa berebut nomor yang sama (yang dulu membuat salah satunya gagal dengan pesan error teknis).",
  },
  {
    id: "2026-07-06-finance-db-constraints",
    date: "2026-07-06",
    title: "Finance — pagar pengaman di level database",
    category: "improved",
    description:
      "Database kini ikut menolak data pembukuan yang tidak sah (nominal negatif/rusak, baris debit-kredit ganda) meskipun ada bug aplikasi di masa depan, dan riwayat pembayaran tidak lagi bisa ikut terhapus saat dokumen induknya dihapus.",
  },
  {
    id: "2026-07-06-ai-api-fail-closed-role",
    date: "2026-07-06",
    title: "API AI — akses data kini fail-closed",
    category: "improved",
    description:
      "Endpoint baca untuk integrasi AI (/api/ai/*) tidak lagi diam-diam memakai hak akses tertinggi (CEO) saat role integrasi belum dikonfigurasi. Kini konfigurasi role wajib diset eksplisit; tanpa itu semua request ditolak, sehingga token yang bocor tidak otomatis bisa membaca data finance.",
  },
  {
    id: "2026-07-06-finance-subledger-consistency",
    date: "2026-07-06",
    title: "Finance — angka dashboard, neraca, dan hutang/piutang kini satu sumber",
    category: "fixed",
    description:
      "Tiga penyebab selisih angka ditutup: tagihan/invoice baru kini otomatis dijurnal ke akun kontrol (bukan hanya masuk daftar), saldo awal rekening bank baru otomatis dijurnal ke ledger, dan membalik jurnal kini ikut membereskan hutang/piutang terkait (pembayaran ditarik, dokumen hasil jurnal di-void, pengajuan dana kembali berstatus disetujui).",
    highlights: [
      "Form tagihan AP & invoice AR punya pilihan akun beban/pendapatan dan langsung menjurnal",
      "Saldo kas & bank di dashboard kini dihitung dari sumber yang sama dengan neraca",
      "Jurnal pembalik menyinkronkan status bill/invoice/pengajuan dana secara otomatis",
    ],
  },
  {
    id: "2026-07-06-finance-audit-trail",
    date: "2026-07-06",
    title: "Finance — jejak audit untuk aksi sensitif",
    category: "new",
    description:
      "Aksi finance yang sensitif kini tercatat permanen: siapa memposting/membalik jurnal, siapa membuka kunci periode tutup buku (beserta jejak kunci aslinya), siapa menghapus draf/kurs, dan siapa menjalankan reset data. Jejak ini tidak ikut terhapus oleh reset data demo.",
    highlights: [
      "Kolom baru \"diposting oleh\" pada jurnal — pembuat draf dan pem-posting kini dibedakan",
      "Buka kunci periode meninggalkan catatan audit permanen",
      "Mengunci periode yang sudah terkunci tidak lagi menimpa jejak pengunci asli",
    ],
  },
  {
    id: "2026-07-06-finance-atomic-payments",
    date: "2026-07-06",
    title: "Finance — pembayaran & pembalikan jurnal kini atomik (anti klik ganda)",
    category: "fixed",
    description:
      "Pembayaran hutang/piutang, pencairan pengajuan dana, posting, dan pembalikan jurnal kini berjalan sebagai satu transaksi database dengan penguncian yang benar. Klik ganda atau dua pengguna yang menekan tombol bersamaan tidak bisa lagi menghasilkan pembayaran dobel, dan kegagalan di tengah proses tidak meninggalkan pembukuan setengah jadi.",
    highlights: [
      "Pembayaran AP/AR: kunci baris + cek sisa + jurnal + status dalam satu transaksi",
      "Pencairan pengajuan dana memakai klaim compare-and-set sebelum jurnal dibuat",
      "Satu jurnal maksimal satu pembalik — kini ditahan juga di level database (unique constraint)",
    ],
  },
  {
    id: "2026-07-06-db-versioned-migrations",
    date: "2026-07-06",
    title: "Database — riwayat migrasi resmi menggantikan sinkronisasi langsung",
    category: "improved",
    description:
      "Perubahan struktur database kini melewati file migrasi ber-versi yang di-review di PR sebelum diterapkan (prisma migrate), menggantikan sinkronisasi schema langsung (db push). Setiap perubahan punya jejak, bisa diaudit, dan urutan deploy aman terdokumentasi di checklist baru.",
    highlights: [
      "Baseline migrasi 0_init dibuat dari schema saat ini — tanpa mengubah data",
      "db:deploy kini = prisma migrate deploy (hanya menjalankan migrasi yang sudah di-commit)",
      "Checklist deploy produksi baru: docs/audit/DEPLOY-CHECKLIST.md",
    ],
  },
  {
    id: "2026-07-06-finance-posted-line-lock",
    date: "2026-07-06",
    title: "Finance — jurnal terposting kini benar-benar tidak bisa diubah",
    category: "fixed",
    description:
      "Menutup celah teknis yang memungkinkan baris milik jurnal yang sudah diposting ikut terubah saat mengedit draf jurnal lain. Kini setiap perubahan baris diverifikasi benar-benar milik draf yang sedang diedit.",
  },
  {
    id: "2026-07-06-finance-money-validation",
    date: "2026-07-06",
    title: "Finance — validasi nominal lebih ketat & import CSV bank lebih akurat",
    category: "fixed",
    description:
      "Semua input nominal di modul Finance kini menolak nilai tidak valid (NaN, tak-hingga, negatif di tempat yang tidak semestinya) sebelum tersimpan, sehingga tagihan/pembayaran dengan angka rusak tidak bisa lagi menembus pembukuan. Import CSV rekening koran juga kini membaca format angka Amerika (1234.56) dengan benar.",
    highlights: [
      "Tagihan, invoice, pembayaran, pengajuan dana, budget, dan aset menolak nominal non-angka atau bertanda salah",
      "Baris jurnal menolak nominal negatif",
      "Nominal CSV bank format US tidak lagi terbaca 100× lipat; ukuran CSV dibatasi ±2 MB",
    ],
  },
  {
    id: "2026-07-06-finance-demo-reset-guard",
    date: "2026-07-06",
    title: "Finance — tombol reset data kini aman dari salah klik",
    category: "fixed",
    description:
      "Tombol \"Bersihkan\" di dashboard Finance (penghapus seluruh data finance untuk kebutuhan demo) kini dinonaktifkan otomatis di lingkungan produksi, meminta konfirmasi ketik-ulang, dan menolak berjalan selama masih ada periode pembukuan yang terkunci.",
    highlights: [
      "Di produksi tombol tersembunyi & server menolak reset kecuali diaktifkan eksplisit oleh admin (FINANCE_DEMO_RESET=true)",
      "Wajib mengetik frasa konfirmasi sebelum reset berjalan",
      "Reset ditolak selama ada periode pembukuan terkunci",
    ],
  },
  {
    id: "2026-07-06-db-deploy-safety",
    date: "2026-07-06",
    title: "Keamanan data — update aplikasi kini anti hilang data",
    category: "improved",
    description:
      "Proses update database saat deploy dirombak agar data operasional tim tidak mungkin terhapus diam-diam. Perubahan schema yang berisiko kini otomatis ditolak dan harus ditinjau manual, plus tersedia perintah backup & pratinjau perubahan sebelum deploy.",
    highlights: [
      "Deploy menolak perubahan database yang bisa menghapus data (flag --accept-data-loss dihapus dari semua script)",
      "Perintah baru db:backup (backup penuh via pg_dump) dan db:diff (pratinjau SQL sebelum diterapkan)",
      "Script penghapus data (mis. db:clear-projects) diblokir terhadap database production kecuali dipaksa secara eksplisit",
    ],
  },
  {
    id: "2026-07-04-agent-company-brain",
    date: "2026-07-04",
    title: "AI Agent — kini tahu kondisi seluruh perusahaan",
    category: "improved",
    description:
      "AI Agent di panel chat kini bisa membaca kondisi perusahaan lintas modul — briefing eksekutif, finance, pipeline, jadwal, absensi, wiki & dokumen — sesuai hak akses masing-masing peran. Jawaban juga lebih rapi (tabel & link kini tampil benar) dan penghapusan tugas lebih aman.",
    highlights: [
      "31 kemampuan baca baru: briefing eksekutif, risiko perusahaan, finance (ringkasan/AP-AR/budget), pipeline & proyek macet, workload tim, tugas user lain, jadwal, absensi, wiki, dokumen, approvals pending",
      "Otak agent dinaikkan ke Gemini 2.5 Flash (sebelumnya Flash Lite)",
      "Hapus tugas kini dijaga server: agent wajib menunjukkan preview dan menunggu jawaban \"ya\" eksplisit — tidak bisa langsung menghapus",
      "Operasi massal melaporkan tugas yang gagal, bukan hanya yang sukses",
      "Balasan chat mendukung tabel, link, dan format markdown penuh",
    ],
  },
  {
    id: "2026-07-04-research-hub-trust-overhaul",
    date: "2026-07-04",
    title: "Research Hub — data lebih jujur & bisa ditelusuri",
    category: "improved",
    description:
      "Perombakan besar keandalan Research Hub: setiap angka kini bisa ditelusuri ke sumbernya, data demo tidak pernah lagi menyamar sebagai data asli, dan output AI yang gagal ditampilkan apa adanya. Hasil riset kini lebih aman dipakai untuk keputusan pengembangan produk.",
    highlights: [
      "Sumber data (VPS/Apify/CSV/Demo) tercatat saat scrape — data demo diberi banner merah dan diblokir di produksi",
      "Concept Lab tidak lagi mengarang estimasi biaya produksi (COGS) — kini input manual/quote manufaktur",
      "Rekomendasi bisa ditolak/ditandai selesai; riwayatnya tidak lagi terhapus saat analisis ulang",
      "Konsep yang dikirim ke R&D membawa faktor risiko + sumber datanya, dan tertaut ke project-nya",
      "Laporan riset diberi versi — regenerate mengarsip versi lama, tidak menimpa",
      "Verdict GO/WATCH/AVOID dibatasi kecukupan data, bukan sekadar keyakinan AI",
      "Peringatan di dashboard bila refresh terjadwal (cron) tidak berjalan",
      "Thumbs up/down pada output AI + eval kualitas prompt (npm run eval:research)",
      "Model AI bisa diatur per tier — flash & pro kini DeepSeek V4 via Ollama Cloud",
    ],
  },
  {
    id: "2026-07-03-self-service-password-change",
    date: "2026-07-03",
    title: "Ganti kata sandi sendiri dari halaman profil",
    category: "new",
    description:
      "Sekarang kamu bisa mengganti kata sandi akunmu sendiri lewat Profil → Edit, tanpa perlu minta bantuan admin. Cukup masukkan kata sandi lama, lalu kata sandi baru minimal 8 karakter.",
    highlights: [
      "Kartu 'Ganti kata sandi' baru di halaman edit profil",
      "Kata sandi lama diverifikasi dulu sebelum diganti",
      "Reset oleh admin di halaman Admin → Users tetap tersedia",
    ],
  },
  {
    id: "2026-07-02-documents-redesign",
    date: "2026-07-02",
    title: "Documents ruangan — tampilan baru yang lebih rapi",
    category: "improved",
    description:
      "Halaman Documents di tiap ruangan didesain ulang agar lebih bersih dan mudah dipakai. Semua kontrol kini jadi satu bar, unggah bisa langsung tarik-lepas file ke mana saja, dan folder dipisah rapi dari file. Semua fitur lama tetap ada.",
    highlights: [
      "Atur ukuran kartu (Besar/Sedang/Kecil) hingga 8 kolom — pilihan tersimpan",
      "Folder tampil terpisah di atas, dengan tombol 'Lihat semua' bila banyak",
      "Kartu file lebih ringkas; tombol unduh/pindah/hapus muncul saat diarahkan",
      "Tarik & lepas file ke mana saja di area untuk mengunggah",
    ],
  },
  {
    id: "2026-07-02-security-hardening",
    date: "2026-07-02",
    title: "Keamanan aplikasi diperkuat",
    category: "improved",
    description:
      "Serangkaian penguatan keamanan menyeluruh untuk melindungi data perusahaan: akun & login lebih aman, akses data oleh AI Assistant dibatasi sesuai peran, dan berbagai celah teknis ditutup. Tidak ada perubahan pada cara kamu memakai aplikasi.",
    highlights: [
      "Perlindungan login dari percobaan tebak-password berulang",
      "Akses data AI Assistant dikunci sesuai peran (tidak bisa dinaikkan sembarangan)",
      "Header keamanan & batas unggahan diperketat",
    ],
  },
  {
    id: "2026-07-02-mcp-streamable-http",
    date: "2026-07-02",
    title: "AI Assistant — koneksi lewat HTTP (Streamable HTTP)",
    category: "improved",
    description:
      "Jembatan MCP yang menghubungkan AI Assistant ke data DCC kini disajikan lewat Streamable HTTP, bukan lagi proses lokal. Artinya bisa di-host jarak jauh (mis. Railway) dan diakses banyak klien AI sekaligus, dengan pengaman token.",
    highlights: [
      "Transport HTTP dengan manajemen sesi (endpoint /mcp)",
      "Proteksi bearer token opsional (MCP_HTTP_AUTH_TOKEN)",
      "Semua 69 tool read-only DCC tetap tersedia",
    ],
  },
  {
    id: "2026-06-30-attendance-checkin-guard",
    date: "2026-06-30",
    title: "Absensi — cegah salah input check-in/check-out",
    category: "fixed",
    description:
      "Tombol di menu Absensi kini bergantian: setelah check-in hanya tombol Check Out yang tampil, dan sebaliknya — supaya tidak ada lagi check-in dobel karena kepencet. Aturan urutan masuk/pulang juga divalidasi di server agar tetap aman walau dibuka di beberapa tab.",
    highlights: [
      "Tombol Check In otomatis disembunyikan setelah check-in",
      "Check-in lalu langsung check-out tetap bisa (tidak lagi ke-blok)",
      "Validasi urutan masuk/pulang di sisi server",
    ],
  },
  {
    id: "2026-06-29-competitor-shop-tracker-button",
    date: "2026-06-29",
    title: "Competitor Shop — tombol Tracker per produk",
    category: "new",
    description:
      "Di halaman detail Competitor Shop (tab SKU), tiap produk kini punya tombol \"Tracker\" untuk langsung menambahkannya ke Competitor — Products tracker, sama seperti di Product Discovery.",
    highlights: [
      "Tersedia di tampilan kartu maupun daftar",
      "Pilih kategori yang ada atau buat kategori baru",
      "Scraping berjalan di latar belakang",
    ],
  },
  {
    id: "2026-06-29-seo-toolkit",
    date: "2026-06-29",
    title: "SEO Toolkit — modul baru",
    category: "new",
    description:
      "Rangkaian alat SEO lengkap untuk pasar Indonesia (Google.co.id): riset keyword, pelacakan ranking, audit on-page, crawler teknis, optimasi konten, marketplace SEO, sampai laporan yang bisa diekspor.",
    highlights: [
      "Keyword research & clustering (volume, difficulty, CPC, intent)",
      "SERP rank tracker terjadwal dengan grafik tren",
      "On-page audit & technical crawler",
      "Content optimizer, marketplace SEO, dan SEO reports (PDF/DOCX)",
    ],
  },
  {
    id: "2026-06-29-content-studio-ideas",
    date: "2026-06-29",
    title: "Content Studio — Generator Ide Konten",
    category: "new",
    description:
      "Modul Content Studio kini punya generator ide konten yang grounded ke data brand & riset, lengkap dengan status alur kerja (draft → review → publish).",
    highlights: [
      "Buat set ide konten dari konteks brand",
      "Status badge untuk melacak progres tiap ide",
    ],
  },
  {
    id: "2026-06-29-brand-hub-audit",
    date: "2026-06-29",
    title: "Brand & Creative Hub — penyempurnaan",
    category: "improved",
    description:
      "Navigasi Brand Hub dirapikan, ditambah halaman detail iklan (ad library) dengan skor 'winning ad', serta catatan estimasi AI dan banner data demo agar sumber data lebih transparan.",
    highlights: [
      "Halaman detail iklan + skor winning ad",
      "Navigasi & sub-nav modul lebih ringkas",
      "Penanda estimasi AI dan data demo",
    ],
  },
  {
    id: "2026-06-28-shopee-scraper",
    date: "2026-06-28",
    title: "Research Hub — scraper Shopee diperbarui",
    category: "improved",
    description:
      "Pengambilan data produk Shopee diadaptasi agar lebih andal, dengan normalisasi metrik produk dan panel detail produk yang lebih informatif di Research Hub.",
  },
];

/** Entry terbaru (untuk perbandingan 'sudah dilihat'). `null` bila kosong. */
export const LATEST_CHANGELOG_ID: string | null =
  CHANGELOG_ENTRIES[0]?.id ?? null;

/**
 * Jumlah entry yang lebih baru dari `lastSeenId` (yaitu yang belum dilihat).
 * - `lastSeenId` null/tak dikenal → semua entry dianggap belum dilihat.
 * - `lastSeenId` == entry terbaru → 0.
 */
export function countUnseenEntries(lastSeenId: string | null): number {
  if (!lastSeenId) return CHANGELOG_ENTRIES.length;
  const idx = CHANGELOG_ENTRIES.findIndex((e) => e.id === lastSeenId);
  // Tidak ditemukan (mis. id lama sudah dihapus) → anggap semua belum dilihat.
  if (idx === -1) return CHANGELOG_ENTRIES.length;
  return idx;
}
