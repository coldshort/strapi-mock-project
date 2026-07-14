// Server Component: fetch dữ liệu từ Strapi mỗi request (SSR)
export const dynamic = 'force-dynamic';

async function getArticles() {
  const base = process.env.STRAPI_URL || 'http://strapi:1337';
  const res = await fetch(`${base}/api/articles`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Strapi trả ${res.status}`);
  const json = await res.json();
  return json.data || [];
}

export default async function Home() {
  let articles = [];
  let error = null;
  try {
    articles = await getArticles();
  } catch (e) {
    error = e.message;
  }

  return (
    <main>
      <h1>Bài viết từ Strapi CMS</h1>
      <p style={{ color: '#6b7280' }}>Frontend Next.js đọc API Strapi trên AWS EKS.</p>

      {error && (
        <p style={{ color: '#b91c1c' }}>Không tải được dữ liệu: {error}</p>
      )}

      {!error && articles.length === 0 && <p>Chưa có bài viết nào.</p>}

      {articles.map((a) => (
        <article key={a.id} style={{ borderTop: '1px solid #e5e7eb', padding: '16px 0' }}>
          <h2 style={{ margin: '0 0 6px' }}>{a.title}</h2>
          <p style={{ margin: 0 }}>{a.content}</p>
        </article>
      ))}
    </main>
  );
}
