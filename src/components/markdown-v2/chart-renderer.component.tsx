import { useEffect, useRef, useState } from 'react';
import { Chart, ChartConfiguration, Plugin, registerables } from 'chart.js';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { getAppBaseUrl } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { DownloadIcon } from '@/lib/icons';
import { useChartDownload } from './hooks/use-chart-download.hook';
import styles from './common.module.scss';

const chartBackgroundPlugin: Plugin = {
  id: 'chartBackground',
  beforeDraw: chart => {
    const { ctx, width, height } = chart;
    ctx.save();
    ctx.fillStyle = carterColors.white;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};

Chart.register(...registerables, chartBackgroundPlugin);

export const ChartRendererComponent = ({
  src,
  maintainAspectRatio = false,
  responsive = true,
  height = 'auto',
}: {
  src: string;
  maintainAspectRatio?: boolean;
  responsive?: boolean;
  height?: string | number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const [config, setConfig] = useState<ChartConfiguration | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isChartReady, setIsChartReady] = useState(false);

  const { handleDownload } = useChartDownload(chartRef, src.replace(/\.json$/, ''));

  // Function to get current theme colors
  const getThemeColors = () => {
    const style = getComputedStyle(document.documentElement);
    return {
      textColor: style.getPropertyValue('--colorText').trim() || '#000000',
      bgColor: style.getPropertyValue('--colorBgContainer').trim() || carterColors.white,
    };
  };

  // Function to update chart colors
  const updateChartColors = () => {
    if (chartRef.current) {
      const colors = getThemeColors();

      // Update legend colors
      if (chartRef.current.options.plugins?.legend?.labels) {
        chartRef.current.options.plugins.legend.labels.color = colors.textColor;
      }

      // Update title colors
      if (chartRef.current.options.plugins?.title) {
        chartRef.current.options.plugins.title.color = colors.textColor;
      }

      // Update x-axis tick colors
      if (chartRef.current.options.scales?.x?.ticks) {
        chartRef.current.options.scales.x.ticks.color = colors.textColor;
      }

      // Update y-axis tick colors
      if (chartRef.current.options.scales?.y?.ticks) {
        chartRef.current.options.scales.y.ticks.color = colors.textColor;
      }

      chartRef.current.update('none'); // Update without animation
    }
  };

  // Set up theme change detection
  useEffect(() => {
    const handleThemeChange = () => {
      // Use a small delay to ensure CSS variables have been updated
      setTimeout(() => {
        updateChartColors();
      }, 50);
    };

    // Listen for theme changes by observing the document element
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        if (mutation.type === 'attributes') {
          // Check if the theme-related attributes changed
          if (
            mutation.attributeName === 'class' ||
            mutation.attributeName === 'data-theme' ||
            mutation.attributeName === 'data-antd-theme'
          ) {
            handleThemeChange();
          }
        }
      });
    });

    // Also listen for storage events (in case theme is stored in localStorage)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'theme' || e.key === 'antd-theme') {
        handleThemeChange();
      }
    };

    // Observe the document element for theme changes
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'data-antd-theme'],
    });

    // Listen for storage events
    window.addEventListener('storage', handleStorageChange);

    // Also check for theme changes periodically (fallback)
    const interval = setInterval(() => {
      if (chartRef.current) {
        const currentColors = getThemeColors();
        const currentLegendColor = chartRef.current.options.plugins?.legend?.labels?.color;
        if (currentLegendColor !== currentColors.textColor) {
          updateChartColors();
        }
      }
    }, 1000);

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const fetchChartConfig = async () => {
      try {
        const response = await fetch(`${getAppBaseUrl()}${ROUTES.API.CHART_AGENT_RESOURCE}/${encodeURIComponent(src)}`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const json = await response.json();

        const colors = getThemeColors();

        // Enhance the chart configuration with responsive and interactive options
        const enhancedConfig = {
          ...json,
          options: {
            ...json.options,
            responsive: responsive,
            maintainAspectRatio: maintainAspectRatio,
            interaction: {
              mode: 'nearest',
              axis: 'x',
              intersect: false,
            },
            plugins: {
              ...json.options?.plugins,
              chartBackgroundPlugin,
              tooltip: {
                enabled: true,
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                padding: 10,
                titleFont: {
                  size: 10,
                },
                bodyFont: {
                  size: 13,
                },
              },
              title: {
                ...json.options.plugins?.title,
                color: colors.textColor,
              },
              legend: {
                position: 'top',
                labels: {
                  ...json.options.plugins?.legend?.labels,
                  color: colors.textColor,
                },
              },
            },
            scales: {
              x: {
                ...json.options.scales?.x,
                ticks: {
                  color: colors.textColor,
                },
              },
              y: {
                ...json.options.scales?.y,
                ticks: {
                  color: colors.textColor,
                },
              },
            },
            animation: {
              duration: 750,
              easing: 'easeInOutQuart',
            },
            hover: {
              mode: 'nearest',
              intersect: true,
              animationDuration: 200,
            },
          },
        };

        setConfig(enhancedConfig);
        setError(null);
      } catch (_err) {
        console.error('Failed to fetch chart config:', _err);
        setError('Failed to load chart');
      }
    };
    fetchChartConfig();
  }, [src]);

  useEffect(() => {
    if (config && canvasRef.current) {
      const chartInstance = new Chart(canvasRef.current, config);
      chartRef.current = chartInstance;
      setIsChartReady(true);

      // Add resize observer for better responsiveness
      const resizeObserver = new ResizeObserver(() => {
        chartInstance.resize();
      });

      if (canvasRef.current.parentElement) {
        resizeObserver.observe(canvasRef.current.parentElement);
      }

      return () => {
        chartInstance.destroy();
        resizeObserver.disconnect();
        chartRef.current = null;
        setIsChartReady(false);
      };
    }
  }, [config]);

  if (error) {
    return (
      <div className={styles.chartContainer}>
        <Typography variant="body-regular" color={carterColors['text-500']}>
          Failed to load chart: {error}
        </Typography>
      </div>
    );
  }

  return (
    <div className={styles.chartContainer} style={{ height }}>
      {isChartReady && (
        <button
          type="button"
          className={styles.downloadButton}
          onClick={handleDownload}
          title="Download chart"
          aria-label="Download chart"
        >
          <DownloadIcon size={20} color={carterColors['text-500']} />
        </button>
      )}
      <canvas ref={canvasRef} />
    </div>
  );
};
