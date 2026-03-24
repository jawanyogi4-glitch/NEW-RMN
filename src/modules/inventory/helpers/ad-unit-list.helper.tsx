import { Maybe, Platform, SlotType } from 'types';

type SlotTypeConfigs = {
  adAssets?: Partial<{
    nativeFixed: string;
    nativeDynamic: string;
    displayAd: string;
    productAd: string;
    videoAd: string;
  }>;
};

export const getSlotTypesWithAssets = ({ adAssets }: SlotTypeConfigs) => {
  return [
    {
      id: '1',
      label: 'Native Fixed',
      value: SlotType.NativeFixed,
      image: adAssets?.nativeFixed,
    },
    {
      id: '5',
      label: 'Video',
      value: SlotType.Video,
      image: adAssets?.videoAd,
    },
    {
      id: '3',
      label: 'Product',
      value: SlotType.Product,
      image: adAssets?.productAd,
    },
    {
      id: '4',
      label: 'Display',
      value: SlotType.Display,
      image: adAssets?.displayAd,
    },
    {
      id: '2',
      label: 'Native Dynamic',
      value: SlotType.NativeDynamic,
      image: adAssets?.nativeDynamic,
    },
  ];
};

type PlatformConfigs = {
  platformList: Array<Maybe<Platform>>;
  assets: Partial<{
    app: string;
    mweb: string;
    web: string;
  }>;
};

export const getPlatformsWithAssets = ({ platformList, assets }: PlatformConfigs) => {
  return platformList.map(item => ({
    label: item?.name,
    id: item?.id,
    value: item?.id,
    image: (assets as any)?.[item?.type as string],
  }));
};
