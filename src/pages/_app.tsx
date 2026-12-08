import { useState } from 'react';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import { Noto_Sans_TC, JetBrains_Mono } from 'next/font/google';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '@/styles/globals.css';

// Variable fonts, which have every weight in one file for each range of
// characters. Fixed weights repeat the ranges, about a hundred for Chinese.
const notoSansTC = Noto_Sans_TC({
  subsets: ['latin'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
});

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          :root {
            --font-noto-sans-tc: ${notoSansTC.style.fontFamily};
            --font-jetbrains-mono: ${jetbrainsMono.style.fontFamily};
          }
        `}</style>
      </Head>
      <QueryClientProvider client={queryClient}>
        <Component {...pageProps} />
      </QueryClientProvider>
    </>
  );
}
