import { Container, Graphics, Rectangle, Sprite, Text, Texture } from "pixi.js";
import { TableCamera } from "./table-camera";
interface HandState { x: number; z: number; height: number; pose: string; }

const FACE_COLOR = "#f9ba94";

export interface OpponentControls { eyeAngle: number; gaze: { x: number; y: number; }; }

export class Opponent {
  private readonly nameLabel = new Text({
    text: "",
    style: { fontFamily: "sans-serif", fontSize: 18, fill: "#fff8eb", align: "center" },
  });
  private readonly face: Container;
  private readonly hand: Container;
  private readonly eyes: Container;
  private readonly pupils: Graphics[];
  private readonly grippingHand: Sprite;
  private readonly openHand: Sprite;
  private readonly handScale: number;

  constructor(scene: Container, handSheet: Texture, private readonly camera: TableCamera) {
    const opponentFace = new Container();
    const faceOutline = new Graphics()
      .moveTo(0, -76)
      .bezierCurveTo(-48, -76, -64, -48, -61, -8)
      .bezierCurveTo(-59, 28, -42, 65, -16, 76)
      .quadraticCurveTo(0, 83, 16, 76)
      .bezierCurveTo(42, 65, 59, 28, 61, -8)
      .bezierCurveTo(64, -48, 48, -76, 0, -76)
      .closePath()
      .fill(FACE_COLOR);
    const hair = new Graphics()
      .moveTo(-61, -8)
      .bezierCurveTo(-73, -61, -48, -88, 0, -88)
      .bezierCurveTo(48, -88, 73, -61, 61, -8)
      .lineTo(50, -37)
      .quadraticCurveTo(35, -40, 23, -54)
      .lineTo(12, -40)
      .lineTo(6, -54)
      .quadraticCurveTo(-15, -39, -39, -40)
      .lineTo(-50, -33)
      .closePath()
      .fill("#302b29");
    const eyebrows = new Graphics();
    for (const side of [-1, 1]) {
      eyebrows
        .moveTo(13 * side, -17)
        .quadraticCurveTo(29 * side, -24, 45 * side, -18)
        .stroke({ width: 2, color: "#28333e", cap: "round" });
    }
    const nose = new Graphics()
      .moveTo(8, 28)
      .quadraticCurveTo(2, 33, -5, 29)
      .stroke({ width: 1, color: "#28333e", cap: "round" });
    const mouth = new Graphics()
      .moveTo(-18, 47)
      .quadraticCurveTo(0, 51, 18, 47)
      .stroke({ width: 1, color: "#28333e", cap: "round" });
    const opponentEyes = new Container();
    opponentFace.addChild(
      faceOutline,
      hair,
      eyebrows,
      nose,
      mouth,
      opponentEyes,
    );
    const pupils: Graphics[] = [];
    for (const eyeX of [-29, 29]) {
      const eye = new Container();
      // Keep the outer tip at mid-height and mirror the shorter inner slope.
      const inward = -Math.sign(eyeX);
      const eyelid = () =>
        new Graphics()
          .moveTo(-30 * inward, 0)
          .bezierCurveTo(-17 * inward, -7, 6 * inward, -9, 18 * inward, -9)
          .quadraticCurveTo(25 * inward, -3, 30 * inward, 9)
          .bezierCurveTo(10 * inward, 9, -12 * inward, 8, -30 * inward, 0)
          .closePath();
      //const white = eyelid().fill("#fff8eb");
      // Keep the iris, central pupil, and catchlight together during gaze shifts.
      const pupil = new Graphics()
        .circle(0, 0, 13)
        .fill("#244424")
        .circle(0, 0, 5)
        .fill("#000000")
        .circle(-3, -3, 2)
        .fill("#ffffff");
      const mask = eyelid().fill("#ffffff");
      const outline = new Graphics()
        .moveTo(-30 * inward, 0)
        .bezierCurveTo(-17 * inward, -7, 6 * inward, -9, 18 * inward, -9)
        .quadraticCurveTo(25 * inward, -3, 30 * inward, 9)
        .stroke({
          width: 1,
          color: "#28333e",
          //join: "miter",
        });
      pupil.mask = mask;
      pupils.push(pupil);
      eye.addChild(/*white,*/ pupil, mask, outline);
      eye.position.set(eyeX, 0);
      eye.scale.set(0.5);
      opponentEyes.addChild(eye);
    }

    // Both poses share one image; frames exclude the neighboring pose.
    const grippingHand = new Sprite(
      new Texture({
        source: handSheet.source,
        frame: new Rectangle(160, 60, 480, 735),
      }),
    );
    const openHand = new Sprite(
      new Texture({
        source: handSheet.source,
        frame: new Rectangle(840, 60, 910, 740),
      }),
    );
    // Align each middle fingertip with the table-height control's origin.
    grippingHand.pivot.set(275, 725);
    openHand.pivot.set(435, 735);
    // Enlarge both poses equally while preserving their relative sizes.
    const handScale =
      (0.095 * 0.6 * 2 * 250 * 1.15 * 1.44) / grippingHand.width;
    const opponentHand = new Container();
    // Keep the hand above cards resting on the table.
    opponentHand.zIndex = 1;
    opponentHand.addChild(grippingHand, openHand);
    scene.addChild(opponentFace, opponentHand);
    this.nameLabel.anchor.set(0.5, 1);
    this.nameLabel.position.set(0, -100);
    opponentFace.addChild(this.nameLabel);
    this.face = opponentFace;
    this.hand = opponentHand;
    this.eyes = opponentEyes;
    this.pupils = pupils;
    this.grippingHand = grippingHand;
    this.openHand = openHand;
    this.handScale = handScale;
  }

