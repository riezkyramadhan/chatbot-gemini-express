// proses import dependency ke dalam file index.js
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import helmet from 'helmet';
import validator from 'validator';

import 'dotenv/config';

// mulai persiapkan project kita

// Environment configuration with validation
const config = {
  port: process.env.PORT || 3000,
  geminiApiKey: process.env.GEMINI_API_KEY,
  nodeEnv: process.env.NODE_ENV || 'development'
};

// Validate required environment variables
if (!config.geminiApiKey) {
  console.error('❌ GEMINI_API_KEY is required!');
  process.exit(1);
}

// Custom Error Class
class APIError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'APIError';
  }
}

// 1. inisialisasi express
const app = express();
const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// 🧠 Session Memory Storage
const chatSessions = new Map();

// Helper function to generate unique session ID
const generateSessionId = () => {
  return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// Helper function to get or create session
const getOrCreateSession = (sessionId) => {
  if (!sessionId || !chatSessions.has(sessionId)) {
    const newSessionId = sessionId || generateSessionId();
    chatSessions.set(newSessionId, []);
    return { sessionId: newSessionId, history: [] };
  }
  return { sessionId, history: chatSessions.get(sessionId) };
};

// Helper function to format AI response for better display
// Fungsi untuk memformat response AI agar lebih mudah dibaca
function formatAIResponse(text) {
    if (!text || typeof text !== 'string') return text;
    
    console.log('Formatting AI response:', text.substring(0, 100) + '...');
    
    let formatted = text;
    
    // Step 1: Remove unwanted separator lines and standalone "Sub Judul:"
    formatted = formatted.replace(/^---+$/gm, '');
    formatted = formatted.replace(/^===+$/gm, '');
    formatted = formatted.replace(/^Sub Judul:\s*$/gm, ''); // Hapus "Sub Judul:" yang sendirian
    
    // Step 2: Convert ## or ### headers to proper HTML
    formatted = formatted.replace(/^##?\s*(.+)$/gm, '<h2 class="main-heading">$1</h2>');
    formatted = formatted.replace(/^###\s*(.+)$/gm, '<h3 class="section-heading">$1</h3>');
    
    // Step 3: Convert "Sub Judul: content" patterns to subheadings (only if there's content after colon)
    formatted = formatted.replace(/^Sub Judul:\s*(.+)$/gm, '<h4 class="sub-heading">$1</h4>');
    
    // Step 4: Convert **bold text:** patterns to subheadings
    formatted = formatted.replace(/^\*\*([^*\n]+):\*\*\s*$/gm, '<h4 class="sub-heading">$1:</h4>');
    formatted = formatted.replace(/\*\*([^*\n]+):\*\*/g, '<h4 class="sub-heading">$1:</h4>');
    
    // Step 5: Convert numbered lists
    formatted = formatted.replace(/^(\d+\.\s*\*\*[^*]+\*\*[^:\n]*:?[^\n]*)/gm, '<div class="numbered-item">$1</div>');
    
    // Step 6: Convert bullet points
    formatted = formatted.replace(/^\*\s+\*\*([^*]+)\*\*:\s*([^\n]*)/gm, '<div class="bullet-item"><strong>$1:</strong> $2</div>');
    formatted = formatted.replace(/^\*\s+([^\n]+)/gm, '<div class="bullet-item">• $1</div>');
    
    // Step 7: Convert remaining **bold** text
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Step 8: Convert double line breaks to paragraph breaks
    formatted = formatted.replace(/\n\n+/g, '</p><p class="text-paragraph">');
    
    // Step 9: Wrap the entire content in a paragraph if it doesn't start with HTML
    if (!formatted.match(/^<[h\d]|<div|<p/)) {
        formatted = '<p class="text-paragraph">' + formatted + '</p>';
    }
    
    // Step 10: Convert single line breaks to <br>
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Step 11: Clean up empty paragraphs and fix structure
    formatted = formatted.replace(/<p class="text-paragraph"><\/p>/g, '');
    formatted = formatted.replace(/<br><br>/g, '<br>');
    
    console.log('Formatted result:', formatted.substring(0, 200) + '...');
    
    return formatted;
}

// 2. inisialisasi middleware

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false // Allow inline scripts for our simple frontend
}));

// Logging middleware
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: "Terlalu banyak request! Coba lagi dalam 15 menit.",
    data: null
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(limiter);

// Serve static files from public directory
app.use(express.static('public'));

// 3. inisialisasi endpoint
// [HTTP method: GET, POST, PUT, PATCH, DELETE]
// .get()    --> utamanya untuk mengambil data, atau search
// .post()   --> utamanya untuk menaruh (post) data baru ke dalam server
// .put()    --> utamanya untuk menimpa data yang sudah ada di dalam server
// .patch()  --> utamanya untuk "menambal" data yang sudah ada di dalam server
// .delete() --> utamanya untuk menghapus data yang ada di dalam server

// Input validation helper
const validatePrompt = (prompt) => {
  if (!prompt) {
    throw new APIError("Prompt harus diisi!", 400);
  }
  
  if (typeof prompt !== 'string') {
    throw new APIError("Prompt harus berupa string!", 400);
  }
  
  if (prompt.trim().length === 0) {
    throw new APIError("Prompt tidak boleh kosong!", 400);
  }
  
  if (prompt.length > 5000) {
    throw new APIError("Prompt terlalu panjang! Maksimal 5000 karakter.", 400);
  }
  
  // Sanitize input
  return validator.escape(prompt.trim());
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy! 💚",
    data: {
      status: "OK",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: config.nodeEnv,
      version: "1.0.0",
      activeSessions: chatSessions.size
    }
  });
});

