import { Login } from './Login';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; reset?: string }>;
}) {
  const query = await searchParams;
  return (
    <Login invitation={query.invite} resetPreview={query.reset === 'preview'} />
  );
}
