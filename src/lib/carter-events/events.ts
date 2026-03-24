export enum CARTER_ANALYTICS_EVENTS {
  CAMPAIGNS_CREATE = 'campaign_created',
  CAMPAIGNS_UPDATE = 'campaign_updated',
  CAMPAIGNS_RESET = 'campaign_discarded',
  CAMPAIGNS_AD_ITEM_CREATE = 'ad_item_created',
  CAMPAIGNS_AD_ITEM_UPDATE = 'ad_item_updated',
  CAMPAIGNS_AD_ITEM_RESET = 'ad_item_discarded',
  CAMPAIGNS_CREATIVE_CREATE = 'creative_created',
  CAMPAIGNS_CREATIVE_UPDATE = 'creative_updated',
  CAMPAIGNS_CREATIVE_RESET = 'creative_discarded',
  CHANGE_ACTIVE_REQUESTS_APPROVAL = 'change_request_approved',
}

export enum CarterFormTrackingEvent {
  CHANGE_FORM = 'form_field_change',
  FOCUS_FORM = 'form_field_focus',
  SUBMIT_FORM = 'form_submit',
}
