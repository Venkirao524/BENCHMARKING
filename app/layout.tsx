import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Nav } from '@/components/nav';
import { TooltipProvider } from '@/components/ui/tooltip';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Demandbase Benchmarking Platform',
  description: 'B2B Account & Contact Data Benchmarking with AI/ML',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <TooltipProvider>
          <Nav />
          <main className="container mx-auto px-4 py-6">
            {children}
          </main>
        </TooltipProvider>
      </body>
    </html>
  );
}
