import { useStored } from './useStored';
import { normalizeTemplates, type CustomTemplate } from './customTemplates';

export function useCustomTemplates(space: string) {
  const [stored, save] = useStored<(string | CustomTemplate)[]>(
    space + '/custom-templates',
    [],
  );
  return [
    normalizeTemplates(stored),
    (templates: CustomTemplate[]) => save(templates),
  ] as const;
}
