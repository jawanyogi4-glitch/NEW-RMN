import { CarterDialogProps } from 'shyftlabs-dsl';
import { AudienceTargetExcludeKeywordType, AudienceTargetIncludeKeywordType } from 'types';
import { UnifiedAudienceTargetingOptionType } from './social-ad-item-form-types';

export const getDialogPropsForTargeting = (
  type: UnifiedAudienceTargetingOptionType,
  setValues: any,
  setFieldValue: any,
  isAdvertiser?: boolean,
  setFieldTouched?: any,
): CarterDialogProps => {
  switch (type) {
    case 'page-category':
      return {
        title: 'Delete Page Category',
        description: 'Are you sure to delete the filled data in Page Category?',
        confirmButtonProps: {
          onClick: () =>
            setValues((prev: any) => ({
              ...prev,
              context: {
                ...prev.context,
                categories: [],
              },
              autoUpdatePageCategories: false,
              isTargetingSystemGenerated: false,
            })),
        },
      };
    case 'geographies':
      return {
        title: 'Delete Geo-Location',
        description: 'Are you sure to delete the filled data in Geo-Location?',
        confirmButtonProps: {
          onClick: () => setFieldValue('geographies', []),
        },
      };
    case 'keywords':
      return {
        title: 'Delete Keywords',
        description: 'Are you sure to delete the filled data in Keywords?',
        confirmButtonProps: {
          onClick: () =>
            setValues((prev: any) => ({
              ...prev,
              keywordType: isAdvertiser
                ? AudienceTargetIncludeKeywordType.PhraseMatch
                : AudienceTargetIncludeKeywordType.BroadMatch,
              keywords: [],
              excludeKeywordType: AudienceTargetExcludeKeywordType.ExactMatch,
              excludedKeywords: [],
              autoUpdateKeywords: false,
              isTargetingSystemGenerated: false,
            })),
        },
      };
    case 'placements':
      return {
        title: 'Delete Placements',
        description: 'Are you sure to delete the filled data in Placements?',
        confirmButtonProps: {
          onClick: () =>
            setValues((prev: any) => ({
              ...prev,
              inventory: {
                ...prev.inventory,
                placements: [],
              },
            })),
        },
      };

    case 'userLevel':
      return {
        title: 'Delete User Level',
        description: 'Are you sure to delete the filled data in User Level?',
        confirmButtonProps: {
          onClick: () => {
            // Clear placement validation when devices are removed
            if (setFieldTouched) {
              setFieldTouched('inventory.placements', true);
            }
            setValues((prev: any) => ({
              ...prev,
              devices: [],
              genders: [],
              maxAge: 0,
              minAge: 0,
              languages: [],
              platforms: [],
              // Also clear placements when devices are removed
              inventory: {
                ...prev.inventory,
                placements: [],
              },
            }));
          },
        },
      };

    case 'audience':
      return {
        title: 'Delete Audiences',
        description: 'Are you sure to delete the filled data in Audiences?',
        confirmButtonProps: {
          onClick: () => {
            setValues((prev: any) => ({
              ...prev,
              cohorts: [],
            }));
          },
        },
      };

    case 'inventory':
      return {
        title: 'Delete Inventory',
        description: 'Are you sure to delete the filled data in Inventory?',
        confirmButtonProps: {
          onClick: () =>
            setValues((prev: any) => ({
              ...prev,
              inventory: {
                ...prev.inventory,
                sourceDomains: [],
                sourceApps: [],
              },
              interests: [],
              blockedCategories: [],
              blockedApps: [],
              blockedDomains: [],
            })),
        },
      };

    default:
      return {};
  }
};
