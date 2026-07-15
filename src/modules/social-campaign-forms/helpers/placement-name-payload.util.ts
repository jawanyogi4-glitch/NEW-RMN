import { UnifiedPlacementAssetInput } from 'types';

/** Non-empty `placementName` for form rows and create/update creative mutation payloads. */
export function placementNameFieldsForApi(placement: {
  placementName?: string | null;
}): Pick<UnifiedPlacementAssetInput, 'placementName'> {
  const name = placement.placementName?.trim();
  return name ? { placementName: name } : {};
}
