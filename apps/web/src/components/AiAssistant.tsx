'use client';

import React, { useState, useRef, useEffect } from 'react';
import { getApiBaseUrl } from '../lib/api';

interface Message {
  sender: 'bot' | 'user';
  text: string;
  timestamp: Date;
}

export function AiAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'bot',
      text: 'Hello! I am ClinicAI, your clinic assistant. I can help with hours, insurance, directions, or booking guidelines. How can I assist you today?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Append user message
    const userMsg: Message = { sender: 'user', text: textToSend, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/public/ai-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: textToSend }),
      });

      if (!res.ok) throw new Error('AI offline');
      const data = await res.json();
      
      const botMsg: Message = {
        sender: 'bot',
        text: data.response,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorMsg: Message = {
        sender: 'bot',
        text: 'Sorry, I am experiencing connection issues. Please call our reception desk directly for assistance at (555) 019-2834.',
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  const quickReplies = [
    'What are your hours?',
    'Do you accept insurance?',
    'Where is the clinic?',
    'How do I book an appointment?'
  ];

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-xl hover:brightness-110 active:scale-95 transition-all"
        title="Open AI Health Assistant"
      >
        {isOpen ? (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 18a5.969 5.969 0 01-.474-3.655C4.586 13.722 4.5 12.871 4.5 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
        )}
      </button>

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[500px] w-96 flex-col rounded-2xl border border-slate-100 bg-white shadow-2xl overflow-hidden transition-all animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="flex items-center justify-between bg-[var(--color-primary)] p-4 text-white">
            <div className="flex flex-col">
              <span className="font-bold text-sm">ClinicAI Assistant</span>
              <span className="text-[10px] opacity-75">Automated Support</span>
            </div>
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-slate-50">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex max-w-[80%] flex-col rounded-2xl p-3 text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'self-end bg-[var(--color-primary)] text-white rounded-br-none'
                    : 'self-start bg-white text-slate-800 border border-slate-150 rounded-bl-none shadow-sm'
                }`}
              >
                <span>{msg.text}</span>
              </div>
            ))}
            {loading && (
              <div className="self-start bg-white text-slate-400 border border-slate-150 rounded-2xl rounded-bl-none p-3 text-xs shadow-sm">
                Thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies Panel */}
          <div className="px-4 py-2 border-t border-slate-100 flex flex-wrap gap-1.5 bg-white">
            {quickReplies.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                disabled={loading}
                className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full px-2.5 py-1 border border-slate-200/50 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <form onSubmit={handleSubmit} className="border-t border-slate-100 p-3 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-[var(--color-primary)]"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[var(--color-primary)] px-3 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 transition-all"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}
