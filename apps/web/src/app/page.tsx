import Workspace from '@/components/Workspace';
export default async function Home({ searchParams }: PageProps<'/'>) {
  const { document } = await searchParams;
  return <Workspace initialId={typeof document === 'string' ? document : ''} />;
}
