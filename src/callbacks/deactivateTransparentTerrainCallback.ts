import { VcsCallback } from '@vcmap/ui';
import type { VcsUiApp } from '@vcmap/ui';
import getTransparentTerrainPlugin from './getTransparentTerrainPlugin.js';

class DeactivateTransparentTerrainCallback extends VcsCallback {
  static get className(): string {
    return 'DeactivateTransparentTerrainCallback';
  }

  callback(): void {
    getTransparentTerrainPlugin(
      this._app as VcsUiApp,
      DeactivateTransparentTerrainCallback.className,
    )?.deactivate();
  }
}

export default DeactivateTransparentTerrainCallback;
