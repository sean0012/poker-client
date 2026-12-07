export class TableCamera {
  readonly cameraHeight = 0.9;
  readonly tableCenterDistance = 1.46;
  readonly tableViewTilt = (70 * Math.PI) / 180;
  readonly opponentFocalLength = 598;
  readonly tableFocalLength: number;
  readonly tableOffsetY: number;

  constructor(readonly size = 900) {
    const farY = this.project(0, this.tableCenterDistance + 1, this.tableViewTilt)[1];
    const nearY = this.project(0, this.tableCenterDistance - 1, this.tableViewTilt)[1];
    this.tableFocalLength = size / (nearY - farY);
    this.tableOffsetY = -farY * this.tableFocalLength;
  }

  project = (x: number, z: number, tilt: number, height = 0) => {
    const relativeHeight = this.cameraHeight - height;
    const depth = z * Math.cos(tilt) + relativeHeight * Math.sin(tilt);
    return [
      x / depth,
      (relativeHeight * Math.cos(tilt) - z * Math.sin(tilt)) / depth,
    ];
  };

  projectSquare = (halfSize: number, viewProgress: number) => {
    const { tableViewTilt, opponentFocalLength, tableFocalLength, tableOffsetY, tableCenterDistance, size: APP_SIZE, project } = this;
    const tilt = tableViewTilt * viewProgress;
    const focalLength =
      opponentFocalLength +
      (tableFocalLength - opponentFocalLength) * viewProgress;
    const offsetY =
      APP_SIZE / 2 + (tableOffsetY - APP_SIZE / 2) * viewProgress;

    return [
      [-halfSize, tableCenterDistance + halfSize],
      [halfSize, tableCenterDistance + halfSize],
      [halfSize, tableCenterDistance - halfSize],
      [-halfSize, tableCenterDistance - halfSize],
    ].flatMap(([x, z]) => {
      const [screenX, screenY] = project(x, z, tilt);
      return [screenX * focalLength, screenY * focalLength + offsetY];
    });
  };
}
