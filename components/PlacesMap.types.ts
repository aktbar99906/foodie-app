export type MapPin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  score: string; // text on the pin: a score, or a stop number on a route
  mine: boolean;
  color?: string; // overrides the my / friends colour
};

export type LatLng = { latitude: number; longitude: number };

export type PlacesMapProps = {
  pins: MapPin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  path?: LatLng[]; // a route, drawn as a line through the stops in order
};
