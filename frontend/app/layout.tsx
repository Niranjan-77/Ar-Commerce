import './globals.css';
import React from 'react';
import Link from 'next/link';

import LogoutButton from '../components/LogoutButton';
import { ChatProvider } from '../context/ChatContext';
import ChatAssistant from '../components/ChatAssistant';

export const metadata = {
  title: 'ARHomeFit',
  description: 'AR-powered home furnishing and appliances marketplace'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ChatProvider>
          <header className="bg-white shadow-sm">
            <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <img src="/images/logo.png" alt="ARHomeFit" className="h-12 w-auto" />
                <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">ARHomeFit</span>
              </Link>
              <LogoutButton />
            </div>
          </header>
          <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
          <ChatAssistant />
        </ChatProvider>
        <script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.3.0/model-viewer.min.js"></script>
      </body>
    </html>
  );
}
