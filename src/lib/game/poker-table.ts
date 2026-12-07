import { Container, Graphics } from "pixi.js";
import { TableCamera } from "./table-camera";

export class PokerTable {
  private readonly table = new Graphics();
  private readonly bettingZone = new Graphics();

  constructor(scene: Container, private readonly camera: TableCamera) {
    this.table.position.set(camera.size / 2, 0);
    this.bettingZone.position.set(camera.size / 2, 0);
    scene.addChild(this.table, this.bettingZone);
  }

  draw(viewProgress: number) {
    const { table, bettingZone } = this;
    const { projectSquare } = this.camera;
    table.clear().poly(projectSquare(1, viewProgress)).fill("#315844");
    // Project a constant-width border on the table plane, not a screen-space stroke.
    const borderWidth = 0.025;
    const outer = projectSquare(0.5 + borderWidth / 2, viewProgress);
    const inner = projectSquare(0.5 - borderWidth / 2, viewProgress);

    bettingZone.clear();
    for (let corner = 0; corner < 4; corner++) {
      const current = corner * 2;
      const next = ((corner + 1) % 4) * 2;
      bettingZone
        .poly([
          outer[current],
          outer[current + 1],
          outer[next],
          outer[next + 1],
          inner[next],
          inner[next + 1],
          inner[current],
          inner[current + 1],
        ])
        .fill("#bbaa33");
    }
  }
}
