import { Account } from '@/components/workspace/Account';
import { spaceProps, type SpacePageProps } from '../routeProps';
export default async function Page(props: SpacePageProps) {
  const { space } = await spaceProps(props);

  return <Account space={space} />;
}
