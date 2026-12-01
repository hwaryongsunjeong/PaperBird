import { Search } from '@/components/workspace/Discovery';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  return (
    <Search
      key={JSON.stringify(params)}
      initial={params.q ?? ''}
      filters={params}
    />
  );
}
