import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ClockProvider } from '@/context/ClockContext';
import { AuthProvider } from '@/context/AuthContext';
import { Header } from '@/components/Header';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Clinical Shift Handover Demo',
  description: 'Prototype - synthetic data only - not for clinical use',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-[#F4EFE6] text-[#1C1917]`}>
        <ClockProvider>
          <AuthProvider>
            <Header />
            <main className="flex-1">{children}</main>
          </AuthProvider>
        </ClockProvider>
      </body>
    </html>
  );
}