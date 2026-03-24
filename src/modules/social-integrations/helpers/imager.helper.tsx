import React from 'react';
import Image from 'next/image';
import { brandConfig } from '@/common/constants';
import logger from '@/common/logger';

// Define options interface
interface BrandImageOptions {
  width?: number;
  height?: number;
  className?: string;
}

type BrandName = 'google' | 'facebook';

export const getBrandImage = (brandName: string, options: BrandImageOptions = {}): JSX.Element | null => {
  const brand = brandName.toLowerCase() as BrandName;

  if (!Object.keys(brandConfig).includes(brand)) {
    logger.error(`Brand "${brandName}" not found in configuration.`);
    return null;
  }

  const config = brandConfig[brand];
  const width = options.width || config.defaultWidth;
  const height = options.height || config.defaultHeight;

  return <Image src={config.img} alt={config.alt} width={width} height={height} className={options.className || ''} />;
};
