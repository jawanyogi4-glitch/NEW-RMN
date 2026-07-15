import * as yup from 'yup';

/** Matches `findOffsiteSitemap` entries used to drive integration field required/optional state. */
export type OffsiteSitemapFieldConfig = {
  fieldValue?: string | null;
  fieldName?: string | null;
  isRequired?: boolean | null;
};

const METADATA_FIELD_IDS = new Set([
  'facebookPageId',
  'instagramAccountId',
  'yahooAdvertiserId',
  'snapAdAccount',
  'snapProfileId',
  'dv360AdvertiserId',
]);

const defaultMetadataShape = () =>
  ({
    yahooAdvertiserId: yup.string().optional(),
    instagramAccountId: yup.string().optional(),
    facebookPageId: yup.string().optional(),
    snapAdAccount: yup.string().optional(),
    snapProfileId: yup.string().optional(),
    dv360AdvertiserId: yup.string().optional(),
  }) satisfies Record<string, yup.StringSchema>;

const defaultRootOptionalShape = () =>
  ({
    orgName: yup.string().optional(),
    adAccountId: yup.string().optional(),
    pixelId: yup.string().optional(),
    adAccountSecret: yup.string().optional(),
    seatId: yup.string().optional(),
    seatDescription: yup.string().optional(),
  }) satisfies Record<string, yup.StringSchema>;

const brandIdsWhenRestricted = () =>
  yup.array().when('allowAllBrands', {
    is: false,
    then: yup.array().min(1, 'At least one user must be selected').required(),
  });

function stringRuleForSitemapField(entry: OffsiteSitemapFieldConfig, isEditing: boolean): yup.StringSchema {
  const fieldValue = entry.fieldValue || '';
  const label = entry.fieldName || fieldValue || 'This field';
  const requireField =
    entry.isRequired === true && !(isEditing && fieldValue === 'adAccountSecret');

  if (requireField) {
    return yup.string().required(`${label} is required`);
  }
  return yup.string().optional();
}

function buildShapeFromSitemap(
  sitemap: OffsiteSitemapFieldConfig[],
  isEditing: boolean,
  variant: 'unified' | 'carter',
) {
  const root = { ...defaultRootOptionalShape() };
  const metadata = { ...defaultMetadataShape() };

  for (const entry of sitemap) {
    if (!entry.fieldValue) {
      continue;
    }
    const schema = stringRuleForSitemapField(entry, isEditing);
    if (METADATA_FIELD_IDS.has(entry.fieldValue)) {
      metadata[entry.fieldValue as keyof ReturnType<typeof defaultMetadataShape>] = schema;
    } else {
      root[entry.fieldValue as keyof ReturnType<typeof defaultRootOptionalShape>] = schema;
    }
  }

  return yup.object().shape({
    ...root,
    channelCode:
      variant === 'unified'
        ? yup.string().required('Channel Code is required')
        : yup.string().optional(),
    brandIds: brandIdsWhenRestricted(),
    allowAllBrands: yup.boolean().optional(),
    isCarterAdAccount: yup.boolean().optional(),
    logoUrl: yup.string().optional(),
    metadata: yup.object().shape(metadata),
  });
}

/** Used while sitemap is loading or when API returns no INTEGRATION fields — avoids requiring hidden inputs. */
const getLenientUnifiedAccountSchema = () =>
  yup.object().shape({
    ...defaultRootOptionalShape(),
    channelCode: yup.string().required('Channel Code is required'),
    brandIds: brandIdsWhenRestricted(),
    allowAllBrands: yup.boolean().optional(),
    isCarterAdAccount: yup.boolean().optional(),
    logoUrl: yup.string().optional(),
    metadata: yup.object().shape(defaultMetadataShape()),
  });

const getLenientCarterAccountSchema = () =>
  yup.object().shape({
    ...defaultRootOptionalShape(),
    channelCode: yup.string().optional(),
    brandIds: brandIdsWhenRestricted(),
    allowAllBrands: yup.boolean().optional(),
    isCarterAdAccount: yup.boolean().optional(),
    logoUrl: yup.string().optional(),
    metadata: yup.object().shape(defaultMetadataShape()),
  });

/**
 * When sitemap has loaded and has at least one field, required rules follow `isRequired` from `findOffsiteSitemap`.
 */
export const getUnifiedAccountSchema = (
  isEditing: boolean = false,
  sitemap?: OffsiteSitemapFieldConfig[] | null,
  isSitemapLoading: boolean = false,
) => {
  if (isSitemapLoading || !sitemap?.length) {
    return getLenientUnifiedAccountSchema();
  }
  return buildShapeFromSitemap(sitemap, isEditing, 'unified');
};

export const getCarterAccountSchema = (
  sitemap?: OffsiteSitemapFieldConfig[] | null,
  isSitemapLoading: boolean = false,
  isEditing: boolean = false,
) => {
  if (isSitemapLoading || !sitemap?.length) {
    return getLenientCarterAccountSchema();
  }
  return buildShapeFromSitemap(sitemap, isEditing, 'carter');
};
