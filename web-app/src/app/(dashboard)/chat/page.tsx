'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const CHIPS = [
  'How do I increase my squat?',
  'Best foods for muscle recovery',
  'Should I train with DOMS?',
  'How much protein do I need?',
];

export default function ChatPage() {
  const [sbUser, setSbUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setSbUser(data.user));
  }, []);

  useEffect(() => {
    const name = sbUser?.user_metadata?.full_name?.split(' ')[0] || 'there';
    setMessages([
      {
        role: 'assistant',
        content: `Hey ${name}! 👋 I'm Alex, your AI personal trainer.\n\nI know your full profile — your goal, training schedule, gym equipment, and diet plan. Ask me anything about:\n\n- Today's workout and how to progress it\n- What to eat and when\n- How to recover faster\n- Exercise form and technique\n\nWhat's on your mind?`,
      },
    ]);
  }, [sbUser]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleResize = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  };

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const newMessages = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(newMessages);
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: newMessages.slice(-8),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'AI service error' }));
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ ${err.error || 'AI service error. Please try again.'}` },
        ]);
        return;
      }

      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ AI Coach is currently offline. Please try again later. (${e.message || 'Unknown error'})` },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  const formatBotMsg = (text: string) => {
    return text.split('\n').map((line, i) => (
      <span key={i}>
        {line.split(/(\*\*.*?\*\*)/).map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={j}>{part.slice(2, -2)}</strong>;
          }
          return part;
        })}
        <br />
      </span>
    ));
  };

  const initials = (sbUser?.user_metadata?.full_name || '?')
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] lg:h-[calc(100vh-140px)]">
      <div className="bg-bg2 border border-border-strong rounded-xl flex flex-col flex-1 overflow-hidden">
        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-5">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-2 sm:gap-3 animate-fade-up w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-sm sm:text-base shrink-0 mt-0.5">
                  💪
                </div>
              )}
              
              <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[88%] sm:max-w-[85%]`}>
                <div
                  className={`px-3 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gym-green-bg2 border border-gym-green/25 text-text-main rounded-t-xl rounded-bl-xl'
                      : 'bg-bg3 border border-border-strong text-text-main rounded-t-xl rounded-br-xl'
                  }`}
                >
                  {msg.role === 'user' ? msg.content : formatBotMsg(msg.content)}
                </div>
                <div className="text-[10px] text-text-muted mt-1 px-1">
                  {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-bg4 border border-border-strong flex items-center justify-center text-xs font-bold text-text-main shrink-0 mt-0.5">
                  {initials}
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-2 sm:gap-3 animate-fade-up justify-start w-full">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-gym-green to-[#00c853] flex items-center justify-center text-sm sm:text-base shrink-0 mt-0.5">
                💪
              </div>
              <div className="bg-bg3 border border-border-strong rounded-t-xl rounded-br-xl px-5 py-3.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce-chat" />
                <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce-chat [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-text-muted animate-bounce-chat [animation-delay:0.4s]" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-border-strong p-3 sm:p-4 bg-bg2">
          {/* Quick-reply chips — horizontal scroll on mobile */}
          <div className="flex gap-2 mb-3 overflow-x-auto pb-1 scrollbar-none">
            {CHIPS.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(chip)}
                className="text-xs px-3 py-1.5 rounded-full bg-bg3 border border-border-strong text-text-secondary hover:border-gym-green hover:text-gym-green hover:bg-gym-green-bg transition-colors whitespace-nowrap shrink-0"
              >
                {chip}
              </button>
            ))}
          </div>
          
          <div className="flex gap-2 sm:gap-3 items-end">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                handleResize();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask your AI coach…"
              className="flex-1 bg-bg3 border border-border-strong rounded-xl text-sm text-text-main placeholder:text-text-muted px-3 sm:px-4 py-3 resize-none overflow-y-auto focus:outline-none focus:border-gym-green transition-colors min-h-[46px] max-h-[120px]"
              rows={1}
            />
            <button
              onClick={() => handleSend(input)}
              disabled={!input.trim() || isTyping}
              className="bg-gym-green hover:bg-[#2dd469] disabled:opacity-40 disabled:cursor-not-allowed text-black font-heading font-bold text-[13px] px-4 sm:px-5 py-3 rounded-xl transition-colors shrink-0 h-[46px]"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
