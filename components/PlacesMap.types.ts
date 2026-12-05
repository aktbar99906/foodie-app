export type MapPin = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  score: string;
  mine: boolean;
};

export type PlacesMapProps = {
  pins: MapPin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};
