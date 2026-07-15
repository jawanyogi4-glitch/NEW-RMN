export const toTitle = (str: string) =>
  str
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());

interface WeightedItem {
  name?: string | null;
  weight?: number | null;
  [key: string]: number | string | null | undefined;
}

export function filterByWeight(
  items: (WeightedItem | null | undefined)[],
  metaKey?: string,
): { data: Array<{ name: string; value: number; [key: string]: number | string | null | undefined }>; total: number } {
  const filtered = [...items]
    .filter((item): item is WeightedItem => !!item && (item.weight ?? 0) > 0)
    .sort((a, b) => Number(b.weight ?? 0) - Number(a.weight ?? 0));
  return {
    data: filtered.map(item => ({
      name: item.name ?? '',
      value: Number(item.weight ?? 0),
      ...(metaKey != null ? { [metaKey]: item[metaKey] } : {}),
    })),
    total: filtered.reduce((acc, item) => acc + Number(item.weight ?? 0), 0),
  };
}

export const chartPlotter = (data: any[], key: string, name?: string, metaKey?: string) => {
  const chartData = data
    ?.sort((a, b) => (Number(a?.[key]) > Number(b?.[key]) ? -1 : 1))
    ?.map(item => ({
      value: Number(item?.[key] ?? 0),
      name: name ? toTitle(item[name]) : toTitle(item.name) ?? '',
      ...(metaKey && {
        [metaKey]: item?.[metaKey],
      }),
    }));
  return {
    total: data.reduce((acc, item) => {
      const sum = acc + Number(item?.[key] ?? 0);
      return sum;
    }, 0),
    data: chartData,
  };
};
