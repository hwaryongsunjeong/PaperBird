import { Contact } from '@/components/public/Contact';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const params = await searchParams;
  return (
    <Contact initialKind={params.kind === 'other' ? '기타' : '사용 방법'} />
  );
}
