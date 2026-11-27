import { Color, NearFarScalar } from '@vcmap-cesium/engine';
import type { ShallowRef, UnwrapRef } from 'vue';
import { reactive, shallowRef, watch } from 'vue';
import { CesiumMap } from '@vcmap/core';
import { parseBoolean, parseNumber, parseNumberRange } from '@vcsuite/parsers';
import TerrainMode, {
  omitDefaultValues,
  TransparentTerrainType,
} from './terrainMode.js';

export type GlobalTerrainValues = {
  opacity: number;
  useOpacityByDistance: boolean;
  opacityByDistance: OpacityByDistance;
  collision: boolean;
};

export type OpacityByDistance = {
  near: number;
  nearValue: number;
  far: number;
  farValue: number;
};

export type GlobalTerrainOptions = Partial<
  Omit<GlobalTerrainValues, 'opacityByDistance'>
> & {
  opacityByDistance?: Partial<OpacityByDistance>;
};

function parsePercent(value: unknown, defaultValue: number): number {
  return parseNumberRange(value, defaultValue, 0, 100);
}

export default class GlobalTerrainMode extends TerrainMode {
  type = TransparentTerrainType.Global;
  readonly opacity: ShallowRef<number> = shallowRef(
    GlobalTerrainMode.getDefaultOptions().opacity,
  );

  readonly useOpacityByDistance: ShallowRef<boolean> = shallowRef(
    GlobalTerrainMode.getDefaultOptions().useOpacityByDistance,
  );

  opacityByDistance: UnwrapRef<OpacityByDistance> = reactive(
    GlobalTerrainMode.getDefaultOptions().opacityByDistance,
  );

  readonly collision: ShallowRef<boolean> = shallowRef(
    GlobalTerrainMode.getDefaultOptions().collision,
  );

  private _initialCollisionDetectionState = false;

  // eslint-disable-next-line class-methods-use-this
  private _opacityWatcher: () => void = () => {};

  // eslint-disable-next-line class-methods-use-this
  private _useOpacityByDistanceWatcher: () => void = () => {};

  // eslint-disable-next-line class-methods-use-this
  private _opacityByDistanceWatcher: () => void = () => {};

  // eslint-disable-next-line class-methods-use-this
  private _collisionWatcher: () => void = () => {};

  static getDefaultOptions(): GlobalTerrainValues {
    return {
      opacity: 50,
      useOpacityByDistance: false,
      opacityByDistance: {
        near: 200,
        nearValue: 50,
        far: 2000,
        farValue: 100,
      },
      collision: false,
    };
  }

  initialize(): void {
    if (!this._initialized) {
      super.initialize();
      const scene = (this.app.maps.activeMap as CesiumMap).getScene()!;
      scene.globe.undergroundColor = Color.WHITE;
      this._initialCollisionDetectionState =
        scene.screenSpaceCameraController.enableCollisionDetection;
      scene.screenSpaceCameraController.enableCollisionDetection =
        this.collision.value;
    }
  }

  activate(): void {
    if (!this._active) {
      super.activate();
      const scene = (this.app.maps.activeMap as CesiumMap).getScene()!;
      scene.globe.translucency.enabled = true;
      this._opacityWatcher = watch(
        this.opacity,
        this.applyOpacitySettings.bind(this),
      );
      this._useOpacityByDistanceWatcher = watch(
        this.useOpacityByDistance,
        this.applyOpacitySettings.bind(this),
      );
      this._opacityByDistanceWatcher = watch(
        this.opacityByDistance,
        this.applyOpacitySettings.bind(this),
      );
      this._collisionWatcher = watch(this.collision, () => {
        const watcherScene = (this.app.maps.activeMap as CesiumMap).getScene()!;
        watcherScene.screenSpaceCameraController.enableCollisionDetection =
          this.collision.value;
      });
      this.applyOpacitySettings();
    }
  }

  applyOpacitySettings(): void {
    const scene = (this.app.maps.activeMap as CesiumMap).getScene()!;
    if (this.useOpacityByDistance.value) {
      scene.globe.translucency.frontFaceAlphaByDistance = new NearFarScalar(
        this.opacityByDistance.near,
        this.opacityByDistance.nearValue / 100,
        this.opacityByDistance.far,
        this.opacityByDistance.farValue / 100,
      );
      scene.globe.translucency.frontFaceAlpha = 1.0;
    } else {
      // @ts-expect-error types are wrong for these property, should accept undefined
      scene.globe.translucency.frontFaceAlphaByDistance = undefined;
      scene.globe.translucency.frontFaceAlpha = this.opacity.value / 100;
    }
  }

  toOptions(): GlobalTerrainOptions {
    const options: GlobalTerrainOptions = {
      opacity: this.opacity.value,
      useOpacityByDistance: this.useOpacityByDistance.value,
      opacityByDistance: this.opacityByDistance,
      collision: this.collision.value,
    };
    return omitDefaultValues(options, GlobalTerrainMode.getDefaultOptions());
  }

  fromOptions(options: GlobalTerrainOptions): void {
    this.opacity.value = parsePercent(options.opacity, this.opacity.value);
    this.useOpacityByDistance.value = parseBoolean(
      options.useOpacityByDistance,
      this.useOpacityByDistance.value,
    );
    if (options.opacityByDistance) {
      const { near, nearValue, far, farValue } = options.opacityByDistance;
      const obd = this.opacityByDistance;
      obd.near = parseNumber(near, obd.near);
      obd.nearValue = parsePercent(nearValue, obd.nearValue);
      obd.far = parseNumber(far, obd.far);
      obd.farValue = parsePercent(farValue, obd.farValue);
    }
    this.collision.value = parseBoolean(
      options.collision,
      this.collision.value,
    );
  }

  deactivate(): void {
    if (this._active) {
      super.deactivate();
      this._opacityWatcher();
      this._useOpacityByDistanceWatcher();
      this._opacityByDistanceWatcher();
      this._collisionWatcher();
      if (this.app.maps.activeMap instanceof CesiumMap) {
        const scene = this.app.maps.activeMap.getScene()!;
        scene.globe.translucency.enabled = false;
        scene.screenSpaceCameraController.enableCollisionDetection =
          this._initialCollisionDetectionState;
      }
    }
  }
}
