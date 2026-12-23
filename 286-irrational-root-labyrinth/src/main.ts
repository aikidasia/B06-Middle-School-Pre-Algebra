import Phaser from 'phaser';
import { GameAudio } from './audio';
import { PuzzleOverlay } from './ui/PuzzleOverlay';
import { BootScene } from './scenes/BootScene';
import { LabyrinthScene } from './scenes/LabyrinthScene';

// Phaser 4 TileSprite hardware-repeat mipmap seam fix
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

const audio = new GameAudio();
let game: Phaser.Game;

function getLabyrinthScene(): LabyrinthScene | null {
  if (!game) return null;
  return (game.scene.getScene('LabyrinthScene') as LabyrinthScene) ?? null;
}

const ui = new PuzzleOverlay(audio, {
  onStartGame: () => getLabyrinthScene()?.startGame(),
  onRootSolved: (id, bonus) => getLabyrinthScene()?.onPuzzleSolved(id, bonus),
  onVaultSolved: (id, bonus) => getLabyrinthScene()?.onPuzzleSolved(id, bonus),
  onMistakeAlertGolem: () => getLabyrinthScene()?.alertNearestGolem(),
  onClosePuzzle: () => getLabyrinthScene()?.onClosePuzzle(),
  onInteractClick: () => getLabyrinthScene()?.inspectNearest(),
  onNextChamber: () => getLabyrinthScene()?.nextChamber(),
  onRetryChamber: () => getLabyrinthScene()?.retryChamber(),
  onPlayAgain: () => getLabyrinthScene()?.startGame(),
});

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#0b1215',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  callbacks: {
    postBoot: (bootedGame: Phaser.Game) => {
      enableTileSpriteHardwareRepeat(bootedGame);
      bootedGame.registry.set('audio', audio);
      bootedGame.registry.set('ui', ui);

      const canvas = bootedGame.canvas;
      if (canvas) {
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
        });
      }
    },
  },
  scene: [BootScene, LabyrinthScene],
};

game = new Phaser.Game(config);
