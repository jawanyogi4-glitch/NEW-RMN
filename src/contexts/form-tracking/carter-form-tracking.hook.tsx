import { useEffect, useCallback } from 'react';
import { CarterFormTrackingEvent } from '@/lib/carter-events/events';
import CarterAnalyticsService from '@/services/analytics/carter-analytics.service';

export default function useCarterFormTracking(events?: CarterFormTrackingEvent) {
  const trackFormEvent = useCallback((eventType: string, formData: any) => {
    CarterAnalyticsService.trackEvent(eventType, {
      form_name: formData.formName || 'unknown',
      field_name: formData.fieldName || 'unknown',
      field_value: formData.fieldValue,
      form_id: formData.formId,
      page_url: window.location.pathname,
    });
  }, []);

  useEffect(() => {
    const defaultEvents = events || [
      CarterFormTrackingEvent.CHANGE_FORM,
      CarterFormTrackingEvent.FOCUS_FORM,
      CarterFormTrackingEvent.SUBMIT_FORM,
    ];
    // can use in future if want to track change and focus events
    // const handleFormChange = (event: Event) => {
    //   const target = event.target as HTMLInputElement;
    //   if (defaultEvents.includes(CarterFormTrackingEvent.CHANGE_FORM)) {
    //     trackFormEvent(CarterFormTrackingEvent.CHANGE_FORM, {
    //       formName: target.form?.name,
    //       fieldName: target.name,
    //       fieldValue: target.value,
    //       formId: target.form?.id,
    //     });
    //   }
    // };
    // const handleFormFocus = (event: Event) => {
    //   const target = event.target as HTMLInputElement;
    //   if (defaultEvents.includes(CarterFormTrackingEvent.FOCUS_FORM)) {
    //     trackFormEvent(CarterFormTrackingEvent.FOCUS_FORM, {
    //       formName: target.form?.name,
    //       fieldName: target.name,
    //       fieldValue: target.value,
    //       formId: target.form?.id,
    //     });
    //   }
    // };
    const handleFormSubmit = (event: Event) => {
      const target = event.target as HTMLFormElement;
      if (defaultEvents.includes(CarterFormTrackingEvent.SUBMIT_FORM)) {
        trackFormEvent(CarterFormTrackingEvent.SUBMIT_FORM, {
          formName: target.name,
          formId: target.id,
        });
      }
    };
    // Add event listeners
    // document.addEventListener('change', handleFormChange);
    // document.addEventListener('focus', handleFormFocus, true);
    document.addEventListener('submit', handleFormSubmit);
    return () => {
      // document.removeEventListener('change', handleFormChange);
      // document.removeEventListener('focus', handleFormFocus, true);
      document.removeEventListener('submit', handleFormSubmit);
    };
  }, [events, trackFormEvent]);
}