  setDisplayName(name: string | null): void {
    this.nameLabel.text = name ?? "";
  }

  draw(viewProgress: number, controls: OpponentControls, hand: HandState) {
    const { face: opponentFace, hand: opponentHand, eyes: opponentEyes, pupils, grippingHand, openHand, handScale } = this;
    const { tableViewTilt, opponentFocalLength, tableFocalLength, tableOffsetY, tableCenterDistance, cameraHeight, size: APP_SIZE, project } = this.camera;
    const { eyeAngle, gaze: target } = controls;
    const { pose: handPose, height: handHeight, x: handX, z: handZ } = hand;
    grippingHand.visible = handPose === "grip";
    openHand.visible = handPose === "open";
    // Positive angles raise both outer corners; negative angles lower them.
    for (const [index, eye] of opponentEyes.children.entries()) {
      eye.rotation = (-Math.sign(eye.x) * eyeAngle * Math.PI) / 180;
      // Keep gaze direction independent of the eyelid angle, clipped to the eye opening.
      const cosine = Math.cos(eye.rotation);
      const sine = Math.sin(eye.rotation);
      const inwardOffset = -Math.sign(eye.x) * 4;
      const gazeX = target.x + inwardOffset;

      pupils[index].position.set(
        gazeX * cosine + target.y * sine,
        -gazeX * sine + target.y * cosine,
      );
    }
    const tilt = tableViewTilt * viewProgress;
    const focalLength =
      opponentFocalLength +
      (tableFocalLength - opponentFocalLength) * viewProgress;
    const offsetY =
      APP_SIZE / 2 + (tableOffsetY - APP_SIZE / 2) * viewProgress;

    for (const [graphic, x, z, height] of [
      [opponentFace, 0, tableCenterDistance + 1.2, 0.85],
      [
        opponentHand,
        handX,
        handZ,
        handHeight,
      ],
    ] as const) {
      const [screenX, screenY] = project(x, z, tilt, height);
      const depth =
        z * Math.cos(tilt) + (cameraHeight - height) * Math.sin(tilt);
      graphic.position.set(
        APP_SIZE / 2 + screenX * focalLength,
        screenY * focalLength + offsetY,
      );
      const avatarScale = graphic === opponentHand ? handScale : 1;
      graphic.scale.set((focalLength / depth / 250) * avatarScale);
      graphic.visible = viewProgress < 1;
    }
  }
}
