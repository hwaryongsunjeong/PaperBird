import { Members } from '@/components/workspace/Members';
import { spaceProps, type SpacePageProps } from '../routeProps';
export default async function Page(props: SpacePageProps) {
  const { space, base, query } = await spaceProps(props);

  return <Members space={space} base={base} invite={query.invite === '1'} />;
}
