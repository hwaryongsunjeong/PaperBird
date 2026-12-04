/** Matches the Document API limit on reference ids. */
export const referenceLimit = 100;

export const selectAll = (ids: string[], limit: number) => ids.slice(0, limit);

export function togglePerson(selected: string[], id: string, limit: number) {
  if (limit === 1) return [id];
  if (selected.includes(id)) return selected.filter((value) => value !== id);
  return selected.length < limit ? [...selected, id] : selected;
}
