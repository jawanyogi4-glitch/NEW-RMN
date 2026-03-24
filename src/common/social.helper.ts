export const budgetDivideByHundred = (value: number) => {
  return Number(value || 0) / 100;
};

export const budgetMultiplyByHundred = (value: any): number => {
  if (value === null || value === undefined || value === '') {
    return 0;
  }

  const numValue = Number(value);
  if (isNaN(numValue)) {
    return 0;
  }

  // Handle decimal precision properly by using parseFloat and toFixed
  const preciseValue = parseFloat(numValue.toFixed(2));
  return Math.round(preciseValue * 100);
};
