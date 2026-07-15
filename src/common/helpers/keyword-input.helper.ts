/**
 * Parses a freeSolo CarterMultiSelect Enter-key event (reason === 'createOption').
 * Splits comma-separated input, deduplicates within the new words and against
 * the existing list, clears the input element, and returns the unique new keywords.
 * Returns an empty array when the event is not an Enter/NumpadEnter keypress or
 * when there are no new unique values.
 */
export const parseKeywordInsertEvent = (e: any, existingValues: string[]): string[] => {
  if (!['Enter', 'NumpadEnter'].includes(e.key) || !e.target?.value) return [];

  e.preventDefault();

  const raw = e.target.value as string;
  const parsed = raw.includes(',')
    ? raw
        .split(',')
        .map((w: string) => w.trim())
        .filter(Boolean)
    : raw.trim()
    ? [raw.trim()]
    : [];

  const unique = parsed.filter((w: string, i: number) => parsed.indexOf(w) === i && !existingValues.includes(w));

  if (unique.length) e.target.value = '';

  return unique;
};
