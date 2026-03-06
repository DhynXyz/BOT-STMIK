# 🤖 WhatsApp Groq AI Bot

Bot WhatsApp cerdas yang ditenagai oleh **Groq AI** (LLaMA 3, Mixtral, Gemma) menggunakan library `whatsapp-web.js`.

---

## ✨ Fitur

- 💬 **Chat AI** — Respon otomatis menggunakan Groq AI (LLaMA 3 70B, dll)
- 🧠 **Memory Percakapan** — Bot mengingat konteks per-user
- ⚡ **Super Cepat** — Groq inference engine tercepat di dunia
- 🔧 **Command System** — Perintah built-in (`!help`, `!reset`, dll)
- 💾 **Session Persistent** — Tidak perlu scan QR setiap restart
- 🛡️ **Error Handling** — Penanganan error yang robust

---

## 🚀 Cara Instalasi

### 1. Clone / Download Project

```bash
git clone <repo-url>
cd whatsapp-groq-bot
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment

```bash
cp .env.example .env
```

Buka file `.env` dan isi:

```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxx
GROQ_MODEL=llama3-70b-8192
BOT_NAME=GroqBot
```

> 🔑 Dapatkan API Key Groq **GRATIS** di: https://console.groq.com

### 4. Jalankan Bot

```bash
npm start
```

### 5. Scan QR Code

Saat pertama kali dijalankan, akan muncul QR Code di terminal. Scan menggunakan WhatsApp:
**WhatsApp → Perangkat Tertaut → Tautkan Perangkat**

---

## 📋 Perintah Bot

| Perintah | Fungsi |
|----------|--------|
| `!help` | Tampilkan menu bantuan |
| `!reset` | Hapus history percakapan |
| `!model` | Info model AI yang aktif |
| `!ping` | Cek status bot |

---

## ⚙️ Konfigurasi

Edit file `.env` untuk menyesuaikan bot:

| Variable | Default | Keterangan |
|----------|---------|------------|
| `GROQ_API_KEY` | *(wajib)* | API Key dari console.groq.com |
| `GROQ_MODEL` | `llama3-70b-8192` | Model AI yang digunakan |
| `BOT_NAME` | `GroqBot` | Nama bot |
| `BOT_SYSTEM_PROMPT` | *(lihat .env.example)* | Kepribadian bot |
| `COMMAND_PREFIX` | `!` | Awalan perintah |
| `MAX_HISTORY` | `10` | Jumlah pesan history per user |

### 🧠 Pilihan Model Groq

| Model | Kecepatan | Kualitas | Token/menit |
|-------|-----------|----------|-------------|
| `llama3-70b-8192` | ⚡⚡⚡ | ★★★★★ | 6,000 |
| `llama3-8b-8192` | ⚡⚡⚡⚡⚡ | ★★★★☆ | 30,000 |
| `mixtral-8x7b-32768` | ⚡⚡⚡⚡ | ★★★★☆ | 5,000 |
| `gemma2-9b-it` | ⚡⚡⚡⚡ | ★★★★☆ | 15,000 |

---

## 📁 Struktur Project

```
whatsapp-groq-bot/
├── src/
│   └── index.js          # File utama bot
├── .env                  # Konfigurasi (buat dari .env.example)
├── .env.example          # Template konfigurasi
├── .gitignore
├── package.json
└── README.md
```

---

## 🔧 Development

```bash
# Jalankan dengan auto-reload (nodemon)
npm run dev
```

---

## ❓ Troubleshooting

**QR tidak muncul / gagal koneksi:**
```bash
rm -rf .wwebjs_auth .wwebjs_cache
npm start
```

**Error `GROQ_API_KEY tidak ditemukan`:**
- Pastikan file `.env` ada (bukan hanya `.env.example`)
- Pastikan API Key sudah diisi dengan benar

**Bot tidak merespon:**
- Cek apakah nomor WhatsApp sudah terhubung (`!ping`)
- Pastikan pesan bukan dari grup (default: grup dinonaktifkan)

---

## 📄 Lisensi

MIT License — bebas digunakan dan dimodifikasi.
