"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "@googlemaps/js-api-loader";

let loaderInstance: Loader | null = null;
let loadPromise: Promise<typeof google> | null = null;

export function useGoogleMaps() {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    if (!apiKey) return;

    if (!loaderInstance) {
      loaderInstance = new Loader({
        apiKey,
        version: "weekly",
        libraries: ["places", "geometry"],
        language: "fr",
      });
    }

    if (!loadPromise) {
      loadPromise = loaderInstance.load();
    }

    loadPromise.then(() => setIsLoaded(true)).catch(() => {});
  }, []);

  return { isLoaded };
}

export type PlaceResult = {
  adresse: string;
  lat: number;
  lng: number;
};

export function useAddressAutocomplete(
  inputRef: React.RefObject<HTMLInputElement | null>,
  isLoaded: boolean,
  onSelect: (place: PlaceResult) => void
) {
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!isLoaded || !inputRef.current) return;

    autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
      types: ["geocode", "establishment"],
      fields: ["formatted_address", "geometry"],
    });

    const listener = autocompleteRef.current.addListener("place_changed", () => {
      const place = autocompleteRef.current?.getPlace();
      if (!place?.geometry?.location) return;
      onSelectRef.current({
        adresse: place.formatted_address ?? "",
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
      });
    });

    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [isLoaded, inputRef]);
}

export function useAddressAutocompleteCb(
  inputRef: React.RefObject<HTMLInputElement | null>,
  isLoaded: boolean,
) {
  const [value, setValue] = useState<PlaceResult | null>(null);
  const onSelect = useCallback((place: PlaceResult) => setValue(place), []);
  useAddressAutocomplete(inputRef, isLoaded, onSelect);
  return { value, setValue };
}
