/* @TODO: REMOVE this function */
export const toTitleCase = (str: string) => {
  if (str === undefined || str === null || !str || typeof str !== 'string') return '--';
  return str
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
