export const toTitle = (str: string) =>
  str
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase());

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
