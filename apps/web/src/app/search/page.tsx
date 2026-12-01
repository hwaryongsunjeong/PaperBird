import { Search } from '@/components/workspace/Discovery';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return <Search initial={(await searchParams).q ?? ''} />;
}
