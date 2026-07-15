'use client';

import React, { useMemo } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { EditableTypedTranslation } from 'types';
import { GeolocationTargetingForm } from '@/components/geolocation-map';
import { formatFieldLabel } from '@/modules/social-campaign-forms/helpers/dsp-translation-field.helper';
import {
  fromLocationData,
  getOffsiteGeolocationId,
  OffsiteGeolocationFormValue,
  toLocationDataList,
  toOffsiteGeolocationFormValues,
} from './offsite-ad-item-geolocation.helper';
import styles from './offsite-ad-item-geolocation.module.scss';

interface OffsiteAdItemGeoLocationProps {
  field: EditableTypedTranslation;
  value: unknown;
  onChange: (value: OffsiteGeolocationFormValue[]) => void;
  errorMessage?: string;
}

const OffsiteAdItemGeoLocation: React.FC<OffsiteAdItemGeoLocationProps> = ({
  field,
  value,
  onChange,
  errorMessage,
}) => {
  const geolocations = useMemo(() => toOffsiteGeolocationFormValues(value), [value]);
  const selectedLocations = useMemo(() => toLocationDataList(geolocations), [geolocations]);
  return (
    <div className={styles.container}>
      <div className={styles.section_title}>
        <Typography variant="body-regular" color={carterColors['text-800']}>
          {formatFieldLabel(field.key)}
        </Typography>
      </div>

      <GeolocationTargetingForm
        selectedLocations={selectedLocations}
        isReadOnly={!field.isEditable}
        onLocationSelect={location => {
          onChange([...geolocations, fromLocationData(location)]);
        }}
        onLocationRemove={locationId => {
          onChange(geolocations.filter(geo => getOffsiteGeolocationId(geo) !== locationId));
        }}
        onLocationUpdate={location => {
          onChange(
            geolocations.map(geo => (getOffsiteGeolocationId(geo) === location.id ? fromLocationData(location) : geo)),
          );
        }}
        height="500px"
      />

      {errorMessage && (
        <div className={styles.error_message}>
          <Typography variant="caption-regular" color={carterColors['red-500']}>
            {errorMessage}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default OffsiteAdItemGeoLocation;
