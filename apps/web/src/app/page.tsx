import { redirect } from 'next/navigation';
import { PublicLanding } from './Landing';
import { workspacePath } from '@/components/routes';
export default async function Home({ searchParams }: PageProps<'/'>) {
  const { document } = await searchParams;
  if (typeof document === 'string' && document)
    redirect(workspacePath('doc', 'default', document));
  return <PublicLanding />;
}
