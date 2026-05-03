export type ColormapType = 'viridis' | 'plasma' | 'inferno' | 'magma' | 'cividis';

interface ColormapStop {
  value: number;
  r: number;
  g: number;
  b: number;
}

const colormapPresets: Record<ColormapType, ColormapStop[]> = {
  viridis: [
    { value: 0.0, r: 0.267, g: 0.004, b: 0.329 },
    { value: 0.1, r: 0.282, g: 0.140, b: 0.458 },
    { value: 0.2, r: 0.253, g: 0.265, b: 0.529 },
    { value: 0.3, r: 0.206, g: 0.371, b: 0.553 },
    { value: 0.4, r: 0.163, g: 0.471, b: 0.558 },
    { value: 0.5, r: 0.127, g: 0.566, b: 0.550 },
    { value: 0.6, r: 0.134, g: 0.658, b: 0.517 },
    { value: 0.7, r: 0.266, g: 0.752, b: 0.440 },
    { value: 0.8, r: 0.477, g: 0.821, b: 0.318 },
    { value: 0.9, r: 0.741, g: 0.873, b: 0.150 },
    { value: 1.0, r: 0.993, g: 0.906, b: 0.144 },
  ],
  plasma: [
    { value: 0.0, r: 0.050, g: 0.029, b: 0.528 },
    { value: 0.1, r: 0.186, g: 0.020, b: 0.585 },
    { value: 0.2, r: 0.293, g: 0.013, b: 0.616 },
    { value: 0.3, r: 0.393, g: 0.004, b: 0.626 },
    { value: 0.4, r: 0.491, g: 0.016, b: 0.612 },
    { value: 0.5, r: 0.584, g: 0.069, b: 0.573 },
    { value: 0.6, r: 0.670, g: 0.149, b: 0.513 },
    { value: 0.7, r: 0.749, g: 0.240, b: 0.443 },
    { value: 0.8, r: 0.822, g: 0.335, b: 0.368 },
    { value: 0.9, r: 0.892, g: 0.436, b: 0.286 },
    { value: 1.0, r: 0.959, g: 0.546, b: 0.200 },
  ],
  inferno: [
    { value: 0.0, r: 0.001, g: 0.000, b: 0.004 },
    { value: 0.1, r: 0.035, g: 0.003, b: 0.085 },
    { value: 0.2, r: 0.116, g: 0.016, b: 0.214 },
    { value: 0.3, r: 0.233, g: 0.031, b: 0.355 },
    { value: 0.4, r: 0.366, g: 0.057, b: 0.481 },
    { value: 0.5, r: 0.504, g: 0.113, b: 0.569 },
    { value: 0.6, r: 0.642, g: 0.219, b: 0.607 },
    { value: 0.7, r: 0.772, g: 0.371, b: 0.586 },
    { value: 0.8, r: 0.888, g: 0.558, b: 0.492 },
    { value: 0.9, r: 0.968, g: 0.756, b: 0.337 },
    { value: 1.0, r: 0.998, g: 0.950, b: 0.105 },
  ],
  magma: [
    { value: 0.0, r: 0.001, g: 0.002, b: 0.031 },
    { value: 0.1, r: 0.029, g: 0.014, b: 0.107 },
    { value: 0.2, r: 0.100, g: 0.028, b: 0.226 },
    { value: 0.3, r: 0.217, g: 0.048, b: 0.368 },
    { value: 0.4, r: 0.360, g: 0.098, b: 0.488 },
    { value: 0.5, r: 0.502, g: 0.177, b: 0.559 },
    { value: 0.6, r: 0.637, g: 0.282, b: 0.581 },
    { value: 0.7, r: 0.760, g: 0.404, b: 0.568 },
    { value: 0.8, r: 0.868, g: 0.544, b: 0.533 },
    { value: 0.9, r: 0.952, g: 0.705, b: 0.501 },
    { value: 1.0, r: 0.994, g: 0.895, b: 0.520 },
  ],
  cividis: [
    { value: 0.0, r: 0.000, g: 0.113, b: 0.252 },
    { value: 0.1, r: 0.046, g: 0.186, b: 0.362 },
    { value: 0.2, r: 0.124, g: 0.261, b: 0.436 },
    { value: 0.3, r: 0.224, g: 0.336, b: 0.490 },
    { value: 0.4, r: 0.334, g: 0.409, b: 0.528 },
    { value: 0.5, r: 0.448, g: 0.482, b: 0.554 },
    { value: 0.6, r: 0.562, g: 0.554, b: 0.571 },
    { value: 0.7, r: 0.675, g: 0.626, b: 0.581 },
    { value: 0.8, r: 0.786, g: 0.698, b: 0.585 },
    { value: 0.9, r: 0.896, g: 0.773, b: 0.583 },
    { value: 1.0, r: 1.000, g: 0.900, b: 0.500 },
  ],
};

export function createColormapLookup(colormap: ColormapType, size: number = 256): Uint8ClampedArray {
  const stops = colormapPresets[colormap];
  const lookup = new Uint8ClampedArray(size * 4);

  for (let i = 0; i < size; i++) {
    const value = i / (size - 1);
    const { r, g, b } = interpolateColor(stops, value);

    lookup[i * 4] = Math.round(r * 255);
    lookup[i * 4 + 1] = Math.round(g * 255);
    lookup[i * 4 + 2] = Math.round(b * 255);
    lookup[i * 4 + 3] = 255;
  }

  return lookup;
}

function interpolateColor(
  stops: ColormapStop[],
  value: number
): { r: number; g: number; b: number } {
  if (value <= stops[0].value) {
    return { r: stops[0].r, g: stops[0].g, b: stops[0].b };
  }

  if (value >= stops[stops.length - 1].value) {
    return { r: stops[stops.length - 1].r, g: stops[stops.length - 1].g, b: stops[stops.length - 1].b };
  }

  for (let i = 0; i < stops.length - 1; i++) {
    if (value >= stops[i].value && value <= stops[i + 1].value) {
      const t = (value - stops[i].value) / (stops[i + 1].value - stops[i].value);
      return {
        r: stops[i].r + t * (stops[i + 1].r - stops[i].r),
        g: stops[i].g + t * (stops[i + 1].g - stops[i].g),
        b: stops[i].b + t * (stops[i + 1].b - stops[i].b),
      };
    }
  }

  return { r: 0, g: 0, b: 0 };
}

export function getColorFromValue(
  colormap: ColormapType,
  value: number,
  minValue: number = 0,
  maxValue: number = 1
): string {
  const normalizedValue = (value - minValue) / (maxValue - minValue);
  const clampedValue = Math.max(0, Math.min(1, normalizedValue));
  const stops = colormapPresets[colormap];
  const { r, g, b } = interpolateColor(stops, clampedValue);

  return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
}
