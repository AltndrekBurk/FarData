import type { Metadata } from 'next';

import '@coinbase/onchainkit/styles.css';
import '@farcaster/auth-kit/styles.css';
import '~/app/globals.css';
import { Providers } from '~/app/providers';
import { MiniAppReady } from '~/components/MiniAppReady';
import { APP_NAME, APP_DESCRIPTION } from '~/lib/constants';

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  other: {
    'base:app_id': '69493cdfd77c069a945be57f',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        <Providers>
          <MiniAppReady />
          {children}
        </Providers>
      </body>
    </html>
  );
}
