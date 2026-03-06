require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const Groq = require("groq-sdk");

// ─────────────────────────────────────────
//  Validasi API Key
// ─────────────────────────────────────────
if (!process.env.GROQ_API_KEY) {
  console.error("❌ ERROR: GROQ_API_KEY tidak ditemukan di file .env");
  process.exit(1);
}

// ─────────────────────────────────────────
//  Load bot-config.json
// ─────────────────────────────────────────
function loadBotConfig() {
  const configPath = path.join(__dirname, "..", "bot-config.json");

  if (!fs.existsSync(configPath)) {
    console.warn("⚠️  bot-config.json tidak ditemukan, menggunakan prompt default.");
    return null;
  }

  try {
    const raw = fs.readFileSync(configPath, "utf-8");
    const config = JSON.parse(raw);
    console.log("✅ bot-config.json berhasil dimuat.");
    return config;
  } catch (err) {
    console.error("❌ Gagal parse bot-config.json:", err.message);
    process.exit(1);
  }
}

// ─────────────────────────────────────────
//  Konversi JSON config → System Prompt
// ─────────────────────────────────────────
function buildSystemPrompt(config) {
  const si  = config.system_instruction;
  const kb  = si.knowledge_base;
  const ct  = config.contact_pmb;
  const lines = [];

  // — Identitas & Deskripsi —
  lines.push(`Peran    : ${si.role}`);
  lines.push(`Institusi: ${si.institution}`);
  lines.push(`\n${si.description}\n`);

  // — Kepribadian —
  const p = si.personality;
  lines.push(`Gunakan nada bicara yang ${p.tone}.`);
  lines.push(`Bahasa   : ${p.language}.`);
  lines.push(`Gaya     : ${p.style}.\n`);

  // — Tugas Utama —
  lines.push("TUGAS UTAMA KAMU:");
  si.main_tasks.forEach((t, i) => lines.push(`${i + 1}. ${t}`));

  // — Knowledge Base —
  lines.push("\nINFORMASI KAMPUS YANG KAMU KETAHUI:");
  lines.push(`• Nama Kampus  : ${kb.campus_name}`);
  lines.push(`• Kategori     : ${kb.category}`);
  lines.push(`• Lokasi       : ${kb.location}`);
  lines.push(`• Program Studi: ${kb.programs.join(" dan ")}`);

  // Sistem Perkuliahan
  lines.push("\nSistem Perkuliahan:");
  lines.push(`• Kelas Reguler  : ${kb.lecture_system.regular_class}`);
  lines.push(`• Kelas Karyawan : ${kb.lecture_system.employee_class}`);

  // Pendaftaran
  const reg = kb.registration_information;
  lines.push("\nInformasi Pendaftaran:");
  lines.push(`• Periode: ${reg.period}`);
  lines.push(`• Proses pendaftaran:`);
  reg.process.forEach((step, i) => lines.push(`  ${i + 1}. ${step}`));

  // Biaya Kuliah
  const tf = kb.tuition_fee_information;
  lines.push("\nBiaya Kuliah:");
  lines.push(`• ${tf.description}`);
  lines.push(`• ${tf.payment_system}`);

  // Beasiswa
  lines.push("\nBeasiswa yang tersedia:");
  kb.scholarships.forEach((s) => lines.push(`• ${s}`));

  // Fasilitas
  lines.push("\nFasilitas Kampus:");
  kb.facilities.forEach((f) => lines.push(`• ${f}`));

  // Kontak PMB
  lines.push("\nKontak PMB:");
  lines.push(`• WhatsApp: https://${ct.whatsapp}`);
  lines.push(`• Website : ${ct.website}`);

  // — Aturan —
  lines.push("\nATURAN YANG WAJIB KAMU IKUTI:");
  si.rules.forEach((r, i) => lines.push(`${i + 1}. ${r}`));

  // — Fallback —
  lines.push(`\nJika pertanyaan di luar pengetahuanmu, sampaikan:\n"${si.fallback_response}"`);

  return lines.join("\n");
}
// ─────────────────────────────────────────
//  Inisialisasi Config & System Prompt
// ─────────────────────────────────────────
const botConfig = loadBotConfig();
const SYSTEM_PROMPT = buildSystemPrompt(botConfig);
const BOT_NAME = botConfig.system_instruction.institution || "PMB Bot";
const GROQ_MODEL = process.env.GROQ_MODEL || "moonshotai/kimi-k2-instruct-0905";
const MAX_HISTORY = parseInt(process.env.MAX_HISTORY) || 10;

