import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import './chat.css';
import logo from '/astronaut.png';
import astronaut from '/astronaut.png';
import { useNavigate } from 'react-router-dom'

const API_BASE = import.meta.env.VITE_API_BASE || "";


export default function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Demo chat history -- replace with state/db if you want dynamic!
  const [chatHistory] = useState([
    { title: 'Current Chat' },
    { title: 'Space Facts' },
    { title: 'Solar System' },
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async (eOrPrompt) => {
    if (eOrPrompt?.preventDefault) eOrPrompt.preventDefault();

    const userMessage =
      typeof eOrPrompt === 'string' ? eOrPrompt.trim() : input.trim();

    if (!userMessage || loading) return;

    setMessages((msgs) => [...msgs, { sender: 'user', text: userMessage }]);
    setInput('');
    setLoading(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: userMessage }),
  signal: controller.signal,
});


      const reply = await res.text();
      if (!res.ok) {
        setMessages((msgs) => [
          ...msgs,
          { sender: 'ai', text: `Server error: ${reply || res.status}` },
        ]);
      } else {
        setMessages((msgs) => [...msgs, { sender: 'ai', text: reply }]);
      }
    } catch (err) {
      const msg =
        err?.name === 'AbortError'
          ? 'Request timed out.'
          : 'Failed to get response.';
      setMessages((msgs) => [...msgs, { sender: 'ai', text: msg }]);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const toggleTheme = () => setDarkMode((v) => !v);

  const handlePrePrompt = (prompt) => {
    setInput(prompt);
    setTimeout(() => sendMessage(prompt), 0);
  };

  const resetChat = async () => {
    try {
      await fetch(`${API_BASE}/api/chat/reset`, { method: 'POST' });

    } catch {
      // ignore in dev if endpoint not present
    }
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  };

  const backgroundStyle = {
    backgroundImage: "url('/starspk.jpg')",
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundAttachment: 'fixed',
  };

  return (
    <div className={`chat-wrapper ${darkMode ? 'dark' : 'light'}`} style={backgroundStyle}>
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-header">
          <img src={logo} alt="Logo" className="sidebar-logo" />
          <h2>Chats</h2>
        </div>
        <div className="sidebar-chats">
          {chatHistory.map((chat, idx) => (
            <div className={`sidebar-chat${idx === 0 ? ' active' : ''}`} key={idx}>
              {chat.title}
            </div>
          ))}
        </div>
        <div className="sidebar-footer">
          <button onClick={toggleTheme}>
            {darkMode ? '☀ Light' : '🌙 Dark'}
          </button>
          <button onClick={resetChat} title="Reset in-memory conversation (dev)">
            ↺ Reset
          </button>
        </div>
      </div>

      {/* Main Chat */}
      <div className="chat-main-container">
        <header className="chat-header">
          <div className="logo">
            <img src={logo} alt="Logo" />
            <h1>Cosmex</h1>
          </div>
          <div className="nav-actions">
            <button className="nav-btn" onClick={() => navigate('/solar-system')}>
              <img src={astronaut} alt="astronaut" className="nav-astronaut" />
              <span>Space</span>
            </button>
            <button className="nav-btn" onClick={() => navigate('/app')}>
              <img src={astronaut} alt="astronaut" className="nav-astronaut" />
              <span>Home</span>
            </button>
          </div>
        </header>

        {messages.length === 0 ? (
          <div className="chat-welcome">
            <h2>How can I help you today?</h2>
            <div className="chat-prompts">
              {[
                'Tell me about Mars',
                'What is the largest planet in our solar system?',
                'How do black holes form?',
                'Why is Pluto no longer considered a planet?',
                'What is a supernova?',
                'How do astronauts live in space?',
                'Explain the life cycle of a star',
                'What are exoplanets?',
              ].map((prompt, i) => (
                <button
                  key={i}
                  className="chat-prompt-btn"
                  onClick={() => handlePrePrompt(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`message ${msg.sender}`}>
                <div className="avatar">{msg.sender === 'ai' ? '🤖' : '🧑'}</div>
                <div className="message-content">
                  {msg.sender === 'ai' ? (
                    <ReactMarkdown
                      components={{
                        a: ({ node, ...props }) => (
                          <a {...props} target="_blank" rel="noopener noreferrer" />
                        ),
                      }}
                    >
                      {msg.text}
                    </ReactMarkdown>
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="message ai">
                <div className="avatar">🤖</div>
                <div className="message-content typing">
                  <span className="dot" />
                  <span className="dot" />
                  <span className="dot" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}

        <form className="chat-input-form" onSubmit={sendMessage}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Send a message..."
            className="chat-input"
            disabled={loading}
            aria-label="Chat input"
          />
          <button
            type="submit"
            className="chat-send-button"
            disabled={loading || !input.trim()}
            aria-label="Send message"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
