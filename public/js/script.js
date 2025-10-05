const chatContainer = document.getElementById('chatContainer');
const promptInput = document.getElementById('promptInput');
const sendButton = document.getElementById('sendButton');

// Session management
let currentSessionId = null;

function addMessage(content, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
    
    if (isUser) {
        // For user messages, use text content to prevent XSS
        messageDiv.innerHTML = `<strong>Anda:</strong> ${escapeHtml(content)}`;
    } else {
        // For AI messages, allow HTML formatting
        messageDiv.innerHTML = `<strong>Budayawan AI:</strong> ${content}`;
    }
    
    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function askSuggestion(question) {
    promptInput.value = question;
    sendMessage();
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

    // Add thinking/typing indicator
    const thinkingDiv = document.createElement('div');
    thinkingDiv.className = 'message thinking-message';
    thinkingDiv.id = 'thinking-indicator';
    thinkingDiv.innerHTML = '<strong>Budayawan AI:</strong> <span class="thinking-dots"></span> <span class="typing-indicator">Sedang menelusuri khazanah budaya Indonesia...</span>';
    chatContainer.appendChild(thinkingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;

    try {
        const response = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                prompt: prompt,
                sessionId: currentSessionId 
            })
        });

        const data = await response.json();

        // Remove thinking indicator
        const indicator = document.getElementById('thinking-indicator');
        if (indicator) indicator.remove();

        if (data.success) {
            // Update session ID
            currentSessionId = data.sessionId;
            addMessage(data.data);
        } else {
            addMessage('Error: ' + data.message);
        }
    } catch (error) {
        // Remove thinking indicator
        const indicator = document.getElementById('thinking-indicator');
        if (indicator) indicator.remove();
        addMessage('Network Error: ' + error.message);
    } finally {
        sendButton.disabled = false;
        sendButton.textContent = 'Kirim';
        promptInput.focus();
    }
}

// Focus on input when page loads
document.addEventListener('DOMContentLoaded', function() {
    promptInput.focus();
});