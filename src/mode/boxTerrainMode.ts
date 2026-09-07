import {
  CallbackProperty,
  Cartesian2,
  Cartesian3,
  ImageMaterialProperty,
  JulianDate,
  Matrix4,
  Cartographic,
  ClippingPlaneCollection,
  ClippingPlane,
  Color,
  Ellipsoid,
  Plane,
  Entity,
} from '@vcmap-cesium/engine';
import { parseBoolean } from '@vcsuite/parsers';
import type { CesiumMap, DataSourceLayer } from '@vcmap/core';
import {
  cartesianToMercator,
  cartographicToWgs84,
  ClippingObject,
  mercatorProjection,
  Projection,
  wgs84Projection,
} from '@vcmap/core';
import { shallowRef } from 'vue';
import type { Feature } from 'ol';
import type { Coordinate } from 'ol/coordinate';
import type { VcsUiApp } from '@vcmap/ui';
import { getPluginAssetUrl } from '@vcmap/ui';
import { name } from '../../package.json';
import TransparentTerrainInteraction from '../interaction/transparentTerrainInteraction.js';
import TerrainMode, {
  isNumberArray,
  omitDefaultValues,
  roundWgs84Coordinate,
  TransparentTerrainType,
} from './terrainMode.js';

export type BoxTerrainOptions = {
  /** WGS84 position [lon, lat, height] of the top center of the box. Height defaults to 0. */
  position?: [number, number] | [number, number, number];
  /** Size of the box [length, width, depth] in meters */
  boxSize?: [number, number, number];
  showTexture?: boolean;
};

let modelMatrix = new Matrix4();

/**
 * Converts the ECEF center position of a box to the WGS84 position of its top center.
 */
function toTopCenterPosition(
  center: Cartesian3,
  depth: number,
): [number, number, number] | undefined {
  const cartographic = Cartographic.fromCartesian(center, Ellipsoid.WGS84);
  if (!cartographic) {
    return undefined;
  }
  const [lon, lat, height] = cartographicToWgs84(cartographic);
  return [lon, lat, height + depth / 2];
}

/**
 * Converts the WGS84 position of the top center of a box to the ECEF position of its center.
 */
function fromTopCenterPosition(
  [lon, lat, height = 0]: number[],
  depth: number,
  result?: Cartesian3,
): Cartesian3 {
  return Cartesian3.fromDegrees(
    lon,
    lat,
    height - depth / 2,
    Ellipsoid.WGS84,
    result,
  );
}

class BoxTerrainMode extends TerrainMode {
  type = TransparentTerrainType.Box;
  private _material?: ImageMaterialProperty = undefined;

  private _clippingObject?: ClippingObject = undefined;

  private _entities: Array<Entity> = [];

  layer?: DataSourceLayer;

  position: Cartesian3 = new Cartesian3();

  projectPosition = shallowRef(new Cartesian3());

  static getDefaultOptions(): Required<Omit<BoxTerrainOptions, 'position'>> {
    return {
      boxSize: [100, 100, 50],
      showTexture: true,
    };
  }

  boxSize: Cartesian3 = Cartesian3.fromArray(
    BoxTerrainMode.getDefaultOptions().boxSize,
  );

  showTexture = BoxTerrainMode.getDefaultOptions().showTexture;

  // eslint-disable-next-line class-methods-use-this
  private _removeInteraction: () => void = () => {};

  private readonly _interaction: TransparentTerrainInteraction;

  constructor(app: VcsUiApp) {
    super(app);
    this._interaction = new TransparentTerrainInteraction(
      this.translatePosition.bind(this),
    );
  }

  initialize(): void {
    if (!this._initialized) {
      super.initialize();
      this._material = new ImageMaterialProperty({
        image: getPluginAssetUrl(this.app, name, 'plugin-assets/dirt_0.png')!,
        repeat: new Cartesian2(
          Math.ceil(this.boxSize.x / 20),
          Math.ceil(this.boxSize.y / 20),
        ),
      });
    }
  }

  activate(): void {
    if (!this._active) {
      super.activate();
      if (!this._clippingObject) {
        this._clippingObject = new ClippingObject({ terrain: true });
      }
      if (this.position.equals(new Cartesian3())) {
        const scene = (this.app.maps.activeMap as CesiumMap).getScene()!;
        const cartographic = scene.camera.positionCartographic.clone();
        cartographic.height = 0;
        this.position = Cartographic.toCartesian(
          cartographic,
          scene.globe.ellipsoid,
          this.position,
        );
      }
      this.projectPosition.value = this.getProjectPosition();
      this.initClippingPlanes();
      const { eventHandler } = this.app.maps;
      this._removeInteraction = eventHandler.addExclusiveInteraction(
        this._interaction,
        () => {},
      );
      this.app.maps.clippingObjectManager.setExclusiveClippingObjects(
        [this._clippingObject],
        () => {
          this.deactivate();
        },
      );
    }
  }

  initClippingPlanes(): void {
    /* eslint-disable @typescript-eslint/no-unsafe-class-instance-assignment --
       Cesium typings declare Property and MaterialProperty as classes, but
       CallbackProperty and ImageMaterialProperty only implement them structurally. */
    const bottom = new Entity({
      id: 'transparentTerrainBox_bottom',
      position: new CallbackProperty(() => {
        return this.position;
      }, false),
      plane: {
        plane: new CallbackProperty(() => {
          return new Plane(Cartesian3.UNIT_Z, this.boxSize.z / 2);
        }, false),
        dimensions: new CallbackProperty(() => {
          return new Cartesian2(this.boxSize.x, this.boxSize.y);
        }, false),
        material: this._material,
      },
    });
    const wall1 = new Entity({
      id: 'transparentTerrainBox_wall1',
      position: new CallbackProperty(() => {
        return this.position;
      }, false),
      plane: {
        plane: new CallbackProperty(() => {
          return new Plane(Cartesian3.UNIT_Y, this.boxSize.y / 2);
        }, false),
        dimensions: new CallbackProperty(() => {
          return new Cartesian2(this.boxSize.x, this.boxSize.z);
        }, false),
        material: this._material,
      },
    });
    const wall2 = new Entity({
      id: 'transparentTerrainBox_wall2',
      position: new CallbackProperty(() => {
        return this.position;
      }, false),
      plane: {
        plane: new CallbackProperty(() => {
          return new Plane(Cartesian3.UNIT_Y, -this.boxSize.y / 2);
        }, false),
        dimensions: new CallbackProperty(() => {
          return new Cartesian2(this.boxSize.x, this.boxSize.z);
        }, false),
        material: this._material,
      },
    });
    const wall3 = new Entity({
      id: 'transparentTerrainBox_wall3',
      position: new CallbackProperty(() => {
        return this.position;
      }, false),
      plane: {
        plane: new CallbackProperty(() => {
          return new Plane(Cartesian3.UNIT_X, this.boxSize.x / 2);
        }, false),
        dimensions: new CallbackProperty(() => {
          return new Cartesian2(this.boxSize.y, this.boxSize.z);
        }, false),
        material: this._material,
      },
    });
    const wall4 = new Entity({
      id: 'transparentTerrainBox_wall4',
      position: new CallbackProperty(() => {
        return this.position;
      }, false),
      plane: {
        plane: new CallbackProperty(() => {
          return new Plane(Cartesian3.UNIT_X, -this.boxSize.x / 2);
        }, false),
        dimensions: new CallbackProperty(() => {
          return new Cartesian2(this.boxSize.y, this.boxSize.z);
        }, false),
        material: this._material,
      },
    });
    /* eslint-enable @typescript-eslint/no-unsafe-class-instance-assignment */
    this._entities = [bottom, wall1, wall2, wall3, wall4];
    this._entities.forEach((entity) => this.layer?.addEntity(entity));
    modelMatrix = bottom.computeModelMatrix(JulianDate.now());
    this.updateClippingPlaner();
  }

  updateClippingPlaner(): void {
    this._entities.forEach((entity) => {
      // @ts-expect-error missing types for plane material
      entity.plane.material.color = this.showTexture
        ? Color.WHITE
        : Color.BLACK;
    });
    const dimX = this.boxSize.x / 2.0;
    const dimY = this.boxSize.y / 2.0;
    const dimZ = Math.abs(this.boxSize.z);
    this._clippingObject!.clippingPlaneCollection = new ClippingPlaneCollection(
      {
        modelMatrix,
        planes: [
          new ClippingPlane(new Cartesian3(1.0, 0.0, 0.0), -dimX),
          new ClippingPlane(new Cartesian3(-1.0, 0.0, 0.0), -dimX),
          new ClippingPlane(new Cartesian3(0.0, 1.0, 0.0), -dimY),
          new ClippingPlane(new Cartesian3(0.0, -1.0, 0.0), -dimY),
          new ClippingPlane(new Cartesian3(0.0, 0.0, -1.0), -dimZ),
        ],
        edgeWidth: 1.0,
        edgeColor: Color.WHITE,
        enabled: true,
      },
    );
  }

  updateBox(
    boxSize: Cartesian3,
    projectPosition: Cartesian3,
    showTexture: boolean,
  ): void {
    Cartesian3.clone(boxSize, this.boxSize);
    this.showTexture = showTexture;
    const wgs84Position = Projection.transform(
      wgs84Projection,
      this.projection,
      [projectPosition.x, projectPosition.y, projectPosition.z],
    );
    this.updatePosition(wgs84Position);
  }

  getProjectPosition(): Cartesian3 {
    const projectPosition = Cartesian3.fromArray(
      Projection.transform(
        this.projection,
        mercatorProjection,
        cartesianToMercator(this.position),
      ),
    );
    projectPosition.z += this.boxSize.z / 2;
    return projectPosition;
  }

  updatePosition(position: Coordinate): void {
    this.position = fromTopCenterPosition(
      position,
      this.boxSize.z,
      this.position,
    );
    Matrix4.setTranslation(modelMatrix, this.position, modelMatrix);
    this.updateClippingPlaner();
  }

  translatePosition(position: Coordinate): void {
    this.updatePosition(Projection.mercatorToWgs84(position, false));
    this.projectPosition.value = this.getProjectPosition();
  }

  protected _getOptionsFromFeature(feature: Feature): BoxTerrainOptions {
    const options: BoxTerrainOptions = super._getOptionsFromFeature(feature);
    // legacy: features exported before v4.1.0 store the position as ECEF cartesian of the box center.
    // A WGS84 position would require a height of more than 1000 km to reach this magnitude.
    if (
      isNumberArray(options.position, 3) &&
      Cartesian3.magnitude(Cartesian3.fromArray(options.position)) > 1e6
    ) {
      const depth = isNumberArray(options.boxSize, 3)
        ? options.boxSize[2]
        : BoxTerrainMode.getDefaultOptions().boxSize[2];
      options.position = toTopCenterPosition(
        Cartesian3.fromArray(options.position),
        depth,
      );
    }
    return options;
  }

  toOptions(): BoxTerrainOptions {
    const position = toTopCenterPosition(this.position, this.boxSize.z);
    return omitDefaultValues<BoxTerrainOptions>(
      {
        position: position ? roundWgs84Coordinate(position) : undefined,
        boxSize: [this.boxSize.x, this.boxSize.y, this.boxSize.z],
        showTexture: this.showTexture,
      },
      BoxTerrainMode.getDefaultOptions(),
    );
  }

  fromOptions(options: BoxTerrainOptions): void {
    if (
      isNumberArray(options.boxSize, 3) &&
      options.boxSize[0] > 0 &&
      options.boxSize[1] > 0
    ) {
      this.boxSize = Cartesian3.fromArray(options.boxSize);
    }
    this.showTexture = parseBoolean(options.showTexture, this.showTexture);
    if (isNumberArray(options.position, 2, 3)) {
      this.position = fromTopCenterPosition(options.position, this.boxSize.z);
      // e.g. zoom to of a category item uses the project position before the mode is activated
      this.projectPosition.value = this.getProjectPosition();
      // a given position places the box directly, it does not follow the mouse
      this._interaction.pin();
    }
  }

  deactivate(): void {
    if (this._active) {
      super.deactivate();
      this._removeInteraction();
      this._entities.forEach((entity) =>
        this.layer?.removeEntityById(entity.id),
      );
      this.app.maps.clippingObjectManager.clearExclusiveClippingObjects(true);
      this._clippingObject = undefined;
    }
  }
}

export default BoxTerrainMode;
