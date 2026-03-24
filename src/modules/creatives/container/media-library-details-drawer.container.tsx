import useSWR from 'swr';
import { useMemo, useState } from 'react';
import Image from 'next/image';
import { MediaCatalog, MediaCatalogSizeType } from 'types';
import { Button, carterColors } from 'shyftlabs-dsl';
import { Drawer, Skeleton } from '@/lib/material-ui';
import MediaLibraryService from '@/services/bulk/media-library/media-library.service';
import { CloseIcon, CopyIcon, PencilIcon, TrashIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import FieldItem from '@/components/field-item/field-item.component';
import { showAlert, showDialog } from '@/redux/actions';
import { DATE_FORMAT } from '@/common/constants';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import logger from '@/common/logger';
import { toTitleCase } from '@/common/helpers';
import styles from '../styles/media-library-details.module.scss';
import MediaLibraryEditDrawerContainer from './media-library-edit-drawer.container';

interface IMediaLibraryDetailsDrawerContainer {
  mediaCatalogId: string;
  getAllMediaCatalog: () => void;
  handleDrawerClose: () => void;
}

const MediaLibraryDetailsDrawerContainer: React.FC<IMediaLibraryDetailsDrawerContainer> = props => {
  const { mediaCatalogId, getAllMediaCatalog, handleDrawerClose } = props;
  const [isEditPopup, setIsEditPopup] = useState<boolean>(false);
  const mediaLibraryService = useMemo(() => new MediaLibraryService(), []);
  const { data, isLoading, isValidating } = useSWR(
    mediaCatalogId ? { key: 'media-catalog-for-preview-drawer', mediaCatalogId } : null,
    payload => mediaLibraryService.getMediaCatalogById({ id: payload.mediaCatalogId }, { silent: true }),
  );

  const mediaCatalog = (data?.mediaCatalogById as MediaCatalog) ?? {};

  const onSuspendClick = () => {
    showDialog({
      title: 'Delete Media File ?',
      description: `This action will delete ${mediaCatalog.name}.`,
      variant: 'danger',
      confirmButtonProps: {
        label: 'Yes, Delete',
        onClick: () =>
          mediaLibraryService
            .deleteMediaCatalog({ id: mediaCatalog.id ?? '' })
            .then(() => {
              getAllMediaCatalog();
              handleDrawerClose();
            })
            .catch(err => {
              logger.error(err);
            }),
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <PageHeader
          title={mediaCatalog.name ?? 'Preview'}
          ActionComponent={() => <CloseIcon cursor="pointer" onClick={handleDrawerClose} />}
        />
      </div>
      <div className={styles.body_container}>
        {isLoading || isValidating ? (
          <Skeleton height={200} variant="rectangular" />
        ) : (
          <>
            <div className={styles.preview_container}>
              {mediaCatalog?.sizeType === MediaCatalogSizeType.Image ? (
                <div className={styles.content_wrapper}>
                  <Image
                    src={mediaCatalog?.contentUrl ?? ''}
                    width={0}
                    height={0}
                    alt="Preview"
                    sizes="(max-width: 768px) 100vw"
                  />
                </div>
              ) : (
                <video width="100%" height="267" preload="auto" controls autoPlay loop>
                  <source src={mediaCatalog?.contentUrl ?? ''} type="video/mp4" />
                </video>
              )}
            </div>
            <div className={styles.actions}>
              <Button
                variant="danger"
                size="small"
                label="Delete"
                className={styles.delete_icon}
                iconPosition="left"
                icon={<TrashIcon color={carterColors['red-700']} />}
                onClick={() => onSuspendClick()}
              />
              <Button
                variant="secondary"
                size="small"
                label="Edit"
                iconPosition="left"
                icon={<PencilIcon color={carterColors['brand-600']} />}
                onClick={() => setIsEditPopup(true)}
              />
            </div>

            <div className={styles.card_layout}>
              <FieldItem label="Name" value={mediaCatalog.name ?? ''} />
              <div className={styles.link_wrap}>
                <FieldItem label="Link" value={mediaCatalog.contentUrl ?? ''} />
                <CopyIcon
                  size={30}
                  className={styles.copy_icon}
                  onClick={e => {
                    e.preventDefault();
                    navigator.clipboard.writeText(mediaCatalog.contentUrl ?? '');
                    showAlert({ title: 'Copied data to clipboard', variant: 'info' });
                  }}
                />
              </div>
              <div className={styles.grid_layout}>
                <FieldItem label="Type" value={toTitleCase(mediaCatalog.sizeType ?? '')} />
                <FieldItem label="Dimension" value={mediaCatalog.dimension ? `${mediaCatalog.dimension} px` : ''} />
                <FieldItem
                  label="Updated on"
                  value={
                    mediaCatalog.updatedAt ? (
                      <DateTime
                        hideTime
                        date={mediaCatalog.updatedAt}
                        dateStyle={{
                          variant: 'body-large-medium',
                          color: carterColors['text-900'],
                        }}
                        dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                      />
                    ) : (
                      ''
                    )
                  }
                />
                <FieldItem label="Uploaded by" value={mediaCatalog.ownerName ?? ''} />
              </div>
            </div>
          </>
        )}
      </div>
      <Drawer anchor="right" onClose={() => setIsEditPopup(false)} open={isEditPopup}>
        <MediaLibraryEditDrawerContainer
          mediaCatalogId={mediaCatalogId as string}
          getAllMediaCatalog={() => getAllMediaCatalog()}
          handleDrawerClose={() => handleDrawerClose()}
        />
      </Drawer>
    </div>
  );
};

export default MediaLibraryDetailsDrawerContainer;
