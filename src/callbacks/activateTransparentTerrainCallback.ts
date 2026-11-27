import { VcsCallback } from '@vcmap/ui';
import type { VcsCallbackOptions, VcsUiApp } from '@vcmap/ui';
import type { TransparentTerrainState } from '../transparentTerrainManager.js';
import getTransparentTerrainPlugin from './getTransparentTerrainPlugin.js';

export type ActivateTransparentTerrainCallbackOptions = VcsCallbackOptions &
  TransparentTerrainState;

class ActivateTransparentTerrainCallback extends VcsCallback {
  static get className(): string {
    return 'ActivateTransparentTerrainCallback';
  }

  /** The state to activate. Type and options are parsed by the plugin on activation. */
  private _state: TransparentTerrainState;

  constructor(
    options: ActivateTransparentTerrainCallbackOptions,
    app: VcsUiApp,
  ) {
    super(options, app);
    this._state = { t: options.t, o: options.o };
  }

  callback(): void {
    getTransparentTerrainPlugin(
      this._app as VcsUiApp,
      ActivateTransparentTerrainCallback.className,
    )?.activate(this._state);
  }

  toJSON(): ActivateTransparentTerrainCallbackOptions {
    const config: ActivateTransparentTerrainCallbackOptions = super.toJSON();
    if (this._state.t) {
      config.t = this._state.t;
    }
    if (this._state.o) {
      config.o = structuredClone(this._state.o);
    }
    return config;
  }
}

export default ActivateTransparentTerrainCallback;
