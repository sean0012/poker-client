import { Container, Graphics } from "pixi.js";
import { ChipStackRenderer } from "./chip-stack-renderer";
import { TableCamera } from "./table-camera";

export class InitialChipStacks {
  private readonly own = new Graphics();
  private readonly opponent = new Graphics();
  private readonly renderer: ChipStackRenderer;

  constructor(scene: Container, private readonly camera: TableCamera) {
    this.renderer = new ChipStackRenderer(camera);
    this.own.position.set(camera.size / 2, 0);
    this.opponent.position.set(camera.size / 2, 0);
    scene.addChild(this.opponent, this.own);
  }

  draw(viewProgress: number, ownCount: number, opponentCount: number): void {
    this.own.clear();
    this.opponent.clear();
    this.own.visible = viewProgress === 1;
    this.opponent.visible = viewProgress === 0;
    if (this.own.visible) this.drawStacks(this.own, ownCount, -1, viewProgress);
    if (this.opponent.visible) this.drawStacks(this.opponent, opponentCount, 1, viewProgress);
  }

  private drawStacks(graphics: Graphics, count: number, side: 1 | -1, progress: number): void {
    const stacks = Math.ceil(count / 10);
    // Keep ten chips per stack, with the remainder in the last stack.
    // Mirror the layout for each player's side of the table.
    const positions = Array.from({ length: stacks }, (_, index) => ({
      x: -side * (0.15 + (index % 6) * 0.14),
      z: this.camera.tableCenterDistance + side * (0.92 - Math.floor(index / 6) * 0.14),
      count: Math.min(10, count - index * 10),
    }));
    positions.sort((a, b) => b.z - a.z);
    for (const stack of positions) {
      this.renderer.draw(graphics, stack.x, stack.z, stack.count, progress);
    }
  }
}
