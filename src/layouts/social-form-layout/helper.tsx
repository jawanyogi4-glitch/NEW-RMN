import { Typography } from 'shyftlabs-dsl';

export const getBaseNumberInputProps = (account?: any) => {
  const iconsProps: any = {
    start: [{ icon: <Typography>$</Typography> }],
  };

  if (account) {
    iconsProps.end = [{ icon: <Typography>{account?.currency}</Typography> }];
  }

  return {
    type: 'number' as any,
    pattern: '[0-9]+(.[0-9]+)?',
    onWheel: (e: any) => e.currentTarget.blur(),
    onInput: (e: any) => {
      const value = e.target.value;
      const decimalPart = value.split('.')[1];
      if (decimalPart && decimalPart.length > 2) {
        e.target.value = parseFloat(value).toFixed(2);
      }
    },
    min: '0',
    placeholder: '0.00',
    step: '.01',
    iconProps: iconsProps,
  };
};
