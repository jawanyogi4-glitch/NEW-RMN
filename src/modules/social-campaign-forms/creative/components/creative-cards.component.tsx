import React, { useEffect, useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import {
  Button,
  carterColors,
  CarterInput,
  CarterRadioGroup,
  CarterSelect,
  CarterTextArea,
  Tooltip,
  Typography,
} from 'shyftlabs-dsl';
import { AdItemType, NativeCardInput, Product, StatusType } from 'types';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import Field from '@/components/field/field.component';
import { CALL_TO_ACTIONS_OPTIONS } from '@/common/picker-options';
import { CreativeFieldConfig, isAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { TrashIcon, GripVerticalIcon, ImagePlus, InfoIcon } from '@/lib/icons';
import { UnifiedCarouselCardInput, UnifiedCreativeFormInput } from '../../helpers/creative-form-type';
import styles from '../styles/creative-cards.module.scss';
import { useUnifiedCreativeTemplates } from '../../helpers/use-unified-creative-templates.hook';
import { UNIFIED_VIDEO_CREATIVE_HELPER } from '../../helpers/constants';
import PlacementMediaPicker from './placement-media-picker.component';

interface CreativeCardsProps {
  fieldConfig: CreativeFieldConfig;
  adType?: string;
}

const CreativeCards: React.FC<CreativeCardsProps> = ({ fieldConfig, adType }) => {
  const { touched, errors, values, setFieldValue, setFieldTouched, handleChange, handleBlur, submitCount } =
    useFormikContext<UnifiedCreativeFormInput>();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const isVideoAd = adType === AdItemType.Video;

  const { isLoading, templateList, handleSearch, handleScroll, hasMore } = useUnifiedCreativeTemplates({
    platformIds: [],
    size: 'NATIVE_FIXED',
    status: StatusType.Active,
  });

  const creativeService = useMemo(() => new UnifiedCreativeService(), []);

  // Product pagination state
  const [productFilters, setProductFilters] = useState({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [productList, setProductList] = useState<Array<Product>>([]);

  const {
    data: productsData,
    isLoading: isProductLoading,
    isValidating,
  } = useSWR({ key: 'product-list', ...productFilters }, payload =>
    creativeService.getAllUnifiedProducts({
      filters: payload.filters,
      page: payload.page,
      pageSize: payload.pageSize,
    }),
  );

  useEffect(() => {
    if (productsData) {
      const list = (productsData?.content as Product[]) ?? [];
      setProductList(prev => (productFilters.page === 1 ? list : unionBy(prev, list, 'id')));
    }
  }, [productsData, productFilters.page]);

  const handleProductSearch = (search?: string) => {
    setProductFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleProductScroll = () => {
    const hasNextPage = Number(productsData?.totalCount) > productList.length;
    if (hasNextPage) {
      setProductFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const hasMoreProducts = Number(productsData?.totalCount) > productList.length;

  // Determine card types
  const isCarouselMode = fieldConfig.showCarouselCards;
  const isNativeMode = fieldConfig.showNativeCard;
  const isMultiCardMode = isCarouselMode || isNativeMode;

  // Get appropriate cards based on ad type
  const getCards = () => {
    if (isCarouselMode) {
      return values.carouselCards && values.carouselCards.length > 0
        ? values.carouselCards
        : [
            {
              assetUrl: '',
              callToAction: '',
              clickUrl: '',
              description: '',
              destinationUrl: '',
              displayOrder: 0,
              headline: '',
            },
          ];
    }

    if (isNativeMode) {
      return values.nativeCards && values.nativeCards.length > 0
        ? values.nativeCards
        : [
            {
              templateId: '',
              templateName: '',
              assetUrl: '',
              headline: '',
              description: '',
              metadata: {},
            },
          ];
    }

    // For non-multi-card modes, return single card structure
    return [{}];
  };

  const cards = getCards();

  const addNewCard = () => {
    if (!isMultiCardMode) return;

    if (isCarouselMode) {
      const newCard: UnifiedCarouselCardInput = {
        assetUrl: '',
        callToAction: '',
        clickUrl: '',
        description: '',
        destinationUrl: '',
        displayOrder: cards.length,
        headline: '',
      };
      setFieldValue('carouselCards', [...cards, newCard]);
    } else if (isNativeMode) {
      const newCard: NativeCardInput = {
        templateId: '',
        templateName: '',
        assetUrl: '',
        headline: '',
        description: '',
        metadata: {},
        nativeTemplateVariables: [],
        placementId: '',
      };
      setFieldValue('nativeCards', [...(values.nativeCards || []), newCard]);
    }
  };

  const removeCard = (index: number) => {
    if (cards.length > 1) {
      const updatedCards = cards.filter((_, i) => i !== index);
      if (isCarouselMode) {
        setFieldValue('carouselCards', updatedCards);
      } else if (isNativeMode) {
        setFieldValue('nativeCards', updatedCards);
      }
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.currentTarget.outerHTML);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '0.5';
    }
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = '1';
    }
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newCards = [...cards];
    const draggedCard = newCards[draggedIndex];
    newCards.splice(draggedIndex, 1);
    const adjustedDropIndex = draggedIndex < dropIndex ? dropIndex - 1 : dropIndex;
    newCards.splice(adjustedDropIndex, 0, draggedCard);

    if (isCarouselMode) {
      setFieldValue('carouselCards', newCards);
    } else if (isNativeMode) {
      setFieldValue('nativeCards', newCards);
    }

    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Helper functions for field management
  const getFieldName = (index: number, fieldName: string, cardType?: string) => {
    if (isCarouselMode) {
      return `carouselCards[${index}].${fieldName}`;
    }

    if (isNativeMode) {
      return `nativeCards[${index}].${fieldName}`;
    }

    if (cardType) {
      return `${cardType}.${fieldName}`;
    }

    return fieldName;
  };

  const getFieldValue = (index: number, fieldName: string, cardType?: string) => {
    if (isCarouselMode) {
      return (values.carouselCards?.[index] as any)?.[fieldName] || '';
    }

    if (isNativeMode) {
      return (values.nativeCards?.[index] as any)?.[fieldName] || '';
    }

    if (cardType) {
      return (values as any)?.[cardType]?.[fieldName] || '';
    }

    return (values as any)?.[fieldName] || '';
  };

  const getFieldError = (index: number, fieldName: string, cardType?: string) => {
    if (isCarouselMode) {
      return (
        ((touched?.carouselCards as any)?.[index]?.[fieldName] || submitCount > 0) &&
        (errors.carouselCards as any)?.[index]?.[fieldName]
      );
    }

    if (isNativeMode) {
      return (
        ((touched?.nativeCards as any)?.[index]?.[fieldName] || submitCount > 0) &&
        (errors.nativeCards as any)?.[index]?.[fieldName]
      );
    }

    if (cardType) {
      return ((touched as any)?.[cardType]?.[fieldName] || submitCount > 0) && (errors as any)?.[cardType]?.[fieldName];
    }

    return ((touched as any)?.[fieldName] || submitCount > 0) && (errors as any)?.[fieldName];
  };

  // Template handling functions
  const handleTemplateChange = (selectedValue: string, index: number) => {
    const templateIdField = getFieldName(index, 'templateId');

    if (!selectedValue || selectedValue === '') {
      // Force validation when clearing to show error immediately
      setFieldValue(templateIdField, '', true).then(() => {
        setFieldTouched(templateIdField, true, true);
      });
      setFieldValue(getFieldName(index, 'templateName'), '');
      setFieldValue(getFieldName(index, 'assetUrl'), '');
      return;
    }

    const selectedTemplate = templateList.find(template => template.value === selectedValue);

    if (selectedTemplate) {
      // Set value and validate to clear any existing errors immediately
      setFieldValue(templateIdField, selectedValue, true);
      setFieldValue(getFieldName(index, 'templateName'), selectedTemplate.label);
    }
  };

  // Product handling functions
  const getProductOptions = () => {
    return productList.map(product => ({
      label: product.name,
      value: product.id,
      data: product,
    }));
  };

  const handleProductChange = (selectedValue: string, index: number) => {
    const productIdField = getFieldName(index, 'id', 'productCard');

    if (!selectedValue || selectedValue === '') {
      // Force validation when clearing to show error immediately
      setFieldValue(productIdField, '', true).then(() => {
        setFieldTouched(productIdField, true, true);
      });
      setFieldValue(getFieldName(index, 'name', 'productCard'), '');
      setFieldValue(getFieldName(index, 'price', 'productCard'), '');
      setFieldValue(getFieldName(index, 'reviews', 'productCard'), []);

      if (fieldConfig.showAssetUrl) {
        setFieldValue(getFieldName(index, 'assetUrl', fieldConfig.showProductCard ? 'productCard' : undefined), '');
      }
      return;
    }

    const selectedProduct = productList.find(product => product.id === selectedValue);

    if (selectedProduct) {
      // Set value and validate to clear any existing errors immediately
      setFieldValue(productIdField, selectedValue, true);
      setFieldValue(getFieldName(index, 'name', 'productCard'), selectedProduct.name);

      // Set price range as string
      const priceRange =
        selectedProduct.minPrice === selectedProduct.maxPrice
          ? `$${selectedProduct.minPrice}`
          : `$${selectedProduct.minPrice} - $${selectedProduct.maxPrice}`;
      setFieldValue(getFieldName(index, 'price', 'productCard'), priceRange);

      // Set rating as reviews (convert number to string)
      setFieldValue(getFieldName(index, 'reviews', 'productCard'), [selectedProduct?.rating]);

      // Optionally set the thumbnail as asset URL if needed
      if (selectedProduct.thumbnail && fieldConfig.showAssetUrl) {
        setFieldValue(
          getFieldName(index, 'assetUrl', fieldConfig.showProductCard ? 'productCard' : undefined),
          selectedProduct.thumbnail,
        );
      }
    }
  };

  const renderSingleCreativeCard = (index: number = 0) => {
    return (
      <div className={styles.creative_card}>
        <div className={styles.card_header}>
          <div className={styles.card_title}>
            <Typography variant="body-semibold">{fieldConfig.cardTitle}</Typography>
          </div>
        </div>
        <div className={isAdType(adType, AdItemType.Display) ? styles.display_card_fields : styles.card_fields}>
          {fieldConfig.showProductCard && (
            <>
              <Field label="Product" fullWidth required errorMessage={getFieldError(index, 'id', 'productCard')}>
                <CarterSelect
                  placeholder="Search and select a product"
                  width="100%"
                  options={getProductOptions()}
                  isLoading={isProductLoading || isValidating}
                  hasMore={hasMoreProducts}
                  onSearch={handleProductSearch}
                  onLoadMore={handleProductScroll}
                  value={getFieldValue(index, 'id', 'productCard')}
                  fallbackLabel={getFieldValue(index, 'name', 'productCard')}
                  trimLabelLength={50}
                  onChange={({ target }) => handleProductChange(target.value, index)}
                />
              </Field>
            </>
          )}

          {fieldConfig.showHeadline && (
            <Field
              label="Headline"
              fullWidth
              required
              errorMessage={getFieldError(index, 'headline', fieldConfig.showProductCard ? 'productCard' : undefined)}
            >
              <CarterInput
                id={getFieldName(index, 'headline', fieldConfig.showProductCard ? 'productCard' : undefined)}
                name={getFieldName(index, 'headline', fieldConfig.showProductCard ? 'productCard' : undefined)}
                value={getFieldValue(index, 'headline', fieldConfig.showProductCard ? 'productCard' : undefined)}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Write short headline"
              />
            </Field>
          )}

          {/* Common Description Field */}
          {fieldConfig.showDescription && (
            <Field
              label="Description"
              fullWidth
              required
              errorMessage={getFieldError(
                index,
                'description',
                fieldConfig.showProductCard ? 'productCard' : undefined,
              )}
            >
              <CarterTextArea
                id={getFieldName(index, 'description', fieldConfig.showProductCard ? 'productCard' : undefined)}
                name={getFieldName(index, 'description', fieldConfig.showProductCard ? 'productCard' : undefined)}
                value={getFieldValue(index, 'description', fieldConfig.showProductCard ? 'productCard' : undefined)}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Write description..."
                rows={4}
              />
            </Field>
          )}

          {fieldConfig.showCallToAction && (
            <Field label="Call to Action" fullWidth required errorMessage={getFieldError(index, 'callToAction')}>
              <CarterRadioGroup
                options={CALL_TO_ACTIONS_OPTIONS}
                radioFirst
                value={getFieldValue(index, 'callToAction')}
                onValueChange={newValue => setFieldValue(getFieldName(index, 'callToAction'), newValue)}
              />
            </Field>
          )}

          {fieldConfig.showPrice && (
            <Field label="Price" fullWidth required errorMessage={getFieldError(index, 'price', 'productCard')}>
              <CarterInput
                id="productCard.price"
                name="productCard.price"
                value={getFieldValue(index, 'price', 'productCard')}
                readOnly={!!getFieldValue(index, 'id', 'productCard')}
                onChange={value => setFieldValue('productCard.price', value)}
                placeholder={
                  getFieldValue(index, 'id', 'productCard') ? 'Auto-filled from selected product' : 'Enter price'
                }
              />
            </Field>
          )}

          {fieldConfig.showReviews && (
            <Field label="Rating" fullWidth errorMessage={getFieldError(index, 'reviews', 'productCard')}>
              <CarterInput
                id="productCard.reviews"
                name="productCard.reviews"
                value={getFieldValue(index, 'reviews', 'productCard')}
                readOnly={!!getFieldValue(index, 'id', 'productCard')}
                onChange={e => setFieldValue('productCard.reviews', e.target.value)}
                placeholder={
                  getFieldValue(index, 'id', 'productCard')
                    ? 'Auto-filled rating from selected product'
                    : 'Enter rating'
                }
              />
            </Field>
          )}

          {/* Asset URL Field */}
          {fieldConfig.showAssetUrl && !isAdType(adType, AdItemType.Display) && (
            <Field
              label="Creative Asset"
              required
              errorMessage={getFieldError(index, 'assetUrl', fieldConfig.showProductCard ? 'productCard' : undefined)}
              RightComponent={() =>
                isVideoAd ? (
                  <Tooltip
                    title={
                      <>
                        <Typography>
                          <strong> Max Video File Size:</strong> {UNIFIED_VIDEO_CREATIVE_HELPER.SUPPORTED_SIZE / 1024}{' '}
                          MB
                        </Typography>
                        <Typography>
                          <strong>Supported Formats: </strong>
                          {UNIFIED_VIDEO_CREATIVE_HELPER.SUPPORTED_FORMAT.map(item => item.substring(1)).join(', ')}
                        </Typography>
                      </>
                    }
                  >
                    <InfoIcon size={18} color={carterColors['text-800']} />
                  </Tooltip>
                ) : null
              }
            >
              <PlacementMediaPicker
                contentUrl={getFieldValue(index, 'assetUrl', fieldConfig.showProductCard ? 'productCard' : undefined)}
                onMediaSelect={mediaUrl => {
                  const fieldName = getFieldName(
                    index,
                    'assetUrl',
                    fieldConfig.showProductCard ? 'productCard' : undefined,
                  );
                  // Force validation to show/hide errors immediately
                  setFieldValue(fieldName, mediaUrl, true).then(() => {
                    if (!mediaUrl) {
                      setFieldTouched(fieldName, true, true);
                    }
                  });
                }}
                mediaType={fieldConfig.mediaType}
              />
            </Field>
          )}

          {/* URL Fields (Video/Display only) */}
          {fieldConfig.showClickUrl && (
            <Field
              label="Click URL"
              fullWidth
              errorMessage={getFieldError(index, 'clickUrl')}
              moreInfo="Enter the URL where users will land after clicking the ad."
            >
              <CarterInput
                id={getFieldName(index, 'clickUrl')}
                name={getFieldName(index, 'clickUrl')}
                value={getFieldValue(index, 'clickUrl')}
                onChange={handleChange}
                placeholder="Enter click URL"
              />
            </Field>
          )}

          {fieldConfig.showTrackingUrl && (
            <Field
              label="Tracking URL"
              fullWidth
              errorMessage={getFieldError(index, 'trackingUrl')}
              moreInfo="Add tracking parameters for campaign analytics."
            >
              <CarterInput
                id={getFieldName(index, 'trackingUrl')}
                name={getFieldName(index, 'trackingUrl')}
                value={getFieldValue(index, 'trackingUrl')}
                onChange={handleChange}
                placeholder="Enter tracking URL"
              />
            </Field>
          )}

          {fieldConfig.showDestinationUrl && (
            <Field
              label="Landing Page URL"
              fullWidth
              required
              errorMessage={getFieldError(index, 'destinationUrl')}
              moreInfo="Specify the final destination URL for users after click."
            >
              <CarterInput
                id={getFieldName(index, 'destinationUrl')}
                name={getFieldName(index, 'destinationUrl')}
                value={getFieldValue(index, 'destinationUrl')}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Redirect user to this link"
              />
            </Field>
          )}

          {fieldConfig.showConversionEventType && (
            <Field
              label="Conversion Event Type"
              fullWidth
              required
              errorMessage={getFieldError(index, 'conversionEventType')}
              moreInfo="Select conversion goal (eg Purchase, Sign-Up, Lead)."
            >
              <CarterRadioGroup
                options={[{ label: 'Purchase', value: 'Purchase' }]}
                radioFirst
                value={getFieldValue(index, 'conversionEventType')}
                onValueChange={newValue => setFieldValue(getFieldName(index, 'conversionEventType'), newValue)}
              />
            </Field>
          )}
        </div>
      </div>
    );
  };

  const renderMultiCards = () => {
    const cardType = isCarouselMode ? 'Carousel' : 'Native';
    const maxCards = isCarouselMode ? 11 : 10; // Allow up to 10 native cards

    return (
      <>
        {/* Call to Action for Native Cards (outer section) */}
        {isNativeMode && fieldConfig.showCallToAction && (
          <div className={styles.call_to_action_field}>
            <Field label="Call to Action" fullWidth required errorMessage={getFieldError(0, 'callToAction')}>
              <CarterRadioGroup
                options={CALL_TO_ACTIONS_OPTIONS}
                radioFirst
                value={values.callToAction}
                onValueChange={newValue => setFieldValue('callToAction', newValue)}
              />
            </Field>
          </div>
        )}

        {cards?.map((_, index) => (
          <div
            key={`${cardType.toLowerCase()}-card-${index}`}
            className={`${styles.creative_card} ${dragOverIndex === index ? styles.drag_over : ''} ${
              draggedIndex === index ? styles.dragging : ''
            }`}
            draggable
            onDragStart={e => handleDragStart(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={e => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={e => handleDrop(e, index)}
          >
            <div className={styles.card_header}>
              <div className={styles.card_title}>
                <GripVerticalIcon className="grid-icon" height={20} width={20} style={{ cursor: 'grab' }} />
                <Typography variant="body-semibold">
                  {cardType} Card {index + 1}
                </Typography>
              </div>
              {cards?.length > 1 && (
                <TrashIcon
                  size={16}
                  className="remove-btn"
                  color={carterColors['red-700']}
                  onClick={() => removeCard(index)}
                  style={{ cursor: 'pointer' }}
                />
              )}
            </div>
            <div className={styles.card_fields}>
              {/* Native Card Template Field */}
              {isNativeMode && (
                <>
                  <Field label="Template" fullWidth required errorMessage={getFieldError(index, 'templateId')}>
                    <CarterSelect
                      options={templateList}
                      width="100%"
                      isLoading={isLoading}
                      hasMore={hasMore}
                      onSearch={handleSearch}
                      onLoadMore={handleScroll}
                      value={getFieldValue(index, 'templateId')}
                      fallbackLabel={getFieldValue(index, 'templateName')}
                      trimLabelLength={30}
                      onChange={({ target }) => handleTemplateChange(target.value, index)}
                    />
                  </Field>
                </>
              )}

              {/* Common Fields for both Carousel and Native */}
              <Field label="Headline" fullWidth required errorMessage={getFieldError(index, 'headline')}>
                <CarterInput
                  id={getFieldName(index, 'headline')}
                  name={getFieldName(index, 'headline')}
                  value={getFieldValue(index, 'headline')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Write short headline"
                />
              </Field>

              <Field label="Description" fullWidth required errorMessage={getFieldError(index, 'description')}>
                <CarterTextArea
                  id={getFieldName(index, 'description')}
                  name={getFieldName(index, 'description')}
                  value={getFieldValue(index, 'description')}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Write description..."
                  rows={4}
                />
              </Field>

              {/* Call to Action (Carousel only) */}
              {isCarouselMode && (
                <Field label="Call to Action" fullWidth required errorMessage={getFieldError(index, 'callToAction')}>
                  <CarterRadioGroup
                    options={CALL_TO_ACTIONS_OPTIONS}
                    radioFirst
                    value={getFieldValue(index, 'callToAction')}
                    onValueChange={newValue => setFieldValue(getFieldName(index, 'callToAction'), newValue)}
                  />
                </Field>
              )}

              {/* Asset URL */}
              <Field label="Creative Asset" required errorMessage={getFieldError(index, 'assetUrl')}>
                <PlacementMediaPicker
                  contentUrl={getFieldValue(index, 'assetUrl') || getFieldValue(index, 'imageUrl')}
                  onMediaSelect={mediaUrl => {
                    const fieldName = getFieldName(index, 'assetUrl');
                    // Force validation to show/hide errors immediately
                    setFieldValue(fieldName, mediaUrl, true).then(() => {
                      if (!mediaUrl) {
                        setFieldTouched(fieldName, true, true);
                      }
                    });
                    // For backward compatibility with carousel
                    if (isCarouselMode) {
                      setFieldValue(getFieldName(index, 'imageUrl'), mediaUrl);
                    }
                  }}
                  mediaType={fieldConfig.mediaType}
                />
              </Field>

              {/* Carousel specific fields */}
              {isCarouselMode && (
                <>
                  <Field
                    label="Landing Page URL"
                    fullWidth
                    required
                    errorMessage={getFieldError(index, 'destinationUrl')}
                    moreInfo="Specify the final destination URL for users after click."
                  >
                    <CarterInput
                      id={getFieldName(index, 'destinationUrl')}
                      name={getFieldName(index, 'destinationUrl')}
                      value={getFieldValue(index, 'destinationUrl')}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Redirect user to this link"
                    />
                  </Field>

                  {/* Optional click URL for carousel */}
                  {fieldConfig.showClickUrl && (
                    <Field
                      label="Click URL"
                      fullWidth
                      errorMessage={getFieldError(index, 'clickUrl')}
                      moreInfo="Enter the URL where users will land after clicking the ad."
                    >
                      <CarterInput
                        id={getFieldName(index, 'clickUrl')}
                        name={getFieldName(index, 'clickUrl')}
                        value={getFieldValue(index, 'clickUrl')}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Enter click URL (optional)"
                      />
                    </Field>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {cards.length < maxCards && (
          <Button
            variant="secondary"
            size="medium"
            onClick={addNewCard}
            icon={<ImagePlus />}
            className={styles.add_creative_btn}
            iconPosition="left"
            label={`Add ${cardType} Card`}
          />
        )}
      </>
    );
  };

  // Don't render anything if no relevant fields should be shown
  if (
    !isMultiCardMode &&
    !fieldConfig.showProductCard &&
    !fieldConfig.showHeadline &&
    !fieldConfig.showDescription &&
    !fieldConfig.showAssetUrl &&
    !fieldConfig.showCallToAction &&
    !fieldConfig.showClickUrl &&
    !fieldConfig.showTrackingUrl &&
    !fieldConfig.showDestinationUrl
  ) {
    return null;
  }
  return <div className={styles.cards_list}>{isMultiCardMode ? renderMultiCards() : renderSingleCreativeCard()}</div>;
};

export default CreativeCards;
