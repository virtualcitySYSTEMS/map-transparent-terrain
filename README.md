# @vcmap/transparent-terrain

> Part of the [VC Map Project](https://github.com/virtualcitySYSTEMS/map-ui)

VC Map Plugin enabling transparent terrain visualization in the Cesium 3D map. This plugin allows users to make terrain see-through using one of three modes: a global transparency effect, a rectangular area, or a 3D box. This is useful for viewing objects or features that are buried within or below the terrain surface.

## Transparent Terrain Modes

### Global Terrain Mode

Makes the entire terrain transparent with adjustable opacity (0-100%). Supports distance-based opacity for camera proximity effects. Option to move the camera below the terrain surface.

### Rectangle Terrain Mode

Rectangle Mode makes terrain transparent within a defined rectangular area on the map. This mode is ideal for examining subsurface features in specific geographic regions.

### Box Terrain Mode

Box Mode creates a 3D box-shaped region where terrain becomes transparent, or shows a ground texture.

## State

The plugin keeps the currently active transparent terrain mode in its state. The state is part of the app's URL state, so a shared link opens the map with the same transparent terrain. It is applied once the 3D map is active.

| property | type                               | description                                                              |
| -------- | ---------------------------------- | ------------------------------------------------------------------------ |
| t        | `'Global' \| 'Rectangle' \| 'Box'` | The type of the active transparent terrain mode.                         |
| o        | `object`                           | The options of the active mode. See [mode options](#mode-options) below. |

### Mode options

All options except the extent of the Rectangle mode are optional. Missing options fall back to the defaults. The state only contains options that differ from their defaults.

**Global** and **Rectangle**

| option                      | type      | default | description                                                                                 |
| --------------------------- | --------- | ------- | ------------------------------------------------------------------------------------------- |
| opacity                     | `number`  | `50`    | Opacity of the terrain in percent (0-100).                                                  |
| useOpacityByDistance        | `boolean` | `false` | Whether to scale the opacity depending on the camera distance.                              |
| opacityByDistance.near      | `number`  | `200`   | Near distance in meters.                                                                    |
| opacityByDistance.nearValue | `number`  | `50`    | Opacity in percent (0-100) at the near distance.                                            |
| opacityByDistance.far       | `number`  | `2000`  | Far distance in meters.                                                                     |
| opacityByDistance.farValue  | `number`  | `100`   | Opacity in percent (0-100) at the far distance.                                             |
| collision                   | `boolean` | `false` | Whether camera collision detection stays on (`false` lets the camera go under the terrain). |

**Rectangle** only

| option | type                               | default | description                                                                                       |
| ------ | ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| extent | `[number, number, number, number]` | -       | Required. WGS84 extent `[minLon, minLat, maxLon, maxLat]`. Without it, the mode is not activated. |

**Box**

| option      | type                       | default          | description                                                                                                                                 |
| ----------- | -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| position    | `[number, number, number]` | -                | WGS84 position `[longitude, latitude, height]` of the top center of the box. Height defaults to `0`. If omitted, the box follows the mouse. |
| boxSize     | `[number, number, number]` | `[100, 100, 50]` | Length, width and depth of the box in meters.                                                                                               |
| showTexture | `boolean`                  | `true`           | Whether to show a ground texture on the box walls.                                                                                          |

## Callbacks

The Transparent Terrain plugin registers two [VcsCallbacks](https://github.com/virtualcitySYSTEMS/map-ui/blob/main/documentation/CALLBACKS.md). You can use them with the event-control plugin, splash screens or any other feature that runs callbacks. Transparent terrain only works in the 3D map.

### ActivateTransparentTerrainCallback

Activates transparent terrain. It takes the same properties as the [state](#state).

| property | type                               | description                                                      |
| -------- | ---------------------------------- | ---------------------------------------------------------------- |
| t        | `'Global' \| 'Rectangle' \| 'Box'` | The transparent terrain mode to activate. Defaults to `Global`.  |
| o        | `object`                           | Optional options of the mode. See [mode options](#mode-options). |

Example of a globally transparent terrain:

```json
{
  "type": "ActivateTransparentTerrainCallback",
  "t": "Global",
  "o": {
    "opacity": 30
  }
}
```

Example of a box at a given position:

```json
{
  "type": "ActivateTransparentTerrainCallback",
  "t": "Box",
  "o": {
    "position": [13.4, 52.5, 35],
    "boxSize": [200, 100, 30],
    "showTexture": true
  }
}
```

Example of a transparent rectangle:

```json
{
  "type": "ActivateTransparentTerrainCallback",
  "t": "Rectangle",
  "o": {
    "extent": [13.38, 52.51, 13.41, 52.52],
    "opacity": 20
  }
}
```

### DeactivateTransparentTerrainCallback

Deactivates the active transparent terrain mode.

```json
{
  "type": "DeactivateTransparentTerrainCallback"
}
```
