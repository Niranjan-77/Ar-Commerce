'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Product {
    id: string;
    name: string;
    price: number;
    thumbnail: string;
    description: string;
}

interface Message {
    id: number;
    text: string;
    sender: 'user' | 'bot';
    recommendations?: Product[];
    options?: {
        label: string;
        action: 'link' | 'message';
        url?: string;
        text?: string;
    }[];
}

interface ChatContextType {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    messages: Message[];
    addMessage: (message: Message) => void;
    openChat: (initialMessage?: string) => void;
    loading: boolean;
    setLoading: (loading: boolean) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, text: "Hi! I'm your AI Shopping Assistant. Ask me about doors, appliances, or anything else!", sender: 'bot' }
    ]);
    const [loading, setLoading] = useState(false);

    const addMessage = (message: Message) => {
        setMessages(prev => [...prev, message]);
    };

    const openChat = (initialMessage?: string) => {
        setIsOpen(true);
        if (initialMessage) {
            // Add user message immediately
            const userMsg: Message = { id: Date.now(), text: initialMessage, sender: 'user' };
            addMessage(userMsg);
            setLoading(true);

            // Simulate API call or trigger effect in component
            // For better separation, we'll let the component handle the API call based on the last message
            // OR we can do it here. Let's do it here to keep logic centralized? 
            // Actually, keeping the API logic in the component (ChatAssistant) is fine if it watches 'messages'.
            // But to ensure it triggers, we might need a way to signal "send this to backend".
            // For simplicity, let's just add it to state and let ChatAssistant's effect handle it 
            // OR expose a 'sendMessage' function.

            // Let's expose a sendMessage function in the context actually, 
            // but for now, let's stick to the plan: ChatAssistant handles the UI and API.
            // We'll just update the state here.
        }
    };

    return (
        <ChatContext.Provider value={{ isOpen, setIsOpen, messages, addMessage, openChat, loading, setLoading }}>
            {children}
        </ChatContext.Provider>
    );
}

export function useChat() {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
}
