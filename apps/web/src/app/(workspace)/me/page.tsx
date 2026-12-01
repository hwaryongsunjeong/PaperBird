import { Account } from '@/components/workspace/Account';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  return <Account key={tab || 'profile'} initialTab={tab} />;
}
