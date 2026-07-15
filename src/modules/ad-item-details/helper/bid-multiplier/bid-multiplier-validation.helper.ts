const BID_MULTIPLIER_VALUE_REGEX = /^\d+(\.\d)?$/;

export const normalizeBidMultiplierInput = (value: string) => value.replace(/[xX]/g, '').trim();

export const getBidMultiplierValidationError = (
  value: string,
  minMultiplierValue: number,
  maxMultiplierValue: number,
): string | undefined => {
  const multiplierStr = normalizeBidMultiplierInput(value);

  if (!multiplierStr) {
    return 'Bid multiplier is required.';
  }

  if (!BID_MULTIPLIER_VALUE_REGEX.test(multiplierStr)) {
    return 'Enter a valid bid multiplier.';
  }

  const multiplier = Number.parseFloat(multiplierStr);

  if (multiplier < minMultiplierValue) {
    return `Bid multiplier must be at least ${minMultiplierValue}x.`;
  }

  if (multiplier > maxMultiplierValue) {
    return `Bid multiplier cannot exceed ${maxMultiplierValue}x.`;
  }

  return undefined;
};

export const isValidBidMultiplierValue = (value: string, minMultiplierValue: number, maxMultiplierValue: number) =>
  !getBidMultiplierValidationError(value, minMultiplierValue, maxMultiplierValue);
