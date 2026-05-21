import React, { useState, useEffect, useRef } from 'react';
import { User, ChatMessage } from '../types';
import { Send, MessageSquare, ShieldAlert, Sparkles, Smile } from 'lucide-react';

interface TeamMessagingProps {
  currentUser: User;
}

export default function TeamMessaging({ currentUser }: TeamMessagingProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/chats');
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (e) {
      console.error('Error fetching chats', e);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    setLoading(true);
    const textToSend = inputMsg;
    setInputMsg('');

    try {
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id, message: textToSend })
      });

      if (res.ok) {
        const newMessage = await res.json();
        setMessages(prev => [...prev, newMessage]);
      }
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
    // Poll for new messages every 5 seconds to provide real-time updates!
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to bottom when new messages come in
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="bg-white border border-slate-200/80 rounded-xl shadow-sm flex flex-col h-[500px] overflow-hidden">
      {/* Messaging Header */}
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm leading-none">Depo & Muhasebe Ortak Kanalı</h3>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 mt-1 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              {messages.length} AKTİF İŞLEM NOTU
            </span>
          </div>
        </div>
        <span className="text-[11px] font-mono text-slate-400">#lojistik-koor</span>
      </div>

      {/* Messages Scrollbox */}
      <div className="flex-grow p-4 overflow-y-auto space-y-4 bg-slate-50/30">
        {messages.map((msg) => {
          const isMe = msg.user_id === currentUser.id;
          return (
            <div 
              key={msg.id} 
              className={`flex items-start gap-2.5 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar circle */}
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-sm shadow-sm select-none">
                {msg.avatar || '👤'}
              </div>

              {/* Message frame */}
              <div className="space-y-1">
                <div className={`flex items-center gap-1.5 text-[10px] font-medium ${isMe ? 'justify-end' : ''}`}>
                  <span className="text-slate-800 font-bold">{msg.username}</span>
                  <span className={`px-1 py-0.2 rounded text-[8px] font-mono font-bold uppercase ${
                    msg.role === 'admin' 
                      ? 'bg-rose-50 text-rose-600' 
                      : msg.role === 'depo' 
                        ? 'bg-orange-50 text-orange-600' 
                        : 'bg-indigo-50 text-indigo-600'
                  }`}>
                    {msg.role}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-400 font-mono">
                    {new Date(msg.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className={`p-3 rounded-2xl text-xs leading-relaxed shadow-sm border ${
                  isMe 
                    ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white border-indigo-500 rounded-tr-none' 
                    : 'bg-white text-slate-800 border-slate-200/60 rounded-tl-none'
                }`}>
                  {msg.message}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-100 flex gap-2">
        <input
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          placeholder={`Mesaj yazın (${currentUser.name} olarak)...`}
          className="flex-grow text-xs px-3.5 py-2 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !inputMsg.trim()}
          className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl transition cursor-pointer flex items-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
