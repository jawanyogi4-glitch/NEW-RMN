import { NextRouter } from 'next/router';

export const handleNavigateBack = (router: NextRouter, fallbackRoute: string) => {
  if (typeof window !== 'undefined' && window.history.length > 1) {
    router.back();
  } else {
    router.push(fallbackRoute);
  }
};
