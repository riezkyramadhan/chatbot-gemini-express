# 🤖 AI Chatbot - Express.js + Google Gemini

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-5.x-blue.svg)](https://expressjs.com/)
[![Google Gemini](https://img.shields.io/badge/Google-Gemini%202.5%20Flash-orange.svg)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/License-ISC-yellow.svg)](LICENSE)

Production-ready AI chatbot built with Express.js and Google Gemini AI, featuring a beautiful web interface, comprehensive security, and monitoring capabilities.

## ✨ Features

- 🤖 **AI-Powered Chat** - Integration with Google Gemini 2.5 Flash
- 🌐 **Web Interface** - Beautiful, responsive chat UI
- 🛡️ **Security First** - Rate limiting, input validation, security headers
- 📝 **Comprehensive Logging** - Request/response tracking with Morgan
- 💚 **Health Monitoring** - Built-in health check endpoint
- ⚡ **Production Ready** - Error handling, environment configuration
- 🎨 **Modern UI** - Clean, user-friendly chat interface

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Google Gemini API Key ([Get it here](https://makersuite.google.com/app/apikey))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ai-chatbot-express.git
   cd ai-chatbot-express
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your Google Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3000
   NODE_ENV=development
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000` to use the web interface!

## 📡 API Endpoints

### `GET /`
Web chat interface with real-time messaging

### `POST /chat`
Send a message to the AI chatbot

**Request:**
```json
{
  "prompt": "Hello, how are you?"
}
```

**Response:**
```json
{
  "success": true,
  "data": "Hello! I'm doing well, thank you for asking...",
  "message": "Berhasil ditanggapi oleh Google Gemini Flash!",
  "timestamp": "2025-10-02T..."
}
```

### `GET /health`
Health check endpoint for monitoring

**Response:**
```json
{
  "success": true,
  "message": "Server is healthy! 💚",
  "data": {
    "status": "OK",
    "timestamp": "2025-10-02T...",
    "uptime": 123.45,
    "environment": "development",
    "version": "1.0.0"
  }
}
```

## 🛠️ Development

### Scripts
```bash
npm start     # Start production server
npm run dev   # Start development server with auto-restart
```

### Environment Variables
```env
GEMINI_API_KEY=your_api_key_here    # Required: Google Gemini API key
PORT=3000                           # Optional: Server port (default: 3000)
NODE_ENV=development                # Optional: Environment mode
```

## 🔒 Security Features

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Input Validation**: Sanitized and validated user inputs
- **Security Headers**: Helmet.js protection
- **CORS**: Configured cross-origin resource sharing
- **Environment Security**: API keys protected via environment variables

## 📊 Monitoring & Logging

- **Health Checks**: `/health` endpoint for uptime monitoring
- **Request Logging**: All HTTP requests logged via Morgan
- **Error Tracking**: Comprehensive error logging and handling
- **Timestamps**: All responses include server timestamps

## 🏗️ Architecture

```
├── index.js              # Main server file
├── package.json          # Dependencies and scripts
├── .env.example          # Environment template
├── .gitignore           # Git ignore rules
├── README.md            # This file
└── FEATURES.md          # Detailed feature documentation
```

## 🧪 Testing

### Manual Testing
1. Open `http://localhost:3000` for web interface
2. Use the built-in chat interface to test AI responses
3. Check `http://localhost:3000/health` for server status

### API Testing
```bash
# Test chat endpoint
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Hello, AI!"}'

# Test health endpoint
curl http://localhost:3000/health
```

## 📦 Dependencies

### Core
- **express**: Web framework
- **@google/genai**: Google Gemini AI SDK
- **dotenv**: Environment variable management
- **cors**: Cross-origin resource sharing

### Security & Monitoring
- **express-rate-limit**: Rate limiting protection
- **helmet**: Security headers
- **morgan**: HTTP request logging
- **validator**: Input validation and sanitization

## 🔧 Configuration

### Rate Limiting
- **Window**: 15 minutes
- **Max Requests**: 100 per IP per window
- **Message**: Custom error message in Indonesian

### Input Validation
- **Max Length**: 5000 characters
- **Required**: Non-empty string
- **Sanitization**: HTML entity escaping

## 🚀 Deployment

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `PORT` environment variable
- [ ] Set up reverse proxy (nginx/Apache)
- [ ] Configure SSL/HTTPS
- [ ] Set up monitoring for `/health` endpoint
- [ ] Configure log rotation
- [ ] Set up backup strategy for environment variables

### Environment Setup
```env
# Production environment
NODE_ENV=production
PORT=8080
GEMINI_API_KEY=your_production_api_key
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Google Gemini AI](https://ai.google.dev/) for providing the AI capabilities
- [Express.js](https://expressjs.com/) for the robust web framework
- All open-source contributors who made this project possible

## 📞 Support

- 📧 Email: your-email@example.com
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/ai-chatbot-express/issues)
- 📖 Documentation: [FEATURES.md](FEATURES.md)

---

**Made with ❤️ and ☕ for the developer community**
