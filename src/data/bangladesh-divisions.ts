/**
 * Simplified administrative boundary polygons for the 8 divisions of Bangladesh.
 * Used to render division overlays on the Discover Bangladesh and Safe Bangladesh maps.
 */
export interface DivisionFeatureProperties {
  name: string;
  nameBn: string;
  color: string;
  center: [number, number];
}

export const BANGLADESH_DIVISIONS_GEOJSON = {
  type: "FeatureCollection" as const,
  features: [
    {
      type: "Feature" as const,
      properties: { name: "Rangpur", nameBn: "রংপুর", color: "#06B6D4", center: [25.74, 89.27] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[88.05, 26.62], [88.95, 26.55], [89.88, 26.05], [89.82, 25.12], [89.28, 25.05], [88.55, 25.25], [88.15, 25.85], [88.05, 26.62]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Rajshahi", nameBn: "রাজশাহী", color: "#3B82F6", center: [24.45, 88.85] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[88.02, 24.98], [88.55, 25.25], [89.28, 25.05], [89.78, 24.65], [89.75, 23.92], [89.02, 23.85], [88.25, 24.28], [88.02, 24.98]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Mymensingh", nameBn: "ময়মনসিংহ", color: "#8B5CF6", center: [24.85, 90.35] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[89.78, 25.25], [90.95, 25.18], [91.15, 24.55], [90.65, 24.25], [89.85, 24.38], [89.78, 25.25]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Sylhet", nameBn: "সিলেট", color: "#10B981", center: [24.75, 91.75] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[90.95, 25.18], [92.35, 25.12], [92.42, 24.22], [91.32, 24.08], [91.02, 24.55], [90.95, 25.18]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Dhaka", nameBn: "ঢাকা", color: "#0EA5E9", center: [23.81, 90.28] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[89.62, 24.38], [90.92, 24.35], [91.02, 23.62], [90.58, 23.02], [89.55, 23.05], [89.42, 23.78], [89.62, 24.38]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Khulna", nameBn: "খুলনা", color: "#14B8A6", center: [22.95, 89.25] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[88.55, 23.85], [89.52, 23.85], [89.95, 22.92], [89.85, 21.75], [89.02, 21.65], [88.62, 22.85], [88.55, 23.85]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Barishal", nameBn: "বরিশাল", color: "#F59E0B", center: [22.55, 90.35] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[89.85, 22.95], [90.75, 22.98], [90.92, 21.85], [90.02, 21.82], [89.85, 22.95]]]
      }
    },
    {
      type: "Feature" as const,
      properties: { name: "Chattogram", nameBn: "চট্টগ্রাম", color: "#EC4899", center: [22.75, 91.68] },
      geometry: {
        type: "Polygon" as const,
        coordinates: [[[90.62, 23.65], [91.42, 24.08], [92.42, 23.22], [92.62, 21.35], [92.22, 20.82], [91.85, 21.45], [91.35, 22.45], [90.68, 22.85], [90.62, 23.65]]]
      }
    }
  ]
};
