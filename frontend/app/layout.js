export const metadata = {
  title: 'Strapi Frontend',
  description: 'Frontend demo đọc dữ liệu từ Strapi CMS',
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 760, margin: '40px auto', padding: '0 16px', color: '#1f2937' }}>
        {children}
      </body>
    </html>
  );
}
