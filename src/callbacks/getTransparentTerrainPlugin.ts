import type { VcsUiApp } from '@vcmap/ui';
import { getLogger } from '@vcsuite/logger';
import { name as pluginName } from '../../package.json';
import type { TransparentTerrainPlugin } from '../index.js';

/**
 * Returns the transparent terrain plugin of the app, logging a warning if it is not loaded.
 */
export default function getTransparentTerrainPlugin(
  app: VcsUiApp,
  loggerName: string,
): TransparentTerrainPlugin | undefined {
  const plugin = app.plugins.getByKey(pluginName) as
    | TransparentTerrainPlugin
    | undefined;
  if (!plugin) {
    getLogger(loggerName).warning(`Plugin ${pluginName} not found`);
  }
  return plugin;
}
