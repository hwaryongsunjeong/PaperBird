import { notFound } from 'next/navigation';
import Workspace from '@/components/Workspace';
import { workspaceRoute } from '@/components/routes';
export default async function WorkspacePage({
  params,
}: PageProps<'/app/[...path]'>) {
  const route = workspaceRoute((await params).path);
  if (!route) notFound();
  return <Workspace />;
}
