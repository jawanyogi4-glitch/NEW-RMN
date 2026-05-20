import { useFormikContext } from 'formik';
import { carterColors, Typography } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { Landmark, MapPin } from '@/lib/icons';
import { GeolocationTargetingForm } from '@/components/geolocation-map';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';

interface IUnifiedAdItemGeographicForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}

const UnifiedAdItemGeographicForm: React.FC<IUnifiedAdItemGeographicForm> = ({ handleRemoveTargeting }) => {
  const { values, initialValues, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();

  const { isViewMode } = useAdItemFormStatus();
  const isGeographicSelected = Number(values.geographies?.length) > 0;

  return (
    <FormCardLayout
      headerProps={{
        icon: isGeographicSelected ? <MapPin /> : <Landmark />,
        title: 'Select Geography',
        iconVariant: isGeographicSelected ? 'success' : 'info',
        subTitle: isGeographicSelected ? (
          <Typography color={carterColors['green-500']}>{`${values.geographies?.length} Location(s) Added`}</Typography>
        ) : (
          'Select Location you want your campaign to target'
        ),
      }}
      collapseProps={{
        onDismiss: () => handleRemoveTargeting('geographies'),
        showAddRemoveActions: true,
        isActive: isGeographicSelected,
        defaultExpanded: Number(initialValues.geographies?.length) > 0,
      }}
    >
      <GeolocationTargetingForm
        selectedLocations={
          values.geographies?.map(geo => ({
            id: geo.id || `${geo.country}-${geo.state}-${geo.city}`,
            lat: geo.lat || 0,
            lng: geo.lng || 0,
            country: geo.country,
            state: geo.state,
            city: geo.city,
            rangeInKms: geo.rangeInKms,
            geometryData: geo.geometryData,
          })) || []
        }
        onLocationSelect={location => {
          const newGeography = {
            id: location.id,
            lat: location.lat,
            lng: location.lng,
            country: location.country,
            state: location.state,
            city: location.city,
            rangeInKms: location.rangeInKms,
            geometryData: location.geometryData,
          };
          setFieldValue('geographies', [...(values.geographies || []), newGeography]);
        }}
        onLocationRemove={locationId => {
          const updatedGeographies =
            values.geographies?.filter(geo => (geo.id || `${geo.country}-${geo.state}-${geo.city}`) !== locationId) ||
            [];
          setFieldValue('geographies', updatedGeographies);
        }}
        onLocationUpdate={location => {
          const updatedGeographies =
            values.geographies?.map(geo =>
              (geo.id || `${geo.country}-${geo.state}-${geo.city}`) === location.id
                ? {
                    ...geo,
                    id: location.id,
                    lat: location.lat,
                    lng: location.lng,
                    country: location.country,
                    state: location.state,
                    city: location.city,
                    rangeInKms: location.rangeInKms,
                    geometryData: location.geometryData,
                  }
                : geo,
            ) || [];
          setFieldValue('geographies', updatedGeographies);
        }}
        height="500px"
        isReadOnly={isViewMode}
      />
    </FormCardLayout>
  );
};

export default UnifiedAdItemGeographicForm;
