import { SettingsEntry } from '@/components/connected/SettingsEntry';
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; preview?: string }>;
}) {
  const { tab, preview } = await searchParams;
  return (
    <SettingsEntry
      key={tab || 'profile'}
      initialTab={tab}
      preview={preview === '1'}
    />
  );
}
