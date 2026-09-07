import type { ShallowRef } from 'vue';
import { shallowRef } from 'vue';
import type { Projection } from '@vcmap/core';
import { getDefaultProjection } from '@vcmap/core';
import { Feature } from 'ol';
import { Polygon } from 'ol/geom.js';
import type { VcsUiApp } from '@vcmap/ui';

export enum TransparentTerrainType {
  Box = 'Box',
  Rectangle = 'Rectangle',
  Global = 'Global',
}

/**
 * Plain, JSON serializable options of a terrain mode. Used for plugin state, callbacks and category items.
 */
export type TerrainModeOptions = Record<string, unknown>;

export function isNumberArray(
  value: unknown,
  minLength: number,
  maxLength = minLength,
): value is number[] {
  return (
    Array.isArray(value) &&
    value.length >= minLength &&
    value.length <= maxLength &&
    value.every((v) => typeof v === 'number' && Number.isFinite(v))
  );
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * Rounds a WGS84 coordinate for the plugin state: longitude and latitude to 7 decimals (~1 cm),
 * height to 2 decimals (1 cm). Keeps the URL short without losing relevant precision.
 */
export function roundWgs84Coordinate<T extends number[]>(coordinate: T): T {
  return coordinate.map((value, index) =>
    round(value, index === 2 ? 2 : 7),
  ) as T;
}

/**
 * Rounds a WGS84 extent [minLon, minLat, maxLon, maxLat] to 7 decimals (~1 cm).
 */
export function roundWgs84Extent<T extends number[]>(extent: T): T {
  return extent.map((value) => round(value, 7)) as T;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function valueEquals(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }
  return a === b;
}

/**
 * Returns a copy of the options without the values equal to the given defaults.
 * Nested plain objects are compared per key and dropped, if all their values are defaults.
 */
export function omitDefaultValues<T extends Record<string, unknown>>(
  options: T,
  defaults: Record<string, unknown>,
): Partial<T> {
  const result: Record<string, unknown> = {};
  Object.entries(options).forEach(([key, value]) => {
    const defaultValue = defaults[key];
    if (isPlainObject(value) && isPlainObject(defaultValue)) {
      const nested = omitDefaultValues(value, defaultValue);
      if (Object.keys(nested).length > 0) {
        result[key] = nested;
      }
    } else if (!valueEquals(value, defaultValue)) {
      result[key] = value;
    }
  });
  return result as Partial<T>;
}

export default abstract class TerrainMode {
  app: VcsUiApp;

  abstract type: TransparentTerrainType;

  protected _initialized = false;

  protected _active = false;

  readonly projection: Projection = getDefaultProjection();

  name: ShallowRef<string | undefined> = shallowRef(undefined);

  isPersistent: ShallowRef<boolean | undefined> = shallowRef(undefined);

  constructor(app: VcsUiApp) {
    this.app = app;
  }

  get active(): boolean {
    return this._active;
  }

  initialize(): void {
    if (!this._initialized) {
      this._initialized = true;
    }
  }

  activate(): void {
    if (!this._active) {
      this.initialize();
      this._active = true;
    }
  }

  /**
   * Serializes this mode to a feature. Besides name and type, the feature properties are the mode options (see toOptions).
   */
  serialize(): Feature {
    const feature = new Feature();
    feature.setGeometry(new Polygon([]));
    feature.setProperties(this.toOptions());
    feature.set('name', this.name.value);
    feature.set('type', this.type);
    return feature;
  }

  /**
   * Restores this mode from a feature created by serialize. Must be called before activation.
   */
  deserialize(feature: Feature): void {
    this.name.value = feature.get('name');
    this.fromOptions(this._getOptionsFromFeature(feature));
  }

  /**
   * Extracts the mode options from the feature properties. Can be overwritten to support legacy feature properties.
   */
  // eslint-disable-next-line class-methods-use-this
  protected _getOptionsFromFeature(feature: Feature): TerrainModeOptions {
    const properties = feature.getProperties();
    delete properties[feature.getGeometryName()];
    delete properties.name;
    delete properties.type;
    return properties;
  }

  /**
   * Returns the current settings of this mode as plain options. Values equal to their defaults are omitted.
   */
  abstract toOptions(): TerrainModeOptions;

  /**
   * Applies plain options to this mode. Must be called before activation.
   */
  abstract fromOptions(options: TerrainModeOptions): void;

  deactivate(): void {
    this._active = false;
  }
}
