import React, { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';

interface CampusMapProps {
  lat: number;
  lng: number;
  instituteName: string;
  address: string;
}

const CampusMarker: React.FC<CampusMapProps> = ({ lat, lng, instituteName, address }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={instituteName}
      >
        <Pin background="#D4AF37" borderColor="#111217" glyphColor="#111217" scale={1.15} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-neutral-900">
            <p className="font-semibold text-sm leading-snug">{instituteName}</p>
            <p className="text-xs text-neutral-600 mt-1">{address}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const CampusMap: React.FC<CampusMapProps> = ({ lat, lng, instituteName, address }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const center = { lat: Number(lat) || 29.1806, lng: Number(lng) || 72.4264 };

  if (!apiKey) {
    return (
      <div className="h-[360px] w-full rounded-2xl glass-card-gold flex flex-col items-center justify-center p-6 text-center">
        <MapPin className="w-8 h-8 text-[#B58218] dark:text-[#E5C158] mb-3" />
        <p className="font-medium text-[#181613] dark:text-[#F6F4EE]">{instituteName}</p>
        <p className="text-sm text-[#5C564D] dark:text-[#A8A399] mt-1 max-w-md">{address}</p>
        <p className="text-xs font-mono-num text-[#8F620C] dark:text-[#F5DA81] mt-3">
          {center.lat.toFixed(4)}° N, {center.lng.toFixed(4)}° E
        </p>
      </div>
    );
  }

  return (
    <div className="h-[360px] w-full rounded-2xl overflow-hidden border border-[#B58218]/30 dark:border-[#E5C158]/25 bg-white dark:bg-[#111217]">
      <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="PK">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={center}
          defaultZoom={15}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <CampusMarker lat={center.lat} lng={center.lng} instituteName={instituteName} address={address} />
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
