'use client';

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import { useChat } from '../context/ChatContext';
import { usePathname } from 'next/navigation';

// Hardcoding API URL for mobile compatibility
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000';

export default function ChatAssistant() {
    const { isOpen, setIsOpen, messages, addMessage, loading, setLoading } = useChat();
    const [input, setInput] = React.useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();



    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    // Effect to handle "auto-send" when a user message is added via context (e.g. from Product Page)
    useEffect(() => {
        const lastMsg = messages[messages.length - 1];
        if (lastMsg && lastMsg.sender === 'user' && loading) {
            sendMessageToApi(lastMsg.text);
        }
    }, [messages, loading]);

    const sendMessageToApi = async (text: string) => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/agent/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text }),
            });

            const data = await res.json();

            addMessage({
                id: Date.now() + 1,
                text: data.message,
                sender: 'bot',
                recommendations: data.recommendations,
                options: data.options
            });
        } catch (err) {
            addMessage({
                id: Date.now() + 1,
                text: "Sorry, I'm having trouble connecting to the server.",
                sender: 'bot'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = { id: Date.now(), text: input, sender: 'user' as const };
        addMessage(userMsg);
        setInput('');
        setLoading(true);
    };

    if (pathname === '/login') return null;

    return (
        <>
            {/* Floating Action Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 overflow-hidden border-2 border-indigo-100"
            >
                {isOpen ? (
                    <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                ) : (
                    <img
                        src="/images/chatbot_icon.png"
                        alt="Chat"
                        className="w-full h-full object-cover"
                    />
                )}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 z-50 w-80 sm:w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200 animate-in slide-in-from-bottom-10 fade-in duration-200">
                    {/* Header */}
                    <div className="bg-indigo-600 p-4 text-white flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full overflow-hidden flex-shrink-0 border-2 border-indigo-400">
                            <img
                                src="/images/chatbot_icon.png"
                                alt="Bot"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">AI Assistant</h3>
                            <p className="text-xs text-indigo-200 flex items-center gap-1">
                                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                                Online
                            </p>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                        {messages.map((msg) => (
                            <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                                <div
                                    className={`max-w-[85%] px-4 py-2 rounded-2xl text-sm ${msg.sender === 'user'
                                        ? 'bg-indigo-600 text-white rounded-br-none'
                                        : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none shadow-sm'
                                        }`}
                                >
                                    {msg.text}
                                </div>

                                {/* Product Recommendations */}
                                {msg.recommendations && msg.recommendations.length > 0 && (
                                    <div className="mt-2 w-full space-y-2">
                                        {msg.recommendations.map(product => (
                                            <Link key={product.id} href={`/product/${product.id}`} className="block">
                                                <div className="bg-white p-2 rounded-lg border border-gray-200 shadow-sm flex items-center gap-3 hover:border-indigo-300 transition-colors">
                                                    <img src={product.thumbnail} alt={product.name} className="w-12 h-12 object-cover rounded" />
                                                    <div className="flex-1 min-w-0">
                                                        <h4 className="text-xs font-bold text-gray-900 truncate">{product.name}</h4>
                                                        <p className="text-xs text-indigo-600 font-semibold">₹{product.price.toLocaleString('en-IN')}</p>
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                {/* Interactive Options */}
                                {msg.options && msg.options.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {msg.options.map((option, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => {
                                                    if (option.action === 'link' && option.url) {
                                                        window.open(option.url, '_blank');
                                                    } else if (option.action === 'message' && option.text) {
                                                        // Send message
                                                        const userMsg = { id: Date.now(), text: option.text, sender: 'user' as const };
                                                        addMessage(userMsg);
                                                        setLoading(true);
                                                    }
                                                }}
                                                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${option.action === 'link'
                                                    ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                                    : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                                                    }`}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex items-start">
                                <div className="bg-white px-4 py-2 rounded-2xl rounded-bl-none border border-gray-200 shadow-sm">
                                    <div className="flex gap-1">
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <form onSubmit={handleSend} className="p-4 bg-white border-t border-gray-200">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask about products..."
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            />
                            <button
                                type="submit"
                                disabled={loading || !input.trim()}
                                className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