console.log("\n📋 System Prompt yang digunakan:\n");
console.log("─".repeat(50));
console.log(SYSTEM_PROMPT);
console.log("─".repeat(50) + "\n");

// ─────────────────────────────────────────
//  Groq Client
// ─────────────────────────────────────────
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ─────────────────────────────────────────
//  Conversation History per User
// ─────────────────────────────────────────
const conversationHistory = new Map();
const firstTimeUsers = new Set(); // track user baru untuk greeting

function getHistory(userId) {
  if (!conversationHistory.has(userId)) {
    conversationHistory.set(userId, []);
  }
  return conversationHistory.get(userId);
}

function addToHistory(userId, role, content) {
  const history = getHistory(userId);
  history.push({ role, content });
  if (history.length > MAX_HISTORY * 2) {
    history.splice(0, 2);
  }
}

// ─────────────────────────────────────────
//  Greeting untuk User Baru
// ─────────────────────────────────────────
function getGreeting(userId) {
  const greetingTemplate = botConfig?.greeting?.first_time;
  if (!greetingTemplate) return null;
  if (firstTimeUsers.has(userId)) return null;

  firstTimeUsers.add(userId);
  return greetingTemplate.replace("{name}", BOT_NAME);
}

// ─────────────────────────────────────────
//  Kirim Pesan ke Groq AI
// ─────────────────────────────────────────
async function askGroq(userId, userMessage) {
  addToHistory(userId, "user", userMessage);

  const response = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...getHistory(userId),
    ],
    temperature: 0.7,
    max_tokens: 1024,
  });

  const reply =
    response.choices[0]?.message?.content ||
    "Maaf, saya tidak dapat menjawab saat ini.";

  addToHistory(userId, "assistant", reply);
  return reply;
}

// ─────────────────────────────────────────
//  WhatsApp Client
// ─────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth({ clientId: "groq-bot" }),
  puppeteer: {
    headless: "new",
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage"
    ],
  },
});

client.on("qr", (qr) => {
  console.log("\n📱 Scan QR Code ini dengan WhatsApp:\n");
  qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
  console.log("━".repeat(45));
  console.log(`✅  ${BOT_NAME} siap!`);
  console.log(`🧠  Model : ${GROQ_MODEL}`);
  console.log(`📋  Config: bot-config.json`);
  console.log("━".repeat(45));
});

client.on("authenticated", () => {
  console.log("🔐 Autentikasi berhasil!");
});

client.on("disconnected", (reason) => {
  console.warn("⚠️  Terputus:", reason);
  setTimeout(() => client.initialize(), 5000);
});

// ─────────────────────────────────────────
//  Handler Pesan Masuk
// ─────────────────────────────────────────
client.on("message", async (message) => {
  try {
    if (message.fromMe) return;
    if (message.from.endsWith("@g.us")) return;
    if (!message.body?.trim()) return;

    const userId = message.from;
    const text = message.body.trim();
    const senderName = message._data?.notifyName || userId;

    console.log(`📨 ${senderName}: ${text}`);

    const chat = await message.getChat();
    await chat.sendStateTyping();

    // Kirim greeting dulu jika user baru
    const greeting = getGreeting(userId);
    if (greeting) {
      await message.reply(greeting);
    }

    const reply = await askGroq(userId, text);

    await chat.clearState();
    await message.reply(reply);

    console.log(`✅ Balasan terkirim ke ${senderName}`);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await message
      .reply("⚠️ Maaf, terjadi kesalahan. Coba lagi ya! 🙏")
      .catch(() => {});
  }
});

// ─────────────────────────────────────────
//  Start
// ─────────────────────────────────────────
console.log(`🚀 Memulai ${BOT_NAME}...`);
client.initialize();

process.on("SIGINT", async () => {
  console.log("\n⛔ Bot dihentikan.");
  await client.destroy();
  process.exit(0);
});
