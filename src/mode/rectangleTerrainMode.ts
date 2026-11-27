import { CesiumMap, Extent, wgs84Projection } from '@vcmap/core';
import { Rectangle } from '@vcmap-cesium/engine';
import type { Feature } from 'ol';
import {
  roundWgs84Extent,
  TransparentTerrainType,
  valueEquals,
} from './terrainMode.js';
import type { GlobalTerrainOptions } from './globalTerrainMode.js';
import GlobalTerrainMode from './globalTerrainMode.js';

export type RectangleTerrainOptions = GlobalTerrainOptions & {
  /** WGS84 extent [minLon, minLat, maxLon, maxLat] */
  extent?: [number, number, number, number];
};

export default class RectangleTerrainMode extends GlobalTerrainMode {
  private _extent?: Array<number> = undefined;

  type = TransparentTerrainType.Rectangle;

  // eslint-disable-next-line class-methods-use-this
  get defaultExtent(): Array<number> {
    return [-180, -90, 180, 90];
  }

  extentNotEqual(): boolean {
    return !this._extent || !valueEquals(this._extent, this.defaultExtent);
  }

  /**
   * Whether an actual extent is set, i.e. the extent is neither missing nor the default extent.
   */
  hasExtent(): boolean {
    return !!this._extent && !valueEquals(this._extent, this.defaultExtent);
  }

  initialize(): void {
    if (!this._initialized) {
      super.initialize();
      if (!this._extent) {
        this._extent = this.defaultExtent;
      }
    }
  }

  activate(): void {
    if (!this._active) {
      super.activate();
      if (this.extentNotEqual()) {
        (
          this.app.maps.activeMap as CesiumMap
        ).getScene()!.globe.translucency.rectangle = Rectangle.fromDegrees(
          ...this._extent!,
        );
      } else {
        (
          this.app.maps.activeMap as CesiumMap
        ).getScene()!.globe.translucency.rectangle = Rectangle.fromDegrees();
      }
    }
  }

  getExtent(): Extent {
    return new Extent({
      projection: wgs84Projection.toJSON(),
      coordinates: this._extent,
    });
  }

  getDefaultExtent(): Extent {
    return new Extent({
      projection: wgs84Projection.toJSON(),
      coordinates: this.defaultExtent,
    });
  }

  updateExtent(extent: Extent): void {
    if (extent) {
      this._extent = extent.extent;
      (
        this.app.maps.activeMap as CesiumMap
      ).getScene()!.globe.translucency.rectangle = Rectangle.fromDegrees(
        ...this._extent,
      );
    }
  }

  protected _getOptionsFromFeature(feature: Feature): RectangleTerrainOptions {
    const options: RectangleTerrainOptions = super._getOptionsFromFeature(
      feature,
    );
    // legacy: features exported before v4.1.0 store the extent as _extent
    if (!options.extent && feature.get('_extent')) {
      options.extent = feature.get('_extent');
    }
    return options;
  }

  toOptions(): RectangleTerrainOptions {
    const options: RectangleTerrainOptions = super.toOptions();
    if (this._extent && this.extentNotEqual()) {
      options.extent = roundWgs84Extent(
        this._extent as [number, number, number, number],
      );
    }
    return options;
  }

  fromOptions(options: RectangleTerrainOptions): void {
    super.fromOptions(options);
    if (
      Extent.validateOptions({
        projection: wgs84Projection.toJSON(),
        coordinates: options.extent,
      })
    ) {
      this._extent = [...options.extent!];
    }
  }

  deactivate(): void {
    if (this._active) {
      super.deactivate();
      if (this.app.maps.activeMap instanceof CesiumMap) {
        this.app.maps.activeMap.getScene()!.globe.translucency.rectangle =
          Rectangle.fromDegrees(...this.defaultExtent);
      }
    }
  }
}
