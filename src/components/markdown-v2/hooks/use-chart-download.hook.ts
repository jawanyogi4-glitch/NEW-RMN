import { RefObject } from 'react';
import { Chart } from 'chart.js';

export const useChartDownload = (chartRef: RefObject<Chart | null>, fileName: string) => {
  const handleDownload = () => {
    const chart = chartRef.current;
    if (!chart) return;

    const originalDpr = chart.options.devicePixelRatio ?? window.devicePixelRatio;

    chart.options.devicePixelRatio = 4;

    chart.resize();
    chart.update('none');

    const url = chart.toBase64Image('image/png', 1);

    chart.options.devicePixelRatio = originalDpr;

    chart.resize();
    chart.update('none');

    const link = document.createElement('a');
    link.download = `${fileName}.png`;
    link.href = url;
    link.click();
  };

  return { handleDownload };
};
