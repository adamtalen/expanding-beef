
export const metadata = {
  title: 'Site Offline',
  description: 'This site is currently offline for maintenance.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
