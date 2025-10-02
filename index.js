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
      version: "1.0.0"
    }
  });
});

// Simple web interface
app.get('/', (req, res) => {
  const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chatbot AI - Express.js</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            color: #333;
        }
        .container {
            background: white;
            border-radius: 10px;
            padding: 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        h1 { color: #4a5568; text-align: center; margin-bottom: 30px; }
        .chat-container {
            border: 2px solid #e2e8f0;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
            min-height: 300px;
            max-height: 400px;
            overflow-y: auto;
            background: #f7fafc;
        }
        .message {
            margin-bottom: 15px;
            padding: 10px;
            border-radius: 6px;
        }
        .user-message {
            background: #e6f3ff;
            text-align: right;
        }
        .ai-message {
            background: #f0fff4;
        }
        .input-container {
            display: flex;
            gap: 10px;
        }
        #promptInput {
            flex: 1;
            padding: 12px;
            border: 2px solid #e2e8f0;
            border-radius: 6px;
            font-size: 16px;
        }
        #sendButton {
            padding: 12px 24px;
            background: #4299e1;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
            transition: background 0.2s;
        }
        #sendButton:hover { background: #3182ce; }
        #sendButton:disabled { background: #a0aec0; cursor: not-allowed; }
        .loading { opacity: 0.6; }
        .error { color: #e53e3e; font-weight: bold; }
        .success { color: #38a169; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🤖 Chatbot AI - Express.js</h1>
        <div id="chatContainer" class="chat-container">
            <div class="message ai-message">
                <strong>AI:</strong> Halo! Saya siap membantu Anda. Silakan ketik pesan dan tekan Enter atau klik Kirim.
            </div>
        </div>
        <div class="input-container">
            <input type="text" id="promptInput" placeholder="Ketik pesan Anda di sini..." 
                   onkeypress="if(event.key==='Enter') sendMessage()">
            <button id="sendButton" onclick="sendMessage()">Kirim</button>
        </div>
    </div>

    <script>
        const chatContainer = document.getElementById('chatContainer');
        const promptInput = document.getElementById('promptInput');
        const sendButton = document.getElementById('sendButton');

        function addMessage(content, isUser = false) {
            const messageDiv = document.createElement('div');
            messageDiv.className = \`message \${isUser ? 'user-message' : 'ai-message'}\`;
            messageDiv.innerHTML = \`<strong>\${isUser ? 'Anda' : 'AI'}:</strong> \${content}\`;
            chatContainer.appendChild(messageDiv);
            chatContainer.scrollTop = chatContainer.scrollHeight;
        }

        async function sendMessage() {
            const prompt = promptInput.value.trim();
            if (!prompt) return;

            // Add user message
            addMessage(prompt, true);
            promptInput.value = '';
            
            // Disable button and show loading
            sendButton.disabled = true;
            sendButton.textContent = 'Mengirim...';

            try {
                const response = await fetch('/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prompt })
                });

                const data = await response.json();
                
                if (data.success) {
                    addMessage(data.data);
                } else {
                    addMessage(\`❌ Error: \${data.message}\`);
                }
            } catch (error) {
                addMessage(\`❌ Network Error: \${error.message}\`);
            } finally {
                sendButton.disabled = false;
                sendButton.textContent = 'Kirim';
                promptInput.focus();
            }
        }

        // Focus on input when page loads
        promptInput.focus();
    </script>
</body>
</html>`;
  
  res.send(htmlContent);
});

// endpoint POST /chat
app.post(
  '/chat', // http://localhost:[PORT]/chat
  async (req, res) => {
    try {
      const { body } = req;
      const { prompt } = body;

      // Input validation and sanitization
      const sanitizedPrompt = validatePrompt(prompt);

      // AI Processing
      const aiResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            parts: [
              { text: sanitizedPrompt }
            ]
          }
        ]
      });

      res.status(200).json({
        success: true,
        data: aiResponse.text,
        message: "Berhasil ditanggapi oleh Google Gemini Flash!",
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
