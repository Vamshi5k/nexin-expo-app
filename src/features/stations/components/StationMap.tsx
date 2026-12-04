import type { RefObject } from 'react';
import { Platform, StyleSheet, useWindowDimensions } from 'react-native';

import MapView, { PROVIDER_GOOGLE, type EdgePadding, type MapPressEvent } from 'react-native-maps';

import ClusterMarker from './ClusterMarker';
import StationMarker from './StationMarker';

import { useTheme } from '@/shared/theme';

import { brand, googleMapsOnIos, mapBaseStyle } from '@/core/config';

import type { Coordinates, MapRegion, StationPin } from '../types/stations.types';
import type { MapItem } from '../utils/clusters';
import { zoomForWidth } from '../utils/geo';
import { mapStyleFor } from '../utils/mapStyle';

export type StationMapProps = {
  mapRef: RefObject<MapView | null>;
  initialRegion: MapRegion;
  items: MapItem[];
  selectedId: string | null;
  showUserDot: boolean;
  padding: EdgePadding;
  onMapReady: () => void;
  onRegionChangeComplete: (region: MapRegion) => void;
  onMapPress: (event: MapPressEvent) => void;
  onPinPress: (pin: StationPin) => void;
  onClusterPress: (clusterId: number, coordinate: Coordinates) => void;
};

const USE_GOOGLE = Platform.OS === 'android' || googleMapsOnIos;
// Apple Maps takes no custom style; its muted type is the closest to grayscale.
const APPLE_MAP_TYPE = brand.mapStyle === 'grayscale' ? 'mutedStandard' : 'standard';

const StationMap = ({
  mapRef,
  initialRegion,
  items,
  selectedId,
  showUserDot,
  padding,
  onMapReady,
  onRegionChangeComplete,
  onMapPress,
  onPinPress,
  onClusterPress,
}: StationMapProps) => {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const dark = t.scheme === 'dark';
  const style = mapStyleFor(brand.mapStyle, mapBaseStyle, t.colors);

  return (
    <MapView
      ref={mapRef}
      testID="station-map"
      style={StyleSheet.absoluteFill}
      provider={USE_GOOGLE ? PROVIDER_GOOGLE : undefined}
      customMapStyle={USE_GOOGLE ? style : undefined}
      mapType={USE_GOOGLE ? 'standard' : APPLE_MAP_TYPE}
      userInterfaceStyle={dark ? 'dark' : 'light'}
      initialRegion={initialRegion}
      // The map opens at its widest: people can zoom in from there, never further out.
      minZoomLevel={zoomForWidth(brand.defaultRegion.lngDelta, width)}
      mapPadding={padding}
      showsUserLocation={showUserDot}
      showsMyLocationButton={false}
      showsCompass={false}
      showsBuildings={false}
      showsIndoors={false}
      showsPointsOfInterests={false}
      pitchEnabled={false}
      toolbarEnabled={false}
      moveOnMarkerPress={false}
      onMapReady={onMapReady}
      onRegionChangeComplete={onRegionChangeComplete}
      onPress={onMapPress}
    >
      {items.map(item =>
        item.kind === 'cluster' ? (
          <ClusterMarker
            key={item.key}
            clusterId={item.clusterId}
            count={item.count}
            coordinate={item.coordinate}
            onPress={onClusterPress}
          />
        ) : (
          <StationMarker
            key={item.key}
            pin={item.pin}
            selected={item.pin.id === selectedId}
            onPress={onPinPress}
          />
        ),
      )}
    </MapView>
  );
};

export default StationMap;
