# v4.1.0

- add plugin state, so the active transparent terrain mode can be restored from the URL
- add `ActivateTransparentTerrainCallback` and `DeactivateTransparentTerrainCallback` to activate and deactivate transparent terrain via the VcsCallback system
- add `activate(state?)` and `deactivate()` methods to the plugin. `activate` takes an optional state and defaults to the global mode. `getState()` returns the state of the active mode
- exported transparent terrain features now use the same properties as the [mode options](README.md#mode-options). Files exported with previous versions can still be imported. Files exported with this version cannot be imported with v4.0.x.
- fix serialization and deserialization of transparent terrain items in MyWorkspace
- fix `Zoom to` of imported box items, which have not been activated yet
- fix toolbox button being enabled, if the app starts with a 2D map

# v4.0.0

- update @vcmap/core and @vcmap/ui to versions 6.3
- fix a bug where CollisionDetection would not be reset on deactivation
- fix a bug where rectangle feature would not be classified as Terrain

# v3.0.0

- update @vcmap/core and @vcmap/ui to versions 6.2

# v2.0.1

- add `Delete selection` and `Zoom to` actions in MyWorkspace

# v2.0.0

- update @vcmap/core and @vcmap/ui to versions 6.0
- add units to UI components
- change help in rectangle terrain mode to only be shown in create mode

# v1.0.0

Transparent Terrain
