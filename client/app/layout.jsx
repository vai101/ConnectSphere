import './globals.css';

export const metadata = {
  title: 'ConnectSphere',
  description: 'A new way to connect and share.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}