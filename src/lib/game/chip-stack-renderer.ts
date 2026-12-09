import { Graphics } from "pixi.js";
import { TableCamera } from "./table-camera";
const CHIP_RADIUS = 0.095 * 0.6;
const CHIP_THICKNESS = 0.009;

function requireChipCount(count: number): void {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new RangeError("Chip count must be a non-negative safe integer.");
  }
}

const CHIP_COLOR = "#393939";
const CHIP_COLOR_SIDE = "#202020";

export class ChipStackRenderer {
  constructor(private readonly camera: TableCamera) { }

  draw(
    graphics: Graphics,
    centerX: number,
    centerZ: number,
    count: number,
    viewProgress: number,
    baseHeight = 0,
    rotations: readonly number[] = [],
  ) {
    requireChipCount(count);
    const { tableViewTilt, opponentFocalLength, tableFocalLength, tableOffsetY, size: APP_SIZE, project } = this.camera;
    const radius = CHIP_RADIUS;
    const tilt = tableViewTilt * viewProgress;
    const focalLength =
      opponentFocalLength +
      (tableFocalLength - opponentFocalLength) * viewProgress;
    const offsetY =
      APP_SIZE / 2 + (tableOffsetY - APP_SIZE / 2) * viewProgress;
    const point = (angle: number, height: number, ringRadius = radius) => {
      const [x, y] = project(
        centerX + Math.cos(angle) * ringRadius,
        centerZ + Math.sin(angle) * ringRadius,
        tilt,
        height,
      );
      return [x * focalLength, y * focalLength + offsetY];
    };
    this.drawProjected(graphics, count, baseHeight, point, undefined, rotations);
  }

  private drawProjected(
    graphics: Graphics,
    count: number,
    baseHeight: number,
    point: (angle: number, height: number, radius?: number) => number[],
    heightOffset: (index: number) => number = () => 0,
    rotations: readonly number[] = [],
  ): void {
    const radius = CHIP_RADIUS;
    const thickness = CHIP_THICKNESS;
    const segments = 48;
    const ring = (height: number, ringRadius = radius) =>
      Array.from({ length: segments }, (_, index) =>
        point((index * Math.PI * 2) / segments, height, ringRadius),
      ).flat();

    // Draw cylinders from bottom to top using the table's camera.
    for (let chip = 0; chip < count; chip++) {
      const bottom = baseHeight + chip * thickness + heightOffset(chip);
      const top = bottom + thickness;
      const turn = Math.PI * 2;
      const rotation = ((rotations[chip] ?? 0) % turn + turn) % turn;
      const step = turn / segments;
      // The near half of each cylinder forms its visible side wall.
      for (let segment = Math.floor((Math.PI - rotation) / step); segment < Math.ceil((turn - rotation) / step); segment++) {
        const angle = Math.max(Math.PI, segment * step + rotation);
        const nextAngle = Math.min(turn, (segment + 1) * step + rotation);
        if (nextAngle <= angle) continue;
        graphics
          .poly([
            ...point(angle, bottom),
            ...point(nextAngle, bottom),
            ...point(nextAngle, top),
            ...point(angle, top),
          ])
          .fill(((segment % 8) + 8) % 8 < 3 ? "#eee8dc" : CHIP_COLOR_SIDE);
      }
      graphics.poly(ring(top)).fill(CHIP_COLOR).stroke({
        width: 1,
        color: CHIP_COLOR_SIDE,
      });
      // Continue the side stripes halfway across the top rim.
      for (let segment = 0; segment < segments; segment++) {
        if (segment % 8 >= 3) continue;
        const angle = segment * step + rotation;
        const nextAngle = (segment + 1) * step + rotation;
        graphics
          .poly([
            ...point(angle, top),
            ...point(nextAngle, top),
            ...point(nextAngle, top, radius * 0.83),
            ...point(angle, top, radius * 0.83),
          ])
          .fill("#eee8dc");
      }
      graphics.poly(ring(top, radius * 0.72)).stroke({
        width: 1,
        color: "#eee8dc",
      });
    }
  }
}
