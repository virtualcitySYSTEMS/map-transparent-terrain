import type { ShallowRef } from 'vue';
import { shallowRef } from 'vue';
import { CesiumMap, DataSourceLayer, markVolatile } from '@vcmap/core';
import { getLogger } from '@vcsuite/logger';
import { parseEnumValue } from '@vcsuite/parsers';

import type { Feature } from 'ol';
import type { VcsUiApp } from '@vcmap/ui';
import { name } from '../package.json';
import GlobalTerrainMode from './mode/globalTerrainMode.js';
import RectangleTerrainMode from './mode/rectangleTerrainMode.js';
import type TerrainMode from './mode/terrainMode.js';
import type { TerrainModeOptions } from './mode/terrainMode.js';
import { TransparentTerrainType } from './mode/terrainMode.js';
import BoxTerrainMode from './mode/boxTerrainMode.js';

export type TransparentTerrainState = {
  /** The type of the active transparent terrain mode. */
  t?: TransparentTerrainType | null;
  /** The options of the active transparent terrain mode. */
  o?: TerrainModeOptions | null;
};

/**
 * Creates a new terrain mode of the given type. Does not require a manager, e.g. for category items, which outlive the manager.
 * Box modes get the box layer of the manager, once they are started.
 */
export function createTerrainMode(
  app: VcsUiApp,
  type: TransparentTerrainType,
): TerrainMode | undefined {
  let terrainMode;

  if (type === TransparentTerrainType.Box) {
    terrainMode = new BoxTerrainMode(app);
  } else if (type === TransparentTerrainType.Global) {
    terrainMode = new GlobalTerrainMode(app);
  } else if (type === TransparentTerrainType.Rectangle) {
    terrainMode = new RectangleTerrainMode(app);
  }

  return terrainMode;
}

class TransparentTerrainManager {
  readonly app: VcsUiApp;

  private _boxLayer?: DataSourceLayer = undefined;

  currentMode: ShallowRef<TerrainMode | undefined> = shallowRef(undefined);

  constructor(app: VcsUiApp) {
    this.app = app;
  }

  initializeBoxLayer(): void {
    this._boxLayer = new DataSourceLayer({
      name: '_boxTransparentTerrainLayer',
    });
    markVolatile(this._boxLayer);
    this.app.layers.add(this._boxLayer);
    this._boxLayer.activate().catch(() => {});
  }

  start(mode: TerrainMode | undefined): void {
    if (mode && mode !== this.currentMode.value) {
      if (this.currentMode.value) {
        this.currentMode.value.deactivate();
      }
      this.currentMode.value = mode;
    }
    const currentMode = this.currentMode.value;
    if (currentMode) {
      if (currentMode instanceof BoxTerrainMode && !currentMode.active) {
        if (!this._boxLayer) {
          this.initializeBoxLayer();
        }
        currentMode.layer = this._boxLayer;
      }
      currentMode.activate();
    }
  }

  /**
   * Creates and starts a new (temporary) terrain mode of the given type.
   */
  startNew(type: TransparentTerrainType): void {
    this.start(this.create(type));
  }

  /**
   * Returns the state of the currently active terrain mode or an empty object, if no mode is active,
   * no 3D map is active or the mode is not visible yet (a rectangle without an extent, e.g. while drawing).
   */
  getState(): TransparentTerrainState {
    const state: TransparentTerrainState = {};
    const mode = this.currentMode.value;
    if (
      mode?.active &&
      this.app.maps.activeMap instanceof CesiumMap &&
      !(mode instanceof RectangleTerrainMode && !mode.hasExtent())
    ) {
      state.t = mode.type;
      const options = mode.toOptions();
      if (Object.keys(options).length > 0) {
        state.o = options;
      }
    }
    return state;
  }

  /**
   * Starts a new terrain mode from the given state. The type defaults to the global mode.
   * Requires an active 3D map. The rectangle mode requires an extent.
   */
  setState(state: TransparentTerrainState): void {
    if (!(this.app.maps.activeMap instanceof CesiumMap)) {
      getLogger(name).error(
        'Cannot activate transparent terrain without an active 3D map',
      );
      return;
    }
    const mode = this.create(
      parseEnumValue<TransparentTerrainType>(
        state.t,
        TransparentTerrainType,
        TransparentTerrainType.Global,
      ),
    );
    if (state.o) {
      mode?.fromOptions(state.o);
    }
    if (mode instanceof RectangleTerrainMode && !mode.hasExtent()) {
      getLogger(name).error(
        'Cannot activate transparent terrain rectangle mode without an extent',
      );
      return;
    }
    this.start(mode);
  }

  create(type: TransparentTerrainType): TerrainMode | undefined {
    return createTerrainMode(this.app, type);
  }

  createFromFeature(feature: Feature): TerrainMode | undefined {
    const terrainMode = this.create(feature.get('type'));
    if (terrainMode) {
      terrainMode.deserialize(feature);
    }
    return terrainMode;
  }

  stop(): void {
    if (this.currentMode.value) {
      this.currentMode.value.deactivate();
      this.currentMode.value = undefined;
    }
  }

  /**
   * Stops the current mode and removes the box layer from the app.
   */
  destroy(): void {
    this.stop();
    if (this._boxLayer) {
      this.app.layers.remove(this._boxLayer);
      this._boxLayer.destroy();
      this._boxLayer = undefined;
    }
  }
}
export default TransparentTerrainManager;
