"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { BANGLADESH_DIVISIONS_GEOJSON } from "@/data/bangladesh-divisions";
import { getCategoryColor } from "@/data/place-categories";
import type { PlaceMainCategory, SafetyLabel } from "@prisma/client";

export interface MapPlacePin {
  id: string;
  slug: string;
  name: string;
  district: string;
  division: string;
  mainCategory: PlaceMainCategory;
  subCategory: string;
  latitude: number;
  longitude: number;
  averageRating: number;
  reviewCount: number;
  safetyLabel: SafetyLabel;
  approxBudgetBdt?: number | null;
}

const SAFETY_MARKER_COLORS: Record<SafetyLabel, string> = {
  GREEN: "#10B981",
  YELLOW: "#F59E0B",
  RED: "#EF4444",
  GREY: "#64748B"
};

interface BangladeshMapProps {
  places: MapPlacePin[];
  mode?: "category" | "safety";
  showDivisions?: boolean;
  center?: [number, number];
  zoom?: number;
  selectedPlaceId?: string | null;
  onSelectPlace?: (place: MapPlacePin) => void;
  pickerMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
  heightClass?: string;
}

export default function BangladeshMap({
  places,
  mode = "category",
  showDivisions = true,
  center = [23.685, 90.3563],
  zoom = 7,
  onSelectPlace,
  pickerMode = false,
  pickedCoords = null,
  onPickCoords,
  heightClass = "h-[540px]"
}: BangladeshMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterLayerRef = useRef<L.MarkerClusterGroup | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const pickerMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      minZoom: 6,
      maxZoom: 18
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync center & zoom when division/district filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center[0], center[1], zoom]);

  // Division GeoJSON administrative boundary layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
      geoLayerRef.current = null;
    }

    if (showDivisions) {
      const geoLayer = L.geoJSON(BANGLADESH_DIVISIONS_GEOJSON as GeoJSON.GeoJsonObject, {
        style: (feature) => {
          const color = (feature?.properties as { color?: string })?.color || "#06B6D4";
          return {
            color,
            weight: 1.5,
            opacity: 0.55,
            fillColor: color,
            fillOpacity: 0.06
          };
        },
        onEachFeature: (feature, layer) => {
          const props = feature.properties as { name?: string; nameBn?: string };
          if (props?.name) {
            layer.bindTooltip(`${props.name} (${props.nameBn || ""})`, {
              sticky: true,
              direction: "center"
            });
          }
        }
      }).addTo(map);
      geoLayerRef.current = geoLayer;
    }
  }, [showDivisions]);

  // Render clustered markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (clusterLayerRef.current) {
      map.removeLayer(clusterLayerRef.current);
    }

    const clusterGroup = L.markerClusterGroup({
      chunkedLoading: true,
      maxClusterRadius: 48
    });

    for (const place of places) {
      const color =
        mode === "safety"
          ? SAFETY_MARKER_COLORS[place.safetyLabel]
          : getCategoryColor(place.mainCategory);

      const icon = L.divIcon({
        className: "custom-ab-pin",
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });

      const marker = L.marker([place.latitude, place.longitude], { icon });
      marker.bindPopup(
        `<div style="min-width:170px;">
          <strong style="font-size:13px;">${escapeHtml(place.name)}</strong><br/>
          <span style="font-size:11px;opacity:0.8;">${escapeHtml(place.district)} · ${escapeHtml(place.subCategory)}</span><br/>
          <span style="font-size:11px;">★ ${place.averageRating.toFixed(1)} (${place.reviewCount}) · Safety: ${place.safetyLabel}</span>
        </div>`
      );
      marker.on("click", () => {
        onSelectPlace?.(place);
      });
      clusterGroup.addLayer(marker);
    }

    map.addLayer(clusterGroup);
    clusterLayerRef.current = clusterGroup;
  }, [places, mode, onSelectPlace]);

  // Pin-picker mode for Add Place form
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickCoords?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    };

    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [pickerMode, onPickCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (pickerMode && pickedCoords) {
      pickerMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#06B6D4",
        fillOpacity: 1
      }).addTo(map);
    }
  }, [pickerMode, pickedCoords]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-border overflow-hidden bg-muted/30`}
    />
  );
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    if (ch === "&") return "&amp;";
    if (ch === "<") return "&lt;";
    if (ch === ">") return "&gt;";
    if (ch === '"') return "&quot;";
    return "&#39;";
  });
}
