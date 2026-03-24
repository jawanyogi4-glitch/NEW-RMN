import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Button, CarterInput, CarterSelect } from 'shyftlabs-dsl';
import { useFormik } from 'formik';
import { UpdateMediaCatalogNameByIdMutationVariables } from 'types';
import Field from '@/components/field/field.component';
import PageHeader from '@/components/page-header/page-header.component';
import { CloseIcon } from '@/lib/icons';
import MediaLibraryService from '@/services/bulk/media-library/media-library.service';
import logger from '@/common/logger';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import { mediaLibrarySchema } from '@/common/schemas/media-library.yup';
import styles from '../styles/media-library-edit.module.scss';

interface IMediaLibraryEditDrawerContainer {
  mediaCatalogId: string;
  getAllMediaCatalog: () => void;
  handleDrawerClose: () => void;
}

const MediaLibraryEditDrawerContainer: React.FC<IMediaLibraryEditDrawerContainer> = props => {
  const { mediaCatalogId, getAllMediaCatalog, handleDrawerClose } = props;
  const mediaLibraryService = useMemo(() => new MediaLibraryService(), []);
  const { isLoading, advertiserList, handleScroll, handleSearch, totalCount } = useAdvertiserForDropdown();
  const [initialValues, setInitialValues] = useState<UpdateMediaCatalogNameByIdMutationVariables>({
    id: '',
    name: '',
    // advertiserId: '', need when enable adbvertiser edit field
  });

  useSWR(
    mediaCatalogId ? { key: 'media-catalog-for-preview-drawer', mediaCatalogId, setInitialValues } : null,
    payload => mediaLibraryService.getMediaCatalogById({ id: payload.mediaCatalogId }),
    {
      onSuccess: response => {
        setInitialValues(prev => ({
          ...prev,
          id: response.mediaCatalogById?.id as string,
          name: response.mediaCatalogById?.name as string,
          advertiserId: response.mediaCatalogById?.advertiserId,
        }));
      },
    },
  );

  const onSubmit = (values: UpdateMediaCatalogNameByIdMutationVariables) => {
    mediaLibraryService
      .updateMediaCatalogName(values)
      .then(() => {
        getAllMediaCatalog();
        handleDrawerClose();
      })
      .catch(err => {
        logger.error(err);
      });
  };

  const { values, errors, touched, setFieldValue, handleChange, handleSubmit } = useFormik<any>({
    initialValues,
    enableReinitialize: true,
    validationSchema: mediaLibrarySchema,
    onSubmit,
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <PageHeader
          title="Edit Asset Details"
          ActionComponent={() => <CloseIcon cursor="pointer" onClick={handleDrawerClose} />}
        />
      </div>
      <form className={styles.body_container} onSubmit={handleSubmit}>
        <div className={styles.card_layout}>
          <Field label="Asset display name" required errorMessage={touched.name && errors.name}>
            <CarterInput
              name="name"
              value={values.name}
              placeholder="Enter an asset name"
              onChange={handleChange}
              data-testid="creative-name-input"
            />
          </Field>
          <Field label="Select Advertiser" required errorMessage={errors.advertiserId} fullWidth>
            <CarterSelect
              value={values.advertiserId}
              isLoading={isLoading}
              options={advertiserList}
              width="100%"
              onLoadMore={handleScroll}
              onSearch={(text: string) => {
                handleSearch(text);
                setFieldValue('advertiserId', '');
              }}
              disabled
              onChange={({ target }) => setFieldValue('advertiserId', target.value)}
              hasMore={totalCount > advertiserList.length}
              placeholder="Select an Advertiser from the list"
              fallbackLabel={values.advertiserName}
              trimLabelLength={90}
              maxLength="256"
            />
          </Field>
          <div className={styles.actions}>
            <Button label="Submit" variant="primary" type="submit" />
          </div>
        </div>
      </form>
    </div>
  );
};

export default MediaLibraryEditDrawerContainer;
