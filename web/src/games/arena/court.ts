import Phaser from "phaser";
import type { Arena } from "../types";
export async function start(canvas: HTMLCanvasElement, state: () => Arena) {
  class Court extends Phaser.Scene {
    private ink!: Phaser.GameObjects.Graphics;
    create() {
      this.ink = this.add.graphics();
    }
    update() {
      const a = state(),
        g = this.ink.clear();
      g.fillStyle(0x247876)
        .fillRect(0, 440, 500, 60)
        .lineStyle(3, 0xffffff)
        .lineBetween(0, 440, 500, 440)
        .lineBetween(250, 285, 250, 500);
      for (let y = 290; y < 420; y += 10)
        g.lineStyle(2, 0xc3ccff).lineBetween(244, y, 256, y);
      a.Players.forEach((p, i) => {
        const x = p.X * 5,
          d = i ? -1 : 1;
        g.lineStyle(9, 0xe4e8ff)
          .lineBetween(x, 404, x - 13, 437)
          .lineBetween(x, 404, x + 14, 437)
          .lineBetween(x, 382, x + 27 * d, 358);
        g.fillStyle(i ? 0x66c4ff : 0xff658e)
          .fillRoundedRect(x - 17, 367, 34, 45, 9)
          .fillCircle(x, 349, 16);
        g.lineStyle(5, 0xffdd9e).strokeEllipse(x + 35 * d, 342, 23, 34);
      });
      const x = a.Ball.X * 5,
        y = a.Ball.Y * 5;
      g.fillStyle(0xffffff)
        .fillTriangle(x, y, x - 10, y - 20, x + 10, y - 20)
        .fillStyle(0xffdf75)
        .fillCircle(x, y, 6);
    }
  }
  const game = new Phaser.Game({
    canvas,
    width: 500,
    height: 500,
    type: Phaser.CANVAS,
    backgroundColor: "#171c39",
    audio: { noAudio: true },
    banner: false,
    scene: Court,
    input: { keyboard: false, mouse: false, touch: false },
  });
  return () => game.destroy(false);
}
