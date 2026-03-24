'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { logger } from '@sentry/nextjs';
import { LocationData } from './geolocation-targeting-form.component';

// Dynamically import the map component with no SSR
const EnhancedGeolocationMap = dynamic(() => import('./enhanced-geolocation-map'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '500px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      Loading map...
    </div>
  ),
});

interface LeafletClientWrapperProps {
  selectedLocations: LocationData[];
  onLocationSelect?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  height?: string;
  isReadOnly?: boolean;
}

const LeafletClientWrapper: React.FC<LeafletClientWrapperProps> = props => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Load Leaflet CSS and dependencies only on client side
    const loadLeafletAssets = async () => {
      if (typeof window !== 'undefined') {
        // Check if CSS is already loaded
        const existingCSS = document.querySelector('link[href*="leaflet.css"]');
        if (!existingCSS) {
          // Load CSS
          const leafletCSS = document.createElement('link');
          leafletCSS.rel = 'stylesheet';
          leafletCSS.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          leafletCSS.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
          leafletCSS.crossOrigin = '';
          document.head.appendChild(leafletCSS);

          const compatibilityCSS = document.createElement('link');
          compatibilityCSS.rel = 'stylesheet';
          compatibilityCSS.href =
            'https://unpkg.com/leaflet-defaulticon-compatibility@0.1.1/dist/leaflet-defaulticon-compatibility.webpack.css';
          document.head.appendChild(compatibilityCSS);

          // Wait for CSS to load
          leafletCSS.onload = async () => {
            try {
              await import('leaflet-defaulticon-compatibility');
              // Add a small delay to ensure CSS is applied
              setTimeout(() => setIsClient(true), 100);
            } catch (error) {
              logger.warn('Failed to load leaflet-defaulticon-compatibility:', { error });
              setIsClient(true);
            }
          };

          leafletCSS.onerror = () => {
            logger.warn('Failed to load Leaflet CSS');
            setIsClient(true);
          };
        } else {
          // CSS already loaded
          try {
            await import('leaflet-defaulticon-compatibility');
          } catch (error) {
            logger.warn('Failed to load leaflet-defaulticon-compatibility:', { error });
          }
          setIsClient(true);
        }
      }
    };

    loadLeafletAssets();
  }, []);

  if (!isClient) {
    return (
      <div style={{ height: '500px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading map...
      </div>
    );
  }

  return <EnhancedGeolocationMap {...props} />;
};

export default LeafletClientWrapper;
