import { Html, Head, Main, NextScript } from 'next/document';
import { themeScript } from '@/features/theme/lib/theme';

export default function Document() {
  return (
    <Html lang="zh-HK" dir="ltr">
      <Head>
        <link rel="icon" href="/assets/favicon.png" />
        <meta name="theme-color" content="#ffffff" />
        {/* Before the body, so the page is never painted in the wrong theme */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </Head>
      <body className="bg-background text-foreground font-sans antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