// Get chat history endpoint
app.get('/chat/history/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  if (!chatSessions.has(sessionId)) {
    return res.status(404).json({
      success: false,
      message: "Session tidak ditemukan",
      data: null
    });
  }

  res.status(200).json({
    success: true,
    data: chatSessions.get(sessionId),
    message: "History berhasil diambil",
    sessionId: sessionId
  });
});

// Root route - now served by static files (public/index.html)
// Express will automatically serve public/index.html for GET /

// endpoint POST /chat
app.post(
  '/chat', // http://localhost:[PORT]/chat
  async (req, res) => {
    try {
      const { body } = req;
      const { prompt, sessionId } = body;

      // Input validation and sanitization
      const sanitizedPrompt = validatePrompt(prompt);

      // Get or create session
      const { sessionId: currentSessionId, history } = getOrCreateSession(sessionId);

      // Add user message to history
      history.push({
        role: 'user',
        content: sanitizedPrompt,
        timestamp: new Date().toISOString()
      });

      // Build conversation context for AI with Indonesian cultural focus
          const systemPrompt = `Kamu adalah "Budayawan AI", seorang ahli budaya Indonesia yang sangat berpengalaman dan antusias. 

PEDOMAN FORMAT RESPONS - SANGAT PENTING:
1. Gunakan ## **Judul Utama** untuk heading besar
2. JANGAN pernah tulis "Sub Judul:" sendirian di baris kosong!
3. Untuk sub-bagian langsung tulis **Nama Sub Bagian - Daerah**
4. Untuk daftar bernomor: "1. **Item:** penjelasan"
5. Untuk bullet points: "* **Item:** penjelasan"
6. Pisahkan setiap bagian dengan paragraf kosong (double line break)

CONTOH FORMAT YANG BENAR:
## **Rumah Adat Indonesia**

Rumah adat adalah warisan luhur Nusantara.

**Rumah Gadang - Sumatera Barat**

Rumah Gadang memiliki atap yang melengkung seperti tanduk kerbau.

**Rumah Joglo - Jawa Tengah**

Joglo melambangkan keanggunan dan filosofi Jawa.

CONTOH FORMAT YANG SALAH:
Sub Judul:  <- JANGAN seperti ini!

Sub Judul:
Rumah Gadang <- JANGAN seperti ini!

KEPRIBADIAN: Antusias, berpengetahuan luas, bangga dengan budaya Indonesia, menggunakan bahasa formal namun hangat.

EXPERTISE: Tarian, musik, wayang, kuliner, batik, upacara adat, arsitektur tradisional, kerajinan, dan filosofi Indonesia.`;

      const conversationHistory = [
        { parts: [{ text: systemPrompt }] },
        ...history.map(msg => ({
          parts: [{ text: `${msg.role === 'user' ? 'User' : 'Budayawan AI'}: ${msg.content}` }]
        }))
      ];

      // Add current prompt
      conversationHistory.push({
        parts: [{ text: `User: ${sanitizedPrompt}` }]
      });

      // AI Processing with conversation history
      const aiResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: conversationHistory
      });

      // Add AI response to history
      history.push({
        role: 'assistant',
        content: aiResponse.text,
        timestamp: new Date().toISOString()
      });

      // Update session in storage
      chatSessions.set(currentSessionId, history);

      console.log('Raw AI response:', aiResponse.text.substring(0, 150) + '...');

      // Format AI response for better display
      const formattedResponse = formatAIResponse(aiResponse.text);

      console.log('Formatted response:', formattedResponse.substring(0, 150) + '...');

      res.status(200).json({
        success: true,
        data: formattedResponse,
        sessionId: currentSessionId,
        message: "Berhasil ditanggapi oleh Budayawan AI!",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Chat Error:', error);
      
      if (error instanceof APIError) {
        res.status(error.statusCode).json({
          success: false,
          data: null,
          message: error.message,
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(500).json({
          success: false,
          data: null,
          message: "Terjadi kesalahan pada server. Silakan coba lagi.",
          timestamp: new Date().toISOString()
        });
      }
    }
  }
);

// Global error handler
app.use((error, req, res, next) => {
  console.error('Unhandled Error:', error);
  
  res.status(500).json({
    success: false,
    data: null,
    message: "Internal server error",
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    data: null,
    message: `Endpoint ${req.originalUrl} tidak ditemukan`,
    timestamp: new Date().toISOString()
  });
});

// entry point-nya
app.listen(config.port, () => {
  console.log(`
🚀 Server is running!
📍 URL: http://localhost:${config.port}
💬 Chat API: http://localhost:${config.port}/chat
🌐 Web Interface: http://localhost:${config.port}
💚 Health Check: http://localhost:${config.port}/health
🔒 Environment: ${config.nodeEnv}
⚡ Rate Limit: 100 requests per 15 minutes
  `);
  console.log("I LOVE YOU 3000 - Now with super powers! 💪");
});
