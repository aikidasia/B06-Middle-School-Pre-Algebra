(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-BV68mH/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-BV68mH/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/VaultScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/math/inequalities.ts
  var ARTIFACTS = [
    { name: "Emerald Prism", frame: 0 },
    { name: "Solar Astrolabe", frame: 1 },
    { name: "Sapphire Tesseract", frame: 2 },
    { name: "Obsidian Crown", frame: 3 }
  ];
  function formatOpSymbol(op) {
    switch (op) {
      case "<":
        return "<";
      case ">":
        return ">";
      case "<=":
        return "\u2264";
      case ">=":
        return "\u2265";
    }
  }
  function flipOp(op) {
    switch (op) {
      case "<":
        return ">";
      case ">":
        return "<";
      case "<=":
        return ">=";
      case ">=":
        return "<=";
    }
  }
  function opIsClosed(op) {
    return op === "<=" || op === ">=";
  }
  function opDirection(op) {
    return op === "<" || op === "<=" ? "left" : "right";
  }
  function formatLeftStep0(form, coeff, constant) {
    const varPart = form === "mul" ? coeff === -1 ? "-x" : `${coeff}x` : coeff < 0 ? `x / (${coeff})` : `x / ${coeff}`;
    const sign = constant >= 0 ? "+" : "\u2212";
    return `${varPart} ${sign} ${Math.abs(constant)}`;
  }
  function formatLeftStep1(form, coeff) {
    if (form === "mul") {
      return coeff === -1 ? "-x" : `${coeff}x`;
    }
    return coeff < 0 ? `x / (${coeff})` : `x / ${coeff}`;
  }
  function shuffleWithSeed(items, seed) {
    const arr = [...items];
    let s = seed >>> 0;
    for (let i = arr.length - 1; i > 0; i--) {
      s = s * 1664525 + 1013904223 >>> 0;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function buildStep1Choices(form, coeff, constant, seed) {
    const absB = Math.abs(constant);
    const absA = Math.abs(coeff);
    const correctLabel = constant > 0 ? `\u2212 ${absB}` : `+ ${absB}`;
    const wrongSignLabel = constant > 0 ? `+ ${absB}` : `\u2212 ${absB}`;
    const prematureStep2Label = form === "mul" ? coeff < 0 ? `\xF7 (${coeff})` : `\xF7 ${coeff}` : coeff < 0 ? `\xD7 (${coeff})` : `\xD7 ${coeff}`;
    let fourthLabel = constant > 0 ? `\u2212 ${absA}` : `+ ${absA}`;
    if (fourthLabel === correctLabel || fourthLabel === wrongSignLabel) {
      fourthLabel = constant > 0 ? `\u2212 ${absB + 2}` : `+ ${absB + 2}`;
    }
    const raw = [
      {
        id: "s1-correct",
        label: correctLabel,
        isCorrect: true,
        hint: ""
      },
      {
        id: "s1-wrong-sign",
        label: wrongSignLabel,
        isCorrect: false,
        hint: constant > 0 ? `Use the inverse of + ${absB}: subtract ${absB} from both sides.` : `Use the inverse of \u2212 ${absB}: add ${absB} to both sides.`
      },
      {
        id: "s1-premature",
        label: prematureStep2Label,
        isCorrect: false,
        hint: `Isolate the variable term first by undoing ${constant > 0 ? `+ ${absB}` : `\u2212 ${absB}`}.`
      },
      {
        id: "s1-wrong-num",
        label: fourthLabel,
        isCorrect: false,
        hint: `Cancel the constant term (${constant > 0 ? `+ ${absB}` : `\u2212 ${absB}`}) first.`
      }
    ];
    return shuffleWithSeed(raw, seed);
  }
  function buildStep2Choices(form, coeff, seed) {
    const absA = Math.abs(coeff);
    const isNeg = coeff < 0;
    if (form === "mul") {
      const correctLabel = isNeg ? `\xF7 (${coeff})` : `\xF7 ${coeff}`;
      const flippedSignLabel = isNeg ? `\xF7 ${absA}` : `\xF7 (-${absA})`;
      const wrongOpLabel = isNeg ? `\xD7 (${coeff})` : `\xD7 ${coeff}`;
      const addSubLabel = isNeg ? `+ ${absA}` : `\u2212 ${absA}`;
      const raw = [
        {
          id: "s2-correct",
          label: correctLabel,
          isCorrect: true,
          isNegativeFactor: isNeg,
          hint: ""
        },
        {
          id: "s2-wrong-sign",
          label: flippedSignLabel,
          isCorrect: false,
          hint: isNeg ? `Divide by the full negative coefficient (${coeff}) to get +x.` : `The coefficient is positive ${coeff}, so divide by +${coeff}.`
        },
        {
          id: "s2-wrong-op",
          label: wrongOpLabel,
          isCorrect: false,
          hint: `${coeff}x means ${coeff} times x \u2014 divide both sides by ${coeff}.`
        },
        {
          id: "s2-add-sub",
          label: addSubLabel,
          isCorrect: false,
          hint: `Undo multiplication by ${coeff} with division, not addition/subtraction.`
        }
      ];
      return shuffleWithSeed(raw, seed + 17);
    } else {
      const correctLabel = isNeg ? `\xD7 (${coeff})` : `\xD7 ${coeff}`;
      const flippedSignLabel = isNeg ? `\xD7 ${absA}` : `\xD7 (-${absA})`;
      const wrongOpLabel = isNeg ? `\xF7 (${coeff})` : `\xF7 ${coeff}`;
      const addSubLabel = isNeg ? `+ ${absA}` : `\u2212 ${absA}`;
      const raw = [
        {
          id: "s2-correct",
          label: correctLabel,
          isCorrect: true,
          isNegativeFactor: isNeg,
          hint: ""
        },
        {
          id: "s2-wrong-sign",
          label: flippedSignLabel,
          isCorrect: false,
          hint: isNeg ? `Multiply by the negative denominator (${coeff}) to isolate +x.` : `The denominator is positive ${coeff}, so multiply by +${coeff}.`
        },
        {
          id: "s2-wrong-op",
          label: wrongOpLabel,
          isCorrect: false,
          hint: `x / (${coeff}) is division \u2014 multiply both sides by ${coeff}.`
        },
        {
          id: "s2-add-sub",
          label: addSubLabel,
          isCorrect: false,
          hint: `Undo division by ${coeff} with multiplication, not addition/subtraction.`
        }
      ];
      return shuffleWithSeed(raw, seed + 29);
    }
  }
  function createPuzzle(spec, vaultIndex, isEcho, seed) {
    const { form, coeff, constant, solution, initialOp } = spec;
    const rhsAfterStep1 = form === "mul" ? coeff * solution : solution / coeff;
    const rhs = rhsAfterStep1 + constant;
    const needsFlip = coeff < 0;
    const finalOp = needsFlip ? flipOp(initialOp) : initialOp;
    const artifact = ARTIFACTS[Math.floor(vaultIndex / 2) % ARTIFACTS.length];
    return {
      id: `${isEcho ? "echo" : "vault"}-${vaultIndex}-${seed}`,
      vaultIndex,
      artifactName: isEcho ? "Cipher Echo Prism" : artifact.name,
      artifactFrame: artifact.frame,
      isEcho,
      form,
      coeff,
      constant,
      rhs,
      initialOp,
      rhsAfterStep1,
      solution,
      needsFlip,
      finalOp,
      isClosedEndpoint: opIsClosed(finalOp),
      step1Choices: buildStep1Choices(form, coeff, constant, seed),
      step2Choices: buildStep2Choices(form, coeff, seed)
    };
  }
  var CURATED_FIRST_RUN = [
    // Vault 1: Emerald Prism
    { form: "mul", coeff: -4, constant: 7, solution: -4, initialOp: "<=" },
    // -4x + 7 <= 23 -> x >= -4
    { form: "mul", coeff: 3, constant: -5, solution: 4, initialOp: ">" },
    // 3x - 5 > 7 -> x > 4
    // Vault 2: Solar Astrolabe
    { form: "mul", coeff: -2, constant: -5, solution: -7, initialOp: ">" },
    // -2x - 5 > 9 -> x < -7
    { form: "div", coeff: -2, constant: 3, solution: -6, initialOp: "<=" },
    // x/(-2) + 3 <= 6 -> x >= -6
    // Vault 3: Sapphire Tesseract
    { form: "mul", coeff: 4, constant: 9, solution: -4, initialOp: ">=" },
    // 4x + 9 >= -7 -> x >= -4
    { form: "mul", coeff: -5, constant: 12, solution: 3, initialOp: "<" },
    // -5x + 12 < -3 -> x > 3
    // Vault 4: Obsidian Crown
    { form: "div", coeff: -3, constant: -2, solution: 6, initialOp: ">=" },
    // x/(-3) - 2 >= -4 -> x <= 6
    { form: "mul", coeff: -3, constant: -8, solution: -6, initialOp: "<" }
    // -3x - 8 < 10 -> x > -6
  ];
  var OPS = ["<", ">", "<=", ">="];
  function buildHeistDeck(runNumber) {
    if (runNumber === 1) {
      return CURATED_FIRST_RUN.map(
        (spec, idx) => createPuzzle(spec, idx, false, 100 + idx * 31)
      );
    }
    const deck = [];
    const patternNeg = [true, false, true, true, false, true, true, false];
    const patternDiv = [false, false, false, true, false, false, true, false];
    let s = runNumber * 7919 + 42 >>> 0;
    const rand = (min, max) => {
      s = s * 1664525 + 1013904223 >>> 0;
      return min + s % (max - min + 1);
    };
    for (let i = 0; i < 8; i++) {
      const isNeg = patternNeg[i];
      const isDiv = patternDiv[i];
      const op = OPS[rand(0, 3)];
      let constant = rand(2, 12) * (rand(0, 1) === 0 ? 1 : -1);
      if (isDiv) {
        const dMag = rand(2, 3);
        const coeff = isNeg ? -dMag : dMag;
        const rhs1 = rand(1, 2) * (rand(0, 1) === 0 ? 1 : -1);
        const solution = coeff * rhs1;
        deck.push(
          createPuzzle(
            { form: "div", coeff, constant, solution, initialOp: op },
            i,
            false,
            s + i * 19
          )
        );
      } else {
        const aMag = rand(2, 5);
        const coeff = isNeg ? -aMag : aMag;
        const solution = rand(-7, 7);
        if (Math.abs(constant) === aMag) constant += 2;
        deck.push(
          createPuzzle(
            { form: "mul", coeff, constant, solution, initialOp: op },
            i,
            false,
            s + i * 23
          )
        );
      }
    }
    return deck;
  }
  function buildCipherEchoPuzzle(echoCount, vaultIndex) {
    const pool = [
      { form: "mul", coeff: -6, constant: 5, solution: 2, initialOp: ">=" },
      // -6x + 5 >= -7 -> x <= 2
      { form: "div", coeff: -2, constant: -4, solution: 8, initialOp: "<" },
      // x/(-2) - 4 < -8 -> x > 8
      { form: "mul", coeff: -3, constant: 11, solution: 5, initialOp: "<=" },
      // -3x + 11 <= -4 -> x >= 5
      { form: "div", coeff: -4, constant: 6, solution: -8, initialOp: ">" },
      // x/(-4) + 6 > 8 -> x < -8
      { form: "mul", coeff: -5, constant: -7, solution: -3, initialOp: "<" }
      // -5x - 7 < 8 -> x > -3
    ];
    const spec = pool[echoCount % pool.length];
    return createPuzzle(spec, vaultIndex, true, 900 + echoCount * 53);
  }
  function diagnoseLaserMiss(puzzle, chosenOp, chosenClosed) {
    const signMatches = chosenOp === puzzle.finalOp;
    const endpointMatches = chosenClosed === puzzle.isClosedEndpoint;
    if (!signMatches) {
      if (puzzle.needsFlip) {
        return puzzle.form === "mul" ? `Divided by a negative (${puzzle.coeff}) \u2014 flip the sign!` : `Multiplied by a negative (${puzzle.coeff}) \u2014 flip the sign!`;
      }
      return puzzle.form === "mul" ? `Divided by a positive (${puzzle.coeff}) \u2014 keep the original sign!` : `Multiplied by a positive (${puzzle.coeff}) \u2014 keep the original sign!`;
    }
    if (!endpointMatches) {
      return puzzle.isClosedEndpoint ? `Use a CLOSED dot (\u25CF) for ${formatOpSymbol(puzzle.finalOp)}!` : `Use an OPEN circle (\u25CB) for ${formatOpSymbol(puzzle.finalOp)}!`;
    }
    return "Optical lock misaligned \u2014 check sign and endpoint!";
  }

  // src/scenes/VaultScene.ts
  var VaultScene = class extends import_phaser.default.Scene {
    bgImage;
    ambientGfx;
    railContainer;
    railGfx;
    railLabels = [];
    laserGfx;
    vfxGfx;
    flipBannerText;
    dialSprite;
    sealSprite;
    artifactSprite;
    echoSprite;
    sparks = [];
    elapsed = 0;
    // Rail geometry (updated in layout())
    railCenterX = 640;
    railCenterY = 390;
    railHalfWidth = 340;
    minTick = -10;
    maxTick = 10;
    // Visual state synced from controller
    currentStage = "step1";
    isTitle = true;
    isEchoMode = false;
    dialValue = 0;
    dialTargetValue = 0;
    aimDir = "right";
    chosenClosed = true;
    artifactFrame = 0;
    sealUnlocked = false;
    flipAnimProgress = 0;
    // >0 while flipping 180°
    flipAnimActive = false;
    // Active laser shot visual
    activeLaser = {
      active: false,
      hit: false,
      dir: "right",
      value: 0,
      closed: true,
      timer: 0,
      duration: 1
    };
    endpointFlashTimer = 0;
    mirrorSweepProgress = 0;
    resizeHandler;
    constructor() {
      super({ key: "VaultScene" });
    }
    preload() {
      this.load.image("vault_chamber", "assets/backgrounds/vault_chamber.png");
      this.load.image("locksmith_dial", "assets/sprites/locksmith_dial.png");
      this.load.image("cipher_echo_orb", "assets/sprites/cipher_echo_orb.png");
      this.load.spritesheet("vault_artifacts", "assets/sprites/vault_artifacts_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("vault_door_seal", "assets/sprites/vault_door_seal_2x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.sparks = [];
      this.railLabels = [];
      this.elapsed = 0;
      this.flipAnimActive = false;
      this.flipAnimProgress = 0;
      this.activeLaser.active = false;
      this.endpointFlashTimer = 0;
      this.bgImage = this.add.image(0, 0, "vault_chamber").setOrigin(0.5, 0.5).setDepth(0);
      this.ambientGfx = this.add.graphics().setDepth(1);
      this.sealSprite = this.add.sprite(0, 0, "vault_door_seal", 0).setDepth(3);
      this.artifactSprite = this.add.sprite(0, 0, "vault_artifacts", 0).setOrigin(0.5, 0.72).setDepth(3);
      this.echoSprite = this.add.image(0, 0, "cipher_echo_orb").setDepth(4).setVisible(false);
      this.railContainer = this.add.container(0, 0).setDepth(5);
      this.railGfx = this.add.graphics();
      this.railContainer.add(this.railGfx);
      for (let v = this.minTick; v <= this.maxTick; v += 2) {
        const lbl = this.add.text(0, 26, `${v}`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "14px",
          color: v === 0 ? "#38e8ff" : "#c9ddeb",
          fontStyle: "bold"
        }).setOrigin(0.5, 0).setShadow(0, 2, "#000000", 4);
        this.railContainer.add(lbl);
        this.railLabels.push(lbl);
      }
      this.laserGfx = this.add.graphics().setDepth(7);
      this.dialSprite = this.add.image(0, 0, "locksmith_dial").setDepth(8);
      this.vfxGfx = this.add.graphics().setDepth(10);
      this.flipBannerText = this.add.text(0, 0, "\u21C4 180\xB0 POLARITY FLIP", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "20px",
        color: "#ffd166",
        fontStyle: "bold"
      }).setOrigin(0.5, 0.5).setDepth(12).setAlpha(0).setShadow(0, 2, "#000000", 6);
      this.layout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.game.events.emit("vault-scene-ready", this);
    }
    layout(w, h) {
      if (!this.bgImage || !this.railContainer || !this.dialSprite || !this.sealSprite || !this.artifactSprite || !this.echoSprite) {
        return;
      }
      const cx = w * 0.5;
      const isCompact = h < 460;
      this.railCenterX = cx;
      this.railCenterY = isCompact ? h * 0.62 : h * 0.61;
      this.railHalfWidth = Math.min(w * 0.31, isCompact ? 250 : 365);
      const tex = this.textures.get("vault_chamber").getSourceImage();
      if (tex && tex.width > 0) {
        const scale = Math.max(w / tex.width, h / tex.height);
        this.bgImage.setPosition(cx, h * 0.5).setScale(scale);
      }
      this.railContainer.setPosition(this.railCenterX, this.railCenterY);
      this.redrawRailGraphics();
      const flankMargin = Math.max(58, (w - this.railHalfWidth * 2) * 0.25);
      const leftX = Math.max(56, this.railCenterX - this.railHalfWidth - flankMargin);
      const rightX = Math.min(w - 56, this.railCenterX + this.railHalfWidth + flankMargin);
      const sealTarget = isCompact ? 68 : Math.min(116, w * 0.1);
      this.sealSprite.setPosition(leftX, this.railCenterY).setScale(sealTarget / 256);
      const artTarget = isCompact ? 116 : Math.min(184, w * 0.145);
      this.artifactSprite.setPosition(rightX, this.railCenterY).setScale(artTarget / 512);
      this.echoSprite.setPosition(rightX, this.railCenterY).setScale(sealTarget * 0.92 / 256);
      const dialTarget = isCompact ? 54 : 74;
      this.dialSprite.setScale(dialTarget / 256);
      if (this.flipBannerText) {
        this.flipBannerText.setPosition(this.railCenterX, this.railCenterY - (isCompact ? 58 : 88));
      }
    }
    valueToLocalX(val) {
      const t = (val - this.minTick) / (this.maxTick - this.minTick);
      return -this.railHalfWidth + t * this.railHalfWidth * 2;
    }
    valueToWorldX(val) {
      return this.railCenterX + this.valueToLocalX(val);
    }
    redrawRailGraphics() {
      if (!this.railGfx) return;
      const g = this.railGfx;
      g.clear();
      const hw = this.railHalfWidth;
      const barH = 14;
      g.fillStyle(462100, 0.85);
      g.fillRoundedRect(-hw - 26, -24, (hw + 26) * 2, 74, 12);
      g.lineStyle(1.5, this.isEchoMode ? 16765286 : 6064547, 0.55);
      g.strokeRoundedRect(-hw - 26, -24, (hw + 26) * 2, 74, 12);
      g.fillStyle(4676203, 1);
      g.fillRoundedRect(-hw - 12, -barH * 0.5, (hw + 12) * 2, barH, 6);
      g.fillStyle(13032681, 0.92);
      g.fillRoundedRect(-hw - 10, -barH * 0.5 + 1.5, (hw + 10) * 2, 4, 3);
      g.fillStyle(1581870, 0.9);
      g.fillRect(-hw - 6, -1.5, (hw + 6) * 2, 3);
      const arrowColor = this.isEchoMode ? 16765286 : 10473704;
      g.fillStyle(arrowColor, 0.95);
      g.fillTriangle(-hw - 20, 0, -hw - 10, -7, -hw - 10, 7);
      g.fillTriangle(hw + 20, 0, hw + 10, -7, hw + 10, 7);
      let labelIdx = 0;
      for (let v = this.minTick; v <= this.maxTick; v++) {
        const lx = this.valueToLocalX(v);
        const isMajor = v % 2 === 0;
        const isZero = v === 0;
        const tickH = isZero ? 16 : isMajor ? 12 : 7;
        g.lineStyle(isZero ? 2.5 : isMajor ? 2 : 1.2, isZero ? 3729663 : 14216183, isMajor ? 0.95 : 0.55);
        g.beginPath();
        g.moveTo(lx, -tickH);
        g.lineTo(lx, tickH);
        g.strokePath();
        if (isMajor && this.railLabels[labelIdx]) {
          this.railLabels[labelIdx].setPosition(lx, 18);
          labelIdx++;
        }
      }
    }
    syncState(params) {
      this.isTitle = params.isTitle;
      this.currentStage = params.stage;
      this.chosenClosed = params.chosenClosed;
      this.aimDir = opDirection(params.currentOp);
      const prevEcho = this.isEchoMode;
      this.isEchoMode = Boolean(params.puzzle?.isEcho);
      if (prevEcho !== this.isEchoMode) {
        this.redrawRailGraphics();
      }
      if (params.puzzle) {
        this.artifactFrame = params.puzzle.artifactFrame;
        if (this.artifactSprite) {
          this.artifactSprite.setFrame(this.artifactFrame).setVisible(!this.isEchoMode);
        }
        if (this.echoSprite) {
          this.echoSprite.setVisible(this.isEchoMode);
        }
        if (params.stage === "align" || params.stage === "resolved") {
          this.dialTargetValue = params.puzzle.solution;
        } else {
          this.dialTargetValue = 0;
        }
      }
      if (params.stage === "step1") {
        this.sealUnlocked = false;
        this.activeLaser.active = false;
        if (this.sealSprite) this.sealSprite.setFrame(0);
      }
    }
    triggerPolarityFlip() {
      this.flipAnimActive = true;
      this.flipAnimProgress = 0;
      this.mirrorSweepProgress = 1e-3;
      for (let i = 0; i < 28; i++) {
        const rx = this.railCenterX + (Math.random() - 0.5) * this.railHalfWidth * 1.9;
        const ry = this.railCenterY + (Math.random() - 0.5) * 26;
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 190;
        this.sparks.push({
          x: rx,
          y: ry,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          size: 2.5 + Math.random() * 3.5,
          color: i % 2 === 0 ? 16765286 : 3729663
        });
      }
      if (this.flipBannerText) {
        this.flipBannerText.setAlpha(1).setScale(0.85);
        this.tweens.killTweensOf(this.flipBannerText);
        this.tweens.add({
          targets: this.flipBannerText,
          scale: 1.08,
          duration: 240,
          ease: "Back.easeOut",
          onComplete: () => {
            this.tweens.add({
              targets: this.flipBannerText,
              alpha: 0,
              duration: 950,
              delay: 450
            });
          }
        });
      }
    }
    triggerStepPulse(positive = true) {
      const color = positive ? 3729663 : 16725598;
      const x = this.valueToWorldX(this.dialValue);
      const y = this.railCenterY;
      for (let i = 0; i < 14; i++) {
        const a = Math.PI * 2 * i / 14;
        const sp = 55 + Math.random() * 90;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
          size: 2 + Math.random() * 2.5,
          color
        });
      }
    }
    triggerLaserShot(params) {
      this.activeLaser = {
        active: true,
        hit: params.hit,
        dir: params.dir,
        value: params.value,
        closed: params.closed,
        timer: 0,
        duration: params.hit ? 1.25 : 0.95,
        ghostDir: params.ghostDir,
        ghostClosed: params.ghostClosed
      };
      const originX = this.valueToWorldX(params.value);
      const originY = this.railCenterY;
      if (params.hit) {
        this.endpointFlashTimer = 0.75;
        this.sealUnlocked = true;
        if (this.sealSprite) this.sealSprite.setFrame(1);
        for (let i = 0; i < 36; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 75 + Math.random() * 220;
          this.sparks.push({
            x: originX + (params.dir === "right" ? 1 : -1) * Math.random() * 140,
            y: originY + (Math.random() - 0.5) * 18,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0,
            maxLife: 0.5 + Math.random() * 0.45,
            size: 2.5 + Math.random() * 4,
            color: i % 3 === 0 ? 16777215 : 1114012
          });
        }
      } else {
        this.cameras.main.shake(180, 5e-3);
        const deflectX = originX + (params.dir === "right" ? 62 : -62);
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 80 + Math.random() * 180;
          this.sparks.push({
            x: deflectX,
            y: originY,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.3,
            size: 2.5 + Math.random() * 3,
            color: i % 3 === 0 ? 16754360 : 16725598
          });
        }
      }
    }
    getDialWorldPos() {
      return {
        x: Math.round(this.dialSprite?.x ?? this.railCenterX),
        y: Math.round(this.dialSprite?.y ?? this.railCenterY),
        aimDir: this.aimDir
      };
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      const targetVal = this.isTitle ? Math.sin(this.elapsed * 0.85) * 4.5 : this.dialTargetValue;
      this.dialValue += (targetVal - this.dialValue) * Math.min(1, dt * 10);
      if (this.flipAnimActive && this.railContainer) {
        this.flipAnimProgress += dt / 0.56;
        if (this.flipAnimProgress >= 1) {
          this.flipAnimActive = false;
          this.flipAnimProgress = 0;
          this.railContainer.setScale(1, 1);
        } else {
          const c = Math.cos(this.flipAnimProgress * Math.PI);
          const sx = Math.abs(c) < 0.04 ? 0.04 : Math.abs(c);
          this.railContainer.setScale(sx, 1 + (1 - sx) * 0.08);
        }
      }
      if (this.mirrorSweepProgress > 0) {
        this.mirrorSweepProgress += dt * 1.9;
        if (this.mirrorSweepProgress >= 1) this.mirrorSweepProgress = 0;
      }
      if (this.dialSprite) {
        const dialX = this.valueToWorldX(this.dialValue);
        const isCompact = this.scale.height < 460;
        const dialY = this.railCenterY - (isCompact ? 34 : 46);
        this.dialSprite.setPosition(dialX, dialY);
        const targetAngle = this.isTitle ? Math.cos(this.elapsed * 0.85) >= 0 ? 0 : 180 : this.aimDir === "right" ? 0 : 180;
        let diff = targetAngle - this.dialSprite.angle;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        this.dialSprite.angle += diff * Math.min(1, dt * 14);
      }
      if (this.artifactSprite && this.artifactSprite.visible) {
        const baseY = this.railCenterY;
        this.artifactSprite.y = baseY + Math.sin(this.elapsed * 2.2) * 5;
      }
      if (this.echoSprite && this.echoSprite.visible) {
        this.echoSprite.y = this.railCenterY + Math.sin(this.elapsed * 3.1) * 6;
        this.echoSprite.angle = Math.sin(this.elapsed * 1.6) * 8;
      }
      this.drawAmbientEffects();
      this.drawLasersAndEndpoint(dt);
      this.drawSparksAndFlash(dt);
    }
    drawAmbientEffects() {
      if (!this.ambientGfx) return;
      const g = this.ambientGfx;
      g.clear();
      if (this.artifactSprite) {
        const ax = this.artifactSprite.x;
        const ay = this.railCenterY;
        const pulse = 0.25 + 0.12 * Math.sin(this.elapsed * 2.4);
        const haloColor = this.isEchoMode ? 16765286 : this.sealUnlocked ? 1114012 : 3729663;
        g.lineStyle(2, haloColor, pulse + 0.25);
        g.strokeCircle(ax, ay, 54 + Math.sin(this.elapsed * 2) * 3);
        g.fillStyle(haloColor, pulse * 0.25);
        g.fillCircle(ax, ay, 46);
      }
      if (this.sealSprite) {
        const sx = this.sealSprite.x;
        const sy = this.railCenterY;
        const sealColor = this.sealUnlocked ? 1114012 : 16725598;
        g.lineStyle(2, sealColor, 0.35 + 0.15 * Math.sin(this.elapsed * 3));
        g.strokeCircle(sx, sy, 50);
      }
    }
    drawLasersAndEndpoint(dt) {
      if (!this.laserGfx) return;
      const g = this.laserGfx;
      g.clear();
      const ry = this.railCenterY;
      const leftEnd = this.railCenterX - this.railHalfWidth - 18;
      const rightEnd = this.railCenterX + this.railHalfWidth + 18;
      if (this.mirrorSweepProgress > 0) {
        const sx = leftEnd + (rightEnd - leftEnd) * this.mirrorSweepProgress;
        const alpha = Math.sin(this.mirrorSweepProgress * Math.PI) * 0.75;
        g.fillStyle(3729663, alpha * 0.45);
        g.fillRect(sx - 28, ry - 26, 56, 52);
        g.fillStyle(16777215, alpha * 0.8);
        g.fillRect(sx - 4, ry - 26, 8, 52);
      }
      if (this.isTitle) {
        const originX2 = this.valueToWorldX(this.dialValue);
        const dirRight = Math.cos(this.elapsed * 0.85) >= 0;
        const targetX = dirRight ? rightEnd : leftEnd;
        g.lineStyle(8, 1114012, 0.18);
        g.lineBetween(originX2, ry, targetX, ry);
        g.lineStyle(2.5, 1114012, 0.7);
        g.lineBetween(originX2, ry, targetX, ry);
        g.fillStyle(1114012, 0.95);
        g.fillCircle(originX2, ry, 7);
        return;
      }
      const originX = this.valueToWorldX(this.dialValue);
      if (this.currentStage === "align" && !this.activeLaser.active) {
        const targetX = this.aimDir === "right" ? rightEnd : leftEnd;
        const guideColor = this.isEchoMode ? 16765286 : 3729663;
        g.lineStyle(3, guideColor, 0.32);
        const step = 18;
        const dirSign = this.aimDir === "right" ? 1 : -1;
        for (let x = originX + dirSign * 14; dirSign > 0 ? x < targetX : x > targetX; x += dirSign * step) {
          const nextX = dirSign > 0 ? Math.min(targetX, x + 9) : Math.max(targetX, x - 9);
          g.lineBetween(x, ry, nextX, ry);
        }
        g.fillStyle(guideColor, 0.85);
        if (this.aimDir === "right") {
          g.fillTriangle(rightEnd + 4, ry, rightEnd - 10, ry - 8, rightEnd - 10, ry + 8);
        } else {
          g.fillTriangle(leftEnd - 4, ry, leftEnd + 10, ry - 8, leftEnd + 10, ry + 8);
        }
        this.drawEndpointMarker(g, originX, ry, this.chosenClosed, guideColor);
      }
      if (this.activeLaser.active) {
        this.activeLaser.timer += dt;
        const p = Math.min(1, this.activeLaser.timer / this.activeLaser.duration);
        const fade = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
        const ox = this.valueToWorldX(this.activeLaser.value);
        const tx = this.activeLaser.dir === "right" ? rightEnd : leftEnd;
        if (this.activeLaser.hit) {
          g.lineStyle(18, 1114012, 0.22 * fade);
          g.lineBetween(ox, ry, tx, ry);
          g.lineStyle(9, 1114012, 0.55 * fade);
          g.lineBetween(ox, ry, tx, ry);
          g.lineStyle(3.5, 16777215, 0.95 * fade);
          g.lineBetween(ox, ry, tx, ry);
          g.fillStyle(1114012, fade);
          if (this.activeLaser.dir === "right") {
            g.fillTriangle(rightEnd + 6, ry, rightEnd - 12, ry - 10, rightEnd - 12, ry + 10);
          } else {
            g.fillTriangle(leftEnd - 6, ry, leftEnd + 12, ry - 10, leftEnd + 12, ry + 10);
          }
          this.drawEndpointMarker(g, ox, ry, this.activeLaser.closed, 1114012);
        } else {
          const deflectX = ox + (this.activeLaser.dir === "right" ? 68 : -68);
          g.lineStyle(14, 16725598, 0.26 * fade);
          g.lineBetween(ox, ry, deflectX, ry);
          g.lineStyle(5, 16725598, 0.85 * fade);
          g.lineBetween(ox, ry, deflectX, ry);
          g.lineStyle(2, 16777215, 0.9 * fade);
          g.lineBetween(ox, ry, deflectX, ry);
          g.lineStyle(3, 16725598, 0.7 * fade);
          g.lineBetween(deflectX, ry, deflectX - (this.activeLaser.dir === "right" ? 28 : -28), ry - 42);
          g.lineBetween(deflectX, ry, deflectX - (this.activeLaser.dir === "right" ? 24 : -24), ry + 38);
          if (this.activeLaser.ghostDir) {
            const gx = this.activeLaser.ghostDir === "right" ? rightEnd : leftEnd;
            g.lineStyle(6, 1114012, 0.22 * fade);
            g.lineBetween(ox, ry, gx, ry);
          }
          this.drawEndpointMarker(g, ox, ry, this.activeLaser.closed, 16725598);
        }
        if (this.activeLaser.timer >= this.activeLaser.duration) {
          this.activeLaser.active = false;
        }
      }
    }
    drawEndpointMarker(g, x, y, closed, color) {
      g.lineStyle(4, color, 0.35);
      g.strokeCircle(x, y, 14);
      if (closed) {
        g.fillStyle(color, 1);
        g.fillCircle(x, y, 9.5);
        g.fillStyle(16777215, 0.9);
        g.fillCircle(x, y, 4);
      } else {
        g.fillStyle(461842, 1);
        g.fillCircle(x, y, 9.5);
        g.lineStyle(3.2, color, 1);
        g.strokeCircle(x, y, 9.5);
      }
    }
    drawSparksAndFlash(dt) {
      if (!this.vfxGfx) return;
      const g = this.vfxGfx;
      g.clear();
      if (this.endpointFlashTimer > 0) {
        this.endpointFlashTimer = Math.max(0, this.endpointFlashTimer - dt);
        const t = this.endpointFlashTimer / 0.75;
        const ex = this.valueToWorldX(this.dialValue);
        const ey = this.railCenterY;
        const r = 14 + (1 - t) * 58;
        g.lineStyle(4 * t, 1114012, t * 0.9);
        g.strokeCircle(ex, ey, r);
        g.fillStyle(1114012, t * 0.35);
        g.fillCircle(ex, ey, 22 * t);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.95;
        s.vy *= 0.95;
        const alpha = 1 - s.life / s.maxLife;
        g.fillStyle(s.color, alpha);
        g.fillCircle(s.x, s.y, s.size * alpha);
      }
    }
  };

  // src/ui/vaultUi.ts
  var VaultUi = class {
    hudBar = document.getElementById("hud-bar");
    eqZone = document.getElementById("equation-zone");
    consoleZone = document.getElementById("console-zone");
    titleOverlay = document.getElementById("title-overlay");
    endOverlay = document.getElementById("end-overlay");
    hudVault = document.getElementById("hud-vault");
    hudArtifact = document.getElementById("hud-artifact");
    hudShields = document.getElementById("hud-shields");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudEchoes = document.getElementById("hud-echoes");
    btnMute = document.getElementById("btn-mute");
    stepBadge = document.getElementById("step-badge");
    eqCard = document.getElementById("equation-card");
    eqLeft = document.getElementById("eq-left");
    eqSign = document.getElementById("eq-sign");
    eqRight = document.getElementById("eq-right");
    feedbackBanner = document.getElementById("feedback-banner");
    consoleRow = document.getElementById("console-row");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endSub = document.getElementById("end-sub");
    endScore = document.getElementById("end-score");
    endHigh = document.getElementById("end-high");
    endLocks = document.getElementById("end-locks");
    endEchoes = document.getElementById("end-echoes");
    cb;
    canClickSign = false;
    constructor(callbacks) {
      this.cb = callbacks;
      const btnStart = document.getElementById("btn-start");
      const btnRestart = document.getElementById("btn-restart");
      btnStart.addEventListener("click", () => this.cb.onStart());
      btnRestart.addEventListener("click", () => this.cb.onRestart());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.eqSign.addEventListener("click", () => {
        if (this.canClickSign) this.cb.onToggleSign();
      });
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.endOverlay.classList.add("hidden");
      this.hudBar.classList.add("hidden");
      this.eqZone.classList.add("hidden");
      this.consoleZone.classList.add("hidden");
    }
    showPlaying() {
      this.titleOverlay.classList.add("hidden");
      this.endOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.eqZone.classList.remove("hidden");
      this.consoleZone.classList.remove("hidden");
    }
    showEnd(params) {
      this.titleOverlay.classList.add("hidden");
      this.endOverlay.classList.remove("hidden");
      this.hudBar.classList.remove("hidden");
      this.eqZone.classList.add("hidden");
      this.consoleZone.classList.add("hidden");
      if (params.victory) {
        this.endKicker.textContent = "OPTICAL HEIST COMPLETE";
        this.endTitle.innerHTML = "VAULT <span>CLEARED</span>";
        this.endSub.textContent = "All four artifacts extracted. Your mirror polarity precision is unmatched.";
      } else {
        this.endKicker.textContent = "SECURITY LOCKDOWN";
        this.endTitle.innerHTML = "SHIELDS <span>DEPLETED</span>";
        this.endSub.textContent = "Watch for negative multipliers and divisors \u2014 flip the inequality sign whenever the rail mirrors 180\xB0!";
      }
      this.endScore.textContent = `${params.score}`;
      this.endHigh.textContent = `${params.highScore}`;
      this.endLocks.textContent = `${params.locksCracked}/${params.totalVaults}`;
      this.endEchoes.textContent = `${params.echoesCracked}`;
    }
    updateHud(params) {
      this.hudVault.textContent = params.isEcho ? "ECHO" : `${Math.min(params.vaultIndex + 1, params.totalVaults)}/${params.totalVaults}`;
      this.hudArtifact.textContent = params.artifactName;
      this.hudScore.textContent = `${params.score}`;
      this.hudStreak.textContent = `${params.streak}`;
      this.hudEchoes.textContent = `${params.echoesCracked}`;
      const pips = this.hudShields.querySelectorAll(".shield-pip");
      pips.forEach((pip, i) => {
        pip.classList.toggle("lost", i >= params.lives);
      });
    }
    setFeedback(text, tone) {
      this.feedbackBanner.textContent = text;
      this.feedbackBanner.className = "";
      if (tone !== "none" && text) {
        this.feedbackBanner.classList.add("visible", tone);
      }
    }
    shakeButton(index) {
      const btns = this.consoleRow.querySelectorAll(".dial-btn");
      const target = btns[index];
      if (!target) return;
      target.classList.remove("wrong-shake");
      void target.offsetWidth;
      target.classList.add("wrong-shake");
    }
    renderStage(params) {
      const { puzzle, stage, currentOp, chosenClosed, railFlipped, signWasFlippedByPlayer } = params;
      this.eqCard.classList.toggle("echo-mode", puzzle.isEcho);
      this.canClickSign = stage === "align";
      this.eqSign.classList.toggle("clickable", this.canClickSign);
      this.eqSign.classList.toggle("flipped", signWasFlippedByPlayer);
      if (stage === "step1") {
        this.stepBadge.className = puzzle.isEcho ? "step-badge echo" : "step-badge";
        this.stepBadge.textContent = puzzle.isEcho ? "\u26A1 CIPHER ECHO \xB7 STEP 1: ISOLATE VARIABLE TERM" : "STEP 1 \xB7 ISOLATE VARIABLE TERM";
        this.eqLeft.textContent = formatLeftStep0(puzzle.form, puzzle.coeff, puzzle.constant);
        this.eqSign.textContent = formatOpSymbol(currentOp);
        this.eqRight.textContent = `${puzzle.rhs}`;
      } else if (stage === "step2") {
        this.stepBadge.className = puzzle.isEcho ? "step-badge echo" : "step-badge";
        this.stepBadge.textContent = puzzle.isEcho ? "\u26A1 CIPHER ECHO \xB7 STEP 2: SOLVE FOR x" : "STEP 2 \xB7 SOLVE FOR x";
        this.eqLeft.textContent = formatLeftStep1(puzzle.form, puzzle.coeff);
        this.eqSign.textContent = formatOpSymbol(currentOp);
        this.eqRight.textContent = `${puzzle.rhsAfterStep1}`;
      } else if (stage === "align") {
        if (railFlipped && !signWasFlippedByPlayer) {
          this.stepBadge.className = "step-badge flip-warn";
          this.stepBadge.textContent = "\u21C4 RAIL FLIPPED 180\xB0 \xB7 CHECK SIGN & ENDPOINT, THEN FIRE!";
        } else {
          this.stepBadge.className = puzzle.isEcho ? "step-badge echo" : "step-badge";
          this.stepBadge.textContent = "STEP 3 \xB7 ALIGN SIGN & ENDPOINT, THEN FIRE LASER";
        }
        this.eqLeft.textContent = "x";
        this.eqSign.textContent = formatOpSymbol(currentOp);
        this.eqRight.textContent = `${puzzle.solution}`;
      } else if (stage === "echo_offer") {
        this.stepBadge.className = "step-badge echo";
        this.stepBadge.textContent = "\u26A1 CIPHER ECHO DETECTED \xB7 HIDDEN BONUS LOCK";
        this.eqLeft.textContent = "BONUS";
        this.eqSign.textContent = "\u26A1";
        this.eqRight.textContent = "+300 PTS";
      } else {
        this.stepBadge.className = "step-badge";
        this.stepBadge.textContent = "LOCK CRACKED \xB7 EXTRACTING ARTIFACT";
        this.eqLeft.textContent = "x";
        this.eqSign.textContent = formatOpSymbol(currentOp);
        this.eqRight.textContent = `${puzzle.solution}`;
      }
      this.consoleRow.innerHTML = "";
      if (stage === "step1" || stage === "step2") {
        const choices = stage === "step1" ? puzzle.step1Choices : puzzle.step2Choices;
        choices.forEach((choice, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dial-btn";
          btn.innerHTML = `<span class="key-hint">${idx + 1}</span><span>${choice.label}</span>`;
          btn.addEventListener("click", () => this.cb.onChooseOp(idx));
          this.consoleRow.appendChild(btn);
        });
      } else if (stage === "align") {
        const flipBtn = document.createElement("button");
        flipBtn.type = "button";
        flipBtn.className = `dial-btn action-flip${railFlipped && !signWasFlippedByPlayer ? " active-glow" : ""}`;
        flipBtn.innerHTML = `<span class="key-hint">F</span><span>FLIP SIGN (${formatOpSymbol(currentOp)})</span>`;
        flipBtn.addEventListener("click", () => this.cb.onToggleSign());
        this.consoleRow.appendChild(flipBtn);
        const epBtn = document.createElement("button");
        epBtn.type = "button";
        epBtn.className = "dial-btn action-endpoint";
        epBtn.innerHTML = `<span class="key-hint">E</span><span>${chosenClosed ? "\u25CF CLOSED" : "\u25CB OPEN"}</span>`;
        epBtn.addEventListener("click", () => this.cb.onToggleEndpoint());
        this.consoleRow.appendChild(epBtn);
        const fireBtn = document.createElement("button");
        fireBtn.type = "button";
        fireBtn.className = "dial-btn action-fire";
        fireBtn.innerHTML = `<span class="key-hint">SPACE</span><span>FIRE LASER</span>`;
        fireBtn.addEventListener("click", () => this.cb.onFireLaser());
        this.consoleRow.appendChild(fireBtn);
      } else if (stage === "echo_offer") {
        const acceptBtn = document.createElement("button");
        acceptBtn.type = "button";
        acceptBtn.className = "dial-btn action-echo";
        acceptBtn.innerHTML = `<span>\u26A1 CRACK CIPHER ECHO (+300)</span>`;
        acceptBtn.addEventListener("click", () => this.cb.onAcceptEcho());
        this.consoleRow.appendChild(acceptBtn);
        const skipBtn = document.createElement("button");
        skipBtn.type = "button";
        skipBtn.className = "dial-btn";
        skipBtn.textContent = "SKIP ECHO";
        skipBtn.addEventListener("click", () => this.cb.onSkipEcho());
        this.consoleRow.appendChild(skipBtn);
      }
    }
  };

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio/vaultAudio.ts
  var TRACKS = {
    bgm: "assets/audio/vault_bgm.mp3",
    dial_click: "assets/audio/dial_click.wav",
    step_apply: "assets/audio/step_apply.wav",
    mirror_flip: "assets/audio/mirror_flip.wav",
    sign_toggle: "assets/audio/sign_toggle.wav",
    laser_emerald: "assets/audio/laser_emerald.wav",
    laser_crimson: "assets/audio/laser_crimson.wav",
    cipher_unlock: "assets/audio/cipher_unlock.wav"
  };
  var VaultAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "flip_sign_vault_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      if (!this.loaded) {
        void this.unlockAndStartBgm();
        return;
      }
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      const next = this.mgr.toggleMute();
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/storage/vaultStorage.ts
  var SAVE_KEY = "flip_sign_vault_records";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    totalVaultsCracked: 0,
    totalEchoesCracked: 0
  };
  async function loadVaultRecords() {
    const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
      totalVaultsCracked: Number.isFinite(raw.totalVaultsCracked) ? Number(raw.totalVaultsCracked) : 0,
      totalEchoesCracked: Number.isFinite(raw.totalEchoesCracked) ? Number(raw.totalEchoesCracked) : 0
    };
  }
  async function saveVaultRecords(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindVaultAutoSave(getData) {
    return registerAutoSave(() => getData(), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/main.ts
  var FlipTheSignVaultController = class {
    phaserGame;
    scene;
    ui;
    audio;
    screen = "title";
    runNumber = 0;
    deck = [];
    vaultIndex = 0;
    activePuzzle = null;
    stage = "step1";
    score = 0;
    lives = 3;
    streak = 0;
    maxStreak = 0;
    echoesCracked = 0;
    echoesOffered = 0;
    locksCracked = 0;
    cleanCurrentLock = true;
    victory = false;
    currentOp = "<=";
    chosenClosed = true;
    railFlipped = false;
    signWasFlippedByPlayer = false;
    records = {
      schemaVersion: 1,
      highScore: 0,
      totalVaultsCracked: 0,
      totalEchoesCracked: 0
    };
    advanceTimer = null;
    prevGamepadButtons = [];
    constructor() {
      this.audio = new VaultAudio();
      this.ui = new VaultUi({
        onStart: () => this.startNewRun(),
        onRestart: () => this.startNewRun(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMutedLabel(muted);
        },
        onChooseOp: (idx) => this.handleChooseOperation(idx),
        onToggleSign: () => this.handleToggleSign(),
        onToggleEndpoint: () => this.handleToggleEndpoint(),
        onFireLaser: () => this.handleFireLaser(),
        onAcceptEcho: () => this.handleAcceptEcho(),
        onSkipEcho: () => this.handleSkipEcho()
      });
      this.ui.setMutedLabel(this.audio.isMuted());
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#070b10",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [VaultScene]
      };
      this.phaserGame = new import_phaser2.default.Game(config);
      this.phaserGame.events.on("vault-scene-ready", (scene) => {
        this.scene = scene;
        this.syncScene();
      });
      this.bindKeyboardAndGamepad();
      this.registerWindowHandle();
      void this.hydrateStorage();
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
    async hydrateStorage() {
      this.records = await loadVaultRecords();
      bindVaultAutoSave(() => ({
        ...this.records,
        highScore: Math.max(this.records.highScore, this.score)
      }));
    }
    clearAdvanceTimer() {
      if (this.advanceTimer !== null) {
        window.clearTimeout(this.advanceTimer);
        this.advanceTimer = null;
      }
    }
    startNewRun() {
      this.clearAdvanceTimer();
      void this.audio.unlockAndStartBgm();
      this.audio.play("dial_click");
      this.runNumber += 1;
      this.deck = buildHeistDeck(this.runNumber);
      this.vaultIndex = 0;
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.maxStreak = 0;
      this.echoesCracked = 0;
      this.echoesOffered = 0;
      this.locksCracked = 0;
      this.victory = false;
      this.screen = "playing";
      this.ui.showPlaying();
      this.loadPuzzle(this.deck[0]);
    }
    loadPuzzle(puzzle) {
      this.clearAdvanceTimer();
      this.activePuzzle = puzzle;
      this.stage = "step1";
      this.cleanCurrentLock = true;
      this.currentOp = puzzle.initialOp;
      this.chosenClosed = puzzle.vaultIndex % 2 === 0 ? !puzzle.isClosedEndpoint : puzzle.isClosedEndpoint;
      this.railFlipped = false;
      this.signWasFlippedByPlayer = false;
      this.ui.setFeedback("", "none");
      this.refreshAll();
    }
    handleChooseOperation(index) {
      if (this.screen !== "playing" || !this.activePuzzle) return;
      if (this.stage !== "step1" && this.stage !== "step2") return;
      const choices = this.stage === "step1" ? this.activePuzzle.step1Choices : this.activePuzzle.step2Choices;
      const choice = choices[index];
      if (!choice) return;
      if (!choice.isCorrect) {
        this.cleanCurrentLock = false;
        this.streak = 0;
        this.audio.play("laser_crimson", { volume: 0.55 });
        this.ui.shakeButton(index);
        this.ui.setFeedback(choice.hint, "crimson");
        this.scene?.triggerStepPulse(false);
        this.refreshHudOnly();
        return;
      }
      if (this.stage === "step1") {
        this.audio.play("step_apply");
        this.stage = "step2";
        this.ui.setFeedback(`Applied ${choice.label} to both sides!`, "emerald");
        this.scene?.triggerStepPulse(true);
        this.refreshAll();
      } else if (this.stage === "step2") {
        this.stage = "align";
        if (choice.isNegativeFactor) {
          this.railFlipped = true;
          this.audio.play("mirror_flip");
          this.scene?.triggerPolarityFlip();
          this.ui.setFeedback(
            `${this.activePuzzle.form === "mul" ? "Divided" : "Multiplied"} by ${this.activePuzzle.coeff} \u2014 rail flipped 180\xB0! Flip the inequality sign!`,
            "gold"
          );
        } else {
          this.audio.play("step_apply");
          this.scene?.triggerStepPulse(true);
          this.ui.setFeedback(
            `Solved x boundary (${this.activePuzzle.solution}) \u2014 verify sign & endpoint, then fire!`,
            "emerald"
          );
        }
        this.refreshAll();
      }
    }
    handleToggleSign() {
      if (this.screen !== "playing" || this.stage !== "align" || !this.activePuzzle) return;
      this.currentOp = flipOp(this.currentOp);
      this.signWasFlippedByPlayer = this.currentOp !== this.activePuzzle.initialOp;
      this.audio.play("sign_toggle");
      this.refreshAll();
    }
    handleToggleEndpoint() {
      if (this.screen !== "playing" || this.stage !== "align" || !this.activePuzzle) return;
      this.chosenClosed = !this.chosenClosed;
      this.audio.play("dial_click");
      this.refreshAll();
    }
    handleFireLaser() {
      if (this.screen !== "playing" || this.stage !== "align" || !this.activePuzzle) return;
      const p = this.activePuzzle;
      const signOk = this.currentOp === p.finalOp;
      const endpointOk = this.chosenClosed === p.isClosedEndpoint;
      if (signOk && endpointOk) {
        this.stage = "resolved";
        this.audio.play("laser_emerald");
        this.scene?.triggerLaserShot({
          hit: true,
          dir: opDirection(this.currentOp),
          value: p.solution,
          closed: this.chosenClosed
        });
        if (this.cleanCurrentLock) {
          this.streak += 1;
          this.maxStreak = Math.max(this.maxStreak, this.streak);
        } else {
          this.streak = 1;
          this.maxStreak = Math.max(this.maxStreak, this.streak);
        }
        const basePoints = p.isEcho ? 300 : 150;
        const streakBonus = this.streak * 25;
        const flipBonus = p.needsFlip ? 50 : 0;
        const earned = basePoints + streakBonus + flipBonus;
        this.score += earned;
        if (p.isEcho) {
          this.echoesCracked += 1;
          this.records.totalEchoesCracked += 1;
          this.ui.setFeedback(`\u26A1 CIPHER ECHO CRACKED! +${earned} BONUS PTS`, "gold");
        } else {
          this.locksCracked += 1;
          this.records.totalVaultsCracked += 1;
          this.ui.setFeedback(
            `EMERALD LOCK SEALED! +${earned} PTS${p.needsFlip ? " (POLARITY BONUS)" : ""}`,
            "emerald"
          );
        }
        if (this.score > this.records.highScore) {
          this.records.highScore = this.score;
        }
        void saveVaultRecords(this.records);
        this.refreshAll();
        this.advanceTimer = window.setTimeout(() => {
          this.advanceAfterSolve(p.isEcho);
        }, 1250);
      } else {
        this.cleanCurrentLock = false;
        this.streak = 0;
        this.audio.play("laser_crimson");
        const reason = diagnoseLaserMiss(p, this.currentOp, this.chosenClosed);
        this.ui.setFeedback(reason, "crimson");
        this.scene?.triggerLaserShot({
          hit: false,
          dir: opDirection(this.currentOp),
          value: p.solution,
          closed: this.chosenClosed,
          ghostDir: opDirection(p.finalOp),
          ghostClosed: p.isClosedEndpoint
        });
        if (!p.isEcho) {
          this.lives = Math.max(0, this.lives - 1);
        }
        this.refreshHudOnly();
        if (this.lives <= 0) {
          this.advanceTimer = window.setTimeout(() => {
            this.finishRun(false);
          }, 950);
        }
      }
    }
    advanceAfterSolve(wasEcho) {
      if (this.screen !== "playing") return;
      if (!wasEcho) {
        const shouldOfferEcho = this.streak > 0 && this.streak % 2 === 0 && this.vaultIndex < this.deck.length - 1 && this.echoesOffered < 3;
        if (shouldOfferEcho) {
          this.echoesOffered += 1;
          this.stage = "echo_offer";
          this.audio.play("cipher_unlock");
          this.ui.setFeedback(
            "Hidden Cipher Echo resonance detected \u2014 crack it for +300 bonus points (zero shield risk)!",
            "gold"
          );
          this.refreshAll();
          return;
        }
        this.vaultIndex += 1;
      } else {
        this.vaultIndex += 1;
      }
      if (this.vaultIndex >= this.deck.length) {
        this.finishRun(true);
        return;
      }
      this.loadPuzzle(this.deck[this.vaultIndex]);
    }
    handleAcceptEcho() {
      if (this.screen !== "playing" || this.stage !== "echo_offer") return;
      this.audio.play("cipher_unlock");
      const echoPuzzle = buildCipherEchoPuzzle(this.echoesOffered - 1, this.vaultIndex);
      this.loadPuzzle(echoPuzzle);
    }
    handleSkipEcho() {
      if (this.screen !== "playing" || this.stage !== "echo_offer") return;
      this.audio.play("dial_click");
      this.vaultIndex += 1;
      if (this.vaultIndex >= this.deck.length) {
        this.finishRun(true);
        return;
      }
      this.loadPuzzle(this.deck[this.vaultIndex]);
    }
    finishRun(victory) {
      this.clearAdvanceTimer();
      this.screen = "gameover";
      this.victory = victory;
      if (this.score > this.records.highScore) {
        this.records.highScore = this.score;
      }
      void saveVaultRecords(this.records);
      this.ui.showEnd({
        victory,
        score: this.score,
        highScore: this.records.highScore,
        locksCracked: this.locksCracked,
        totalVaults: this.deck.length,
        echoesCracked: this.echoesCracked
      });
      this.syncScene();
    }
    refreshHudOnly() {
      if (!this.activePuzzle) return;
      this.ui.updateHud({
        vaultIndex: this.vaultIndex,
        totalVaults: this.deck.length,
        artifactName: this.activePuzzle.artifactName,
        isEcho: this.activePuzzle.isEcho,
        lives: this.lives,
        score: this.score,
        streak: this.streak,
        echoesCracked: this.echoesCracked
      });
    }
    refreshAll() {
      if (!this.activePuzzle) return;
      this.refreshHudOnly();
      this.ui.renderStage({
        puzzle: this.activePuzzle,
        stage: this.stage,
        currentOp: this.currentOp,
        chosenClosed: this.chosenClosed,
        railFlipped: this.railFlipped,
        signWasFlippedByPlayer: this.signWasFlippedByPlayer
      });
      this.syncScene();
    }
    syncScene() {
      this.scene?.syncState({
        isTitle: this.screen === "title",
        puzzle: this.activePuzzle,
        stage: this.stage,
        currentOp: this.currentOp,
        chosenClosed: this.chosenClosed
      });
    }
    bindKeyboardAndGamepad() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (key === "m") {
          const muted = this.audio.toggleMute();
          this.ui.setMutedLabel(muted);
          return;
        }
        if (this.screen === "title" || this.screen === "gameover") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.startNewRun();
          }
          return;
        }
        if (this.stage === "step1" || this.stage === "step2") {
          if (key === "1" || key === "2" || key === "3" || key === "4") {
            this.handleChooseOperation(Number(key) - 1);
          }
        } else if (this.stage === "align") {
          if (key === "f") {
            this.handleToggleSign();
          } else if (key === "e") {
            this.handleToggleEndpoint();
          } else if (key === " " || key === "enter") {
            e.preventDefault();
            this.handleFireLaser();
          }
        } else if (this.stage === "echo_offer") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.handleAcceptEcho();
          } else if (key === "escape") {
            this.handleSkipEcho();
          }
        }
      });
      const pollGamepad = () => {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads?.[0];
        if (pad) {
          const pressed = pad.buttons.map((b) => b.pressed);
          const justPressed = (idx) => Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);
          if (this.screen === "title" || this.screen === "gameover") {
            if (justPressed(0) || justPressed(9)) this.startNewRun();
          } else if (this.stage === "step1" || this.stage === "step2") {
            if (justPressed(0)) this.handleChooseOperation(0);
            else if (justPressed(1)) this.handleChooseOperation(1);
            else if (justPressed(2)) this.handleChooseOperation(2);
            else if (justPressed(3)) this.handleChooseOperation(3);
          } else if (this.stage === "align") {
            if (justPressed(2)) this.handleToggleSign();
            else if (justPressed(3)) this.handleToggleEndpoint();
            else if (justPressed(0)) this.handleFireLaser();
          } else if (this.stage === "echo_offer") {
            if (justPressed(0)) this.handleAcceptEcho();
            else if (justPressed(1)) this.handleSkipEcho();
          }
          this.prevGamepadButtons = pressed;
        }
        requestAnimationFrame(pollGamepad);
      };
      requestAnimationFrame(pollGamepad);
    }
    getStateSnapshot() {
      const dialPos = this.scene?.getDialWorldPos() ?? {
        x: Math.round(window.innerWidth * 0.5),
        y: Math.round(window.innerHeight * 0.55),
        aimDir: "right"
      };
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.records.highScore,
        lives: this.lives,
        streak: this.streak,
        maxStreak: this.maxStreak,
        vaultIndex: this.vaultIndex,
        totalVaults: this.deck.length || 8,
        echoesCracked: this.echoesCracked,
        stage: this.stage,
        isEchoActive: Boolean(this.activePuzzle?.isEcho),
        railFlipped: this.railFlipped,
        currentOp: this.currentOp,
        chosenClosed: this.chosenClosed,
        solution: this.activePuzzle?.solution ?? 0,
        needsFlip: Boolean(this.activePuzzle?.needsFlip),
        victory: this.victory,
        player: dialPos
      };
    }
    registerWindowHandle() {
      const controller = this;
      const handle = {
        get state() {
          return controller.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = 1e3 / 60;
          for (let i = 0; i < steps; i++) {
            controller.scene?.update(i * dt, dt);
          }
        },
        pause() {
          controller.phaserGame.scene.pause("VaultScene");
        },
        resume() {
          controller.phaserGame.scene.resume("VaultScene");
        },
        startGame() {
          controller.startNewRun();
        },
        chooseOperation(index) {
          controller.handleChooseOperation(index);
        },
        toggleSign() {
          controller.handleToggleSign();
        },
        toggleEndpoint() {
          controller.handleToggleEndpoint();
        },
        fireLaser() {
          controller.handleFireLaser();
        },
        acceptEcho() {
          controller.handleAcceptEcho();
        },
        skipEcho() {
          controller.handleSkipEcho();
        }
      };
      window.game = handle;
    }
  };
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new FlipTheSignVaultController();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUJWNjhtSC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvVmF1bHRTY2VuZS50cyIsICIuLi9zcmMvbWF0aC9pbmVxdWFsaXRpZXMudHMiLCAiLi4vc3JjL3VpL3ZhdWx0VWkudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby92YXVsdEF1ZGlvLnRzIiwgIi4uL3NyYy9zdG9yYWdlL3ZhdWx0U3RvcmFnZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBWYXVsdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVmF1bHRTY2VuZSc7XG5pbXBvcnQgeyBWYXVsdFVpIH0gZnJvbSAnLi91aS92YXVsdFVpJztcbmltcG9ydCB7IFZhdWx0QXVkaW8gfSBmcm9tICcuL2F1ZGlvL3ZhdWx0QXVkaW8nO1xuaW1wb3J0IHtcbiAgYnVpbGRDaXBoZXJFY2hvUHV6emxlLFxuICBidWlsZEhlaXN0RGVjayxcbiAgZGlhZ25vc2VMYXNlck1pc3MsXG4gIGZsaXBPcCxcbiAgb3BEaXJlY3Rpb24sXG59IGZyb20gJy4vbWF0aC9pbmVxdWFsaXRpZXMnO1xuaW1wb3J0IHtcbiAgYmluZFZhdWx0QXV0b1NhdmUsXG4gIGxvYWRWYXVsdFJlY29yZHMsXG4gIHNhdmVWYXVsdFJlY29yZHMsXG59IGZyb20gJy4vc3RvcmFnZS92YXVsdFN0b3JhZ2UnO1xuaW1wb3J0IHtcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEluZXF1YWxpdHlPcCxcbiAgSW5lcXVhbGl0eVB1enpsZSxcbiAgU2NyZWVuU3RhdGUsXG4gIFNvbHZlU3RhZ2UsXG4gIFZhdWx0U2F2ZURhdGEsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jbGFzcyBGbGlwVGhlU2lnblZhdWx0Q29udHJvbGxlciB7XG4gIHByaXZhdGUgcGhhc2VyR2FtZTogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgc2NlbmU/OiBWYXVsdFNjZW5lO1xuICBwcml2YXRlIHVpOiBWYXVsdFVpO1xuICBwcml2YXRlIGF1ZGlvOiBWYXVsdEF1ZGlvO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcnVuTnVtYmVyID0gMDtcbiAgcHJpdmF0ZSBkZWNrOiBJbmVxdWFsaXR5UHV6emxlW10gPSBbXTtcbiAgcHJpdmF0ZSB2YXVsdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVQdXp6bGU6IEluZXF1YWxpdHlQdXp6bGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGFnZTogU29sdmVTdGFnZSA9ICdzdGVwMSc7XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgbWF4U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBlY2hvZXNDcmFja2VkID0gMDtcbiAgcHJpdmF0ZSBlY2hvZXNPZmZlcmVkID0gMDtcbiAgcHJpdmF0ZSBsb2Nrc0NyYWNrZWQgPSAwO1xuICBwcml2YXRlIGNsZWFuQ3VycmVudExvY2sgPSB0cnVlO1xuICBwcml2YXRlIHZpY3RvcnkgPSBmYWxzZTtcblxuICBwcml2YXRlIGN1cnJlbnRPcDogSW5lcXVhbGl0eU9wID0gJzw9JztcbiAgcHJpdmF0ZSBjaG9zZW5DbG9zZWQgPSB0cnVlO1xuICBwcml2YXRlIHJhaWxGbGlwcGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc2lnbldhc0ZsaXBwZWRCeVBsYXllciA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcmVjb3JkczogVmF1bHRTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogMCxcbiAgICB0b3RhbFZhdWx0c0NyYWNrZWQ6IDAsXG4gICAgdG90YWxFY2hvZXNDcmFja2VkOiAwLFxuICB9O1xuXG4gIHByaXZhdGUgYWR2YW5jZVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgVmF1bHRBdWRpbygpO1xuICAgIHRoaXMudWkgPSBuZXcgVmF1bHRVaSh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICAgICAgfSxcbiAgICAgIG9uQ2hvb3NlT3A6IChpZHgpID0+IHRoaXMuaGFuZGxlQ2hvb3NlT3BlcmF0aW9uKGlkeCksXG4gICAgICBvblRvZ2dsZVNpZ246ICgpID0+IHRoaXMuaGFuZGxlVG9nZ2xlU2lnbigpLFxuICAgICAgb25Ub2dnbGVFbmRwb2ludDogKCkgPT4gdGhpcy5oYW5kbGVUb2dnbGVFbmRwb2ludCgpLFxuICAgICAgb25GaXJlTGFzZXI6ICgpID0+IHRoaXMuaGFuZGxlRmlyZUxhc2VyKCksXG4gICAgICBvbkFjY2VwdEVjaG86ICgpID0+IHRoaXMuaGFuZGxlQWNjZXB0RWNobygpLFxuICAgICAgb25Ta2lwRWNobzogKCkgPT4gdGhpcy5oYW5kbGVTa2lwRWNobygpLFxuICAgIH0pO1xuICAgIHRoaXMudWkuc2V0TXV0ZWRMYWJlbCh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBiMTAnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFtWYXVsdFNjZW5lXSxcbiAgICB9O1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG4gICAgdGhpcy5waGFzZXJHYW1lLmV2ZW50cy5vbigndmF1bHQtc2NlbmUtcmVhZHknLCAoc2NlbmU6IFZhdWx0U2NlbmUpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICAgIHRoaXMuc3luY1NjZW5lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZEFuZEdhbWVwYWQoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTdG9yYWdlKCk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLnBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVN0b3JhZ2UoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5yZWNvcmRzID0gYXdhaXQgbG9hZFZhdWx0UmVjb3JkcygpO1xuICAgIGJpbmRWYXVsdEF1dG9TYXZlKCgpID0+ICh7XG4gICAgICAuLi50aGlzLnJlY29yZHMsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgIH0pKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBZHZhbmNlVGltZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYWR2YW5jZVRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuYWR2YW5jZVRpbWVyKTtcbiAgICAgIHRoaXMuYWR2YW5jZVRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdSdW4oKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFkdmFuY2VUaW1lcigpO1xuICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZGlhbF9jbGljaycpO1xuXG4gICAgdGhpcy5ydW5OdW1iZXIgKz0gMTtcbiAgICB0aGlzLmRlY2sgPSBidWlsZEhlaXN0RGVjayh0aGlzLnJ1bk51bWJlcik7XG4gICAgdGhpcy52YXVsdEluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5tYXhTdHJlYWsgPSAwO1xuICAgIHRoaXMuZWNob2VzQ3JhY2tlZCA9IDA7XG4gICAgdGhpcy5lY2hvZXNPZmZlcmVkID0gMDtcbiAgICB0aGlzLmxvY2tzQ3JhY2tlZCA9IDA7XG4gICAgdGhpcy52aWN0b3J5ID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICB0aGlzLnVpLnNob3dQbGF5aW5nKCk7XG4gICAgdGhpcy5sb2FkUHV6emxlKHRoaXMuZGVja1swXSk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRQdXp6bGUocHV6emxlOiBJbmVxdWFsaXR5UHV6emxlKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckFkdmFuY2VUaW1lcigpO1xuICAgIHRoaXMuYWN0aXZlUHV6emxlID0gcHV6emxlO1xuICAgIHRoaXMuc3RhZ2UgPSAnc3RlcDEnO1xuICAgIHRoaXMuY2xlYW5DdXJyZW50TG9jayA9IHRydWU7XG4gICAgdGhpcy5jdXJyZW50T3AgPSBwdXp6bGUuaW5pdGlhbE9wO1xuICAgIC8vIFN0YXJ0IGVuZHBvaW50IG9wcG9zaXRlIDUwJSBvZiB0aGUgdGltZSBzbyB0aGUgcGxheWVyIGFjdGl2ZWx5IGNoZWNrcyBvcGVuIHZzIGNsb3NlZFxuICAgIHRoaXMuY2hvc2VuQ2xvc2VkID0gcHV6emxlLnZhdWx0SW5kZXggJSAyID09PSAwID8gIXB1enpsZS5pc0Nsb3NlZEVuZHBvaW50IDogcHV6emxlLmlzQ2xvc2VkRW5kcG9pbnQ7XG4gICAgdGhpcy5yYWlsRmxpcHBlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2lnbldhc0ZsaXBwZWRCeVBsYXllciA9IGZhbHNlO1xuXG4gICAgdGhpcy51aS5zZXRGZWVkYmFjaygnJywgJ25vbmUnKTtcbiAgICB0aGlzLnJlZnJlc2hBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVDaG9vc2VPcGVyYXRpb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmFjdGl2ZVB1enpsZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YWdlICE9PSAnc3RlcDEnICYmIHRoaXMuc3RhZ2UgIT09ICdzdGVwMicpIHJldHVybjtcblxuICAgIGNvbnN0IGNob2ljZXMgPVxuICAgICAgdGhpcy5zdGFnZSA9PT0gJ3N0ZXAxJ1xuICAgICAgICA/IHRoaXMuYWN0aXZlUHV6emxlLnN0ZXAxQ2hvaWNlc1xuICAgICAgICA6IHRoaXMuYWN0aXZlUHV6emxlLnN0ZXAyQ2hvaWNlcztcbiAgICBjb25zdCBjaG9pY2UgPSBjaG9pY2VzW2luZGV4XTtcbiAgICBpZiAoIWNob2ljZSkgcmV0dXJuO1xuXG4gICAgaWYgKCFjaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmNsZWFuQ3VycmVudExvY2sgPSBmYWxzZTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnbGFzZXJfY3JpbXNvbicsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgdGhpcy51aS5zaGFrZUJ1dHRvbihpbmRleCk7XG4gICAgICB0aGlzLnVpLnNldEZlZWRiYWNrKGNob2ljZS5oaW50LCAnY3JpbXNvbicpO1xuICAgICAgdGhpcy5zY2VuZT8udHJpZ2dlclN0ZXBQdWxzZShmYWxzZSk7XG4gICAgICB0aGlzLnJlZnJlc2hIdWRPbmx5KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhZ2UgPT09ICdzdGVwMScpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RlcF9hcHBseScpO1xuICAgICAgdGhpcy5zdGFnZSA9ICdzdGVwMic7XG4gICAgICB0aGlzLnVpLnNldEZlZWRiYWNrKGBBcHBsaWVkICR7Y2hvaWNlLmxhYmVsfSB0byBib3RoIHNpZGVzIWAsICdlbWVyYWxkJyk7XG4gICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyU3RlcFB1bHNlKHRydWUpO1xuICAgICAgdGhpcy5yZWZyZXNoQWxsKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnc3RlcDInKSB7XG4gICAgICB0aGlzLnN0YWdlID0gJ2FsaWduJztcbiAgICAgIGlmIChjaG9pY2UuaXNOZWdhdGl2ZUZhY3Rvcikge1xuICAgICAgICB0aGlzLnJhaWxGbGlwcGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdtaXJyb3JfZmxpcCcpO1xuICAgICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyUG9sYXJpdHlGbGlwKCk7XG4gICAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soXG4gICAgICAgICAgYCR7dGhpcy5hY3RpdmVQdXp6bGUuZm9ybSA9PT0gJ211bCcgPyAnRGl2aWRlZCcgOiAnTXVsdGlwbGllZCd9IGJ5ICR7dGhpcy5hY3RpdmVQdXp6bGUuY29lZmZ9IFx1MjAxNCByYWlsIGZsaXBwZWQgMTgwXHUwMEIwISBGbGlwIHRoZSBpbmVxdWFsaXR5IHNpZ24hYCxcbiAgICAgICAgICAnZ29sZCcsXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0ZXBfYXBwbHknKTtcbiAgICAgICAgdGhpcy5zY2VuZT8udHJpZ2dlclN0ZXBQdWxzZSh0cnVlKTtcbiAgICAgICAgdGhpcy51aS5zZXRGZWVkYmFjayhcbiAgICAgICAgICBgU29sdmVkIHggYm91bmRhcnkgKCR7dGhpcy5hY3RpdmVQdXp6bGUuc29sdXRpb259KSBcdTIwMTQgdmVyaWZ5IHNpZ24gJiBlbmRwb2ludCwgdGhlbiBmaXJlIWAsXG4gICAgICAgICAgJ2VtZXJhbGQnLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5yZWZyZXNoQWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZVRvZ2dsZVNpZ24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ2FsaWduJyB8fCAhdGhpcy5hY3RpdmVQdXp6bGUpIHJldHVybjtcbiAgICB0aGlzLmN1cnJlbnRPcCA9IGZsaXBPcCh0aGlzLmN1cnJlbnRPcCk7XG4gICAgdGhpcy5zaWduV2FzRmxpcHBlZEJ5UGxheWVyID0gdGhpcy5jdXJyZW50T3AgIT09IHRoaXMuYWN0aXZlUHV6emxlLmluaXRpYWxPcDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NpZ25fdG9nZ2xlJyk7XG4gICAgdGhpcy5yZWZyZXNoQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlVG9nZ2xlRW5kcG9pbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ2FsaWduJyB8fCAhdGhpcy5hY3RpdmVQdXp6bGUpIHJldHVybjtcbiAgICB0aGlzLmNob3NlbkNsb3NlZCA9ICF0aGlzLmNob3NlbkNsb3NlZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snKTtcbiAgICB0aGlzLnJlZnJlc2hBbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVGaXJlTGFzZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ2FsaWduJyB8fCAhdGhpcy5hY3RpdmVQdXp6bGUpIHJldHVybjtcbiAgICBjb25zdCBwID0gdGhpcy5hY3RpdmVQdXp6bGU7XG4gICAgY29uc3Qgc2lnbk9rID0gdGhpcy5jdXJyZW50T3AgPT09IHAuZmluYWxPcDtcbiAgICBjb25zdCBlbmRwb2ludE9rID0gdGhpcy5jaG9zZW5DbG9zZWQgPT09IHAuaXNDbG9zZWRFbmRwb2ludDtcblxuICAgIGlmIChzaWduT2sgJiYgZW5kcG9pbnRPaykge1xuICAgICAgLy8gRU1FUkFMRCBMT0NLIEhJVCFcbiAgICAgIHRoaXMuc3RhZ2UgPSAncmVzb2x2ZWQnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdsYXNlcl9lbWVyYWxkJyk7XG4gICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyTGFzZXJTaG90KHtcbiAgICAgICAgaGl0OiB0cnVlLFxuICAgICAgICBkaXI6IG9wRGlyZWN0aW9uKHRoaXMuY3VycmVudE9wKSxcbiAgICAgICAgdmFsdWU6IHAuc29sdXRpb24sXG4gICAgICAgIGNsb3NlZDogdGhpcy5jaG9zZW5DbG9zZWQsXG4gICAgICB9KTtcblxuICAgICAgaWYgKHRoaXMuY2xlYW5DdXJyZW50TG9jaykge1xuICAgICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgICB0aGlzLm1heFN0cmVhayA9IE1hdGgubWF4KHRoaXMubWF4U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0cmVhayA9IDE7XG4gICAgICAgIHRoaXMubWF4U3RyZWFrID0gTWF0aC5tYXgodGhpcy5tYXhTdHJlYWssIHRoaXMuc3RyZWFrKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgYmFzZVBvaW50cyA9IHAuaXNFY2hvID8gMzAwIDogMTUwO1xuICAgICAgY29uc3Qgc3RyZWFrQm9udXMgPSB0aGlzLnN0cmVhayAqIDI1O1xuICAgICAgY29uc3QgZmxpcEJvbnVzID0gcC5uZWVkc0ZsaXAgPyA1MCA6IDA7XG4gICAgICBjb25zdCBlYXJuZWQgPSBiYXNlUG9pbnRzICsgc3RyZWFrQm9udXMgKyBmbGlwQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcblxuICAgICAgaWYgKHAuaXNFY2hvKSB7XG4gICAgICAgIHRoaXMuZWNob2VzQ3JhY2tlZCArPSAxO1xuICAgICAgICB0aGlzLnJlY29yZHMudG90YWxFY2hvZXNDcmFja2VkICs9IDE7XG4gICAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soYFx1MjZBMSBDSVBIRVIgRUNITyBDUkFDS0VEISArJHtlYXJuZWR9IEJPTlVTIFBUU2AsICdnb2xkJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmxvY2tzQ3JhY2tlZCArPSAxO1xuICAgICAgICB0aGlzLnJlY29yZHMudG90YWxWYXVsdHNDcmFja2VkICs9IDE7XG4gICAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2soXG4gICAgICAgICAgYEVNRVJBTEQgTE9DSyBTRUFMRUQhICske2Vhcm5lZH0gUFRTJHtwLm5lZWRzRmxpcCA/ICcgKFBPTEFSSVRZIEJPTlVTKScgOiAnJ31gLFxuICAgICAgICAgICdlbWVyYWxkJyxcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnJlY29yZHMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgfVxuICAgICAgdm9pZCBzYXZlVmF1bHRSZWNvcmRzKHRoaXMucmVjb3Jkcyk7XG4gICAgICB0aGlzLnJlZnJlc2hBbGwoKTtcblxuICAgICAgdGhpcy5hZHZhbmNlVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMuYWR2YW5jZUFmdGVyU29sdmUocC5pc0VjaG8pO1xuICAgICAgfSwgMTI1MCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENSSU1TT04gREVGTEVDVElPTiBNSVNTIVxuICAgICAgdGhpcy5jbGVhbkN1cnJlbnRMb2NrID0gZmFsc2U7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2xhc2VyX2NyaW1zb24nKTtcblxuICAgICAgY29uc3QgcmVhc29uID0gZGlhZ25vc2VMYXNlck1pc3MocCwgdGhpcy5jdXJyZW50T3AsIHRoaXMuY2hvc2VuQ2xvc2VkKTtcbiAgICAgIHRoaXMudWkuc2V0RmVlZGJhY2socmVhc29uLCAnY3JpbXNvbicpO1xuXG4gICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyTGFzZXJTaG90KHtcbiAgICAgICAgaGl0OiBmYWxzZSxcbiAgICAgICAgZGlyOiBvcERpcmVjdGlvbih0aGlzLmN1cnJlbnRPcCksXG4gICAgICAgIHZhbHVlOiBwLnNvbHV0aW9uLFxuICAgICAgICBjbG9zZWQ6IHRoaXMuY2hvc2VuQ2xvc2VkLFxuICAgICAgICBnaG9zdERpcjogb3BEaXJlY3Rpb24ocC5maW5hbE9wKSxcbiAgICAgICAgZ2hvc3RDbG9zZWQ6IHAuaXNDbG9zZWRFbmRwb2ludCxcbiAgICAgIH0pO1xuXG4gICAgICBpZiAoIXAuaXNFY2hvKSB7XG4gICAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlZnJlc2hIdWRPbmx5KCk7XG5cbiAgICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgICAgdGhpcy5hZHZhbmNlVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgdGhpcy5maW5pc2hSdW4oZmFsc2UpO1xuICAgICAgICB9LCA5NTApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUFmdGVyU29sdmUod2FzRWNobzogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAoIXdhc0VjaG8pIHtcbiAgICAgIC8vIE9mZmVyIGEgQ2lwaGVyIEVjaG8gYm9udXMgbG9jayBvbiBldmVyeSAyLXN0cmVhayAoMiwgNCwgNikgaWYgbW9yZSB2YXVsdHMgcmVtYWluXG4gICAgICBjb25zdCBzaG91bGRPZmZlckVjaG8gPVxuICAgICAgICB0aGlzLnN0cmVhayA+IDAgJiZcbiAgICAgICAgdGhpcy5zdHJlYWsgJSAyID09PSAwICYmXG4gICAgICAgIHRoaXMudmF1bHRJbmRleCA8IHRoaXMuZGVjay5sZW5ndGggLSAxICYmXG4gICAgICAgIHRoaXMuZWNob2VzT2ZmZXJlZCA8IDM7XG5cbiAgICAgIGlmIChzaG91bGRPZmZlckVjaG8pIHtcbiAgICAgICAgdGhpcy5lY2hvZXNPZmZlcmVkICs9IDE7XG4gICAgICAgIHRoaXMuc3RhZ2UgPSAnZWNob19vZmZlcic7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2lwaGVyX3VubG9jaycpO1xuICAgICAgICB0aGlzLnVpLnNldEZlZWRiYWNrKFxuICAgICAgICAgICdIaWRkZW4gQ2lwaGVyIEVjaG8gcmVzb25hbmNlIGRldGVjdGVkIFx1MjAxNCBjcmFjayBpdCBmb3IgKzMwMCBib251cyBwb2ludHMgKHplcm8gc2hpZWxkIHJpc2spIScsXG4gICAgICAgICAgJ2dvbGQnLFxuICAgICAgICApO1xuICAgICAgICB0aGlzLnJlZnJlc2hBbGwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnZhdWx0SW5kZXggKz0gMTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy52YXVsdEluZGV4ICs9IDE7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudmF1bHRJbmRleCA+PSB0aGlzLmRlY2subGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaFJ1bih0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmxvYWRQdXp6bGUodGhpcy5kZWNrW3RoaXMudmF1bHRJbmRleF0pO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZUFjY2VwdEVjaG8oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGFnZSAhPT0gJ2VjaG9fb2ZmZXInKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjaXBoZXJfdW5sb2NrJyk7XG4gICAgY29uc3QgZWNob1B1enpsZSA9IGJ1aWxkQ2lwaGVyRWNob1B1enpsZSh0aGlzLmVjaG9lc09mZmVyZWQgLSAxLCB0aGlzLnZhdWx0SW5kZXgpO1xuICAgIHRoaXMubG9hZFB1enpsZShlY2hvUHV6emxlKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVTa2lwRWNobygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YWdlICE9PSAnZWNob19vZmZlcicpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snKTtcbiAgICB0aGlzLnZhdWx0SW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy52YXVsdEluZGV4ID49IHRoaXMuZGVjay5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoUnVuKHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmxvYWRQdXp6bGUodGhpcy5kZWNrW3RoaXMudmF1bHRJbmRleF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSdW4odmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJBZHZhbmNlVGltZXIoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy52aWN0b3J5ID0gdmljdG9yeTtcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUpIHtcbiAgICAgIHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICB2b2lkIHNhdmVWYXVsdFJlY29yZHModGhpcy5yZWNvcmRzKTtcblxuICAgIHRoaXMudWkuc2hvd0VuZCh7XG4gICAgICB2aWN0b3J5LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUsXG4gICAgICBsb2Nrc0NyYWNrZWQ6IHRoaXMubG9ja3NDcmFja2VkLFxuICAgICAgdG90YWxWYXVsdHM6IHRoaXMuZGVjay5sZW5ndGgsXG4gICAgICBlY2hvZXNDcmFja2VkOiB0aGlzLmVjaG9lc0NyYWNrZWQsXG4gICAgfSk7XG4gICAgdGhpcy5zeW5jU2NlbmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEh1ZE9ubHkoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZVB1enpsZSkgcmV0dXJuO1xuICAgIHRoaXMudWkudXBkYXRlSHVkKHtcbiAgICAgIHZhdWx0SW5kZXg6IHRoaXMudmF1bHRJbmRleCxcbiAgICAgIHRvdGFsVmF1bHRzOiB0aGlzLmRlY2subGVuZ3RoLFxuICAgICAgYXJ0aWZhY3ROYW1lOiB0aGlzLmFjdGl2ZVB1enpsZS5hcnRpZmFjdE5hbWUsXG4gICAgICBpc0VjaG86IHRoaXMuYWN0aXZlUHV6emxlLmlzRWNobyxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgZWNob2VzQ3JhY2tlZDogdGhpcy5lY2hvZXNDcmFja2VkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoQWxsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVQdXp6bGUpIHJldHVybjtcbiAgICB0aGlzLnJlZnJlc2hIdWRPbmx5KCk7XG4gICAgdGhpcy51aS5yZW5kZXJTdGFnZSh7XG4gICAgICBwdXp6bGU6IHRoaXMuYWN0aXZlUHV6emxlLFxuICAgICAgc3RhZ2U6IHRoaXMuc3RhZ2UsXG4gICAgICBjdXJyZW50T3A6IHRoaXMuY3VycmVudE9wLFxuICAgICAgY2hvc2VuQ2xvc2VkOiB0aGlzLmNob3NlbkNsb3NlZCxcbiAgICAgIHJhaWxGbGlwcGVkOiB0aGlzLnJhaWxGbGlwcGVkLFxuICAgICAgc2lnbldhc0ZsaXBwZWRCeVBsYXllcjogdGhpcy5zaWduV2FzRmxpcHBlZEJ5UGxheWVyLFxuICAgIH0pO1xuICAgIHRoaXMuc3luY1NjZW5lKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNTY2VuZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lPy5zeW5jU3RhdGUoe1xuICAgICAgaXNUaXRsZTogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgICBwdXp6bGU6IHRoaXMuYWN0aXZlUHV6emxlLFxuICAgICAgc3RhZ2U6IHRoaXMuc3RhZ2UsXG4gICAgICBjdXJyZW50T3A6IHRoaXMuY3VycmVudE9wLFxuICAgICAgY2hvc2VuQ2xvc2VkOiB0aGlzLmNob3NlbkNsb3NlZCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkQW5kR2FtZXBhZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG5cbiAgICAgIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnN0YWdlID09PSAnc3RlcDEnIHx8IHRoaXMuc3RhZ2UgPT09ICdzdGVwMicpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJzEnIHx8IGtleSA9PT0gJzInIHx8IGtleSA9PT0gJzMnIHx8IGtleSA9PT0gJzQnKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVDaG9vc2VPcGVyYXRpb24oTnVtYmVyKGtleSkgLSAxKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnYWxpZ24nKSB7XG4gICAgICAgIGlmIChrZXkgPT09ICdmJykge1xuICAgICAgICAgIHRoaXMuaGFuZGxlVG9nZ2xlU2lnbigpO1xuICAgICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2UnKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVUb2dnbGVFbmRwb2ludCgpO1xuICAgICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJyAnIHx8IGtleSA9PT0gJ2VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZUZpcmVMYXNlcigpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UgPT09ICdlY2hvX29mZmVyJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlQWNjZXB0RWNobygpO1xuICAgICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2VzY2FwZScpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVNraXBFY2hvKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyB2aWEgckFGXG4gICAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICAgIGNvbnN0IHBhZCA9IHBhZHM/LlswXTtcbiAgICAgIGlmIChwYWQpIHtcbiAgICAgICAgY29uc3QgcHJlc3NlZCA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgICAgICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+XG4gICAgICAgICAgQm9vbGVhbihwcmVzc2VkW2lkeF0gJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF0pO1xuXG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkgdGhpcy5zdGFydE5ld1J1bigpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UgPT09ICdzdGVwMScgfHwgdGhpcy5zdGFnZSA9PT0gJ3N0ZXAyJykge1xuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgwKSkgdGhpcy5oYW5kbGVDaG9vc2VPcGVyYXRpb24oMCk7XG4gICAgICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoMSkpIHRoaXMuaGFuZGxlQ2hvb3NlT3BlcmF0aW9uKDEpO1xuICAgICAgICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDIpKSB0aGlzLmhhbmRsZUNob29zZU9wZXJhdGlvbigyKTtcbiAgICAgICAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCgzKSkgdGhpcy5oYW5kbGVDaG9vc2VPcGVyYXRpb24oMyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZSA9PT0gJ2FsaWduJykge1xuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkgdGhpcy5oYW5kbGVUb2dnbGVTaWduKCk7XG4gICAgICAgICAgZWxzZSBpZiAoanVzdFByZXNzZWQoMykpIHRoaXMuaGFuZGxlVG9nZ2xlRW5kcG9pbnQoKTtcbiAgICAgICAgICBlbHNlIGlmIChqdXN0UHJlc3NlZCgwKSkgdGhpcy5oYW5kbGVGaXJlTGFzZXIoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlID09PSAnZWNob19vZmZlcicpIHtcbiAgICAgICAgICBpZiAoanVzdFByZXNzZWQoMCkpIHRoaXMuaGFuZGxlQWNjZXB0RWNobygpO1xuICAgICAgICAgIGVsc2UgaWYgKGp1c3RQcmVzc2VkKDEpKSB0aGlzLmhhbmRsZVNraXBFY2hvKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwcmVzc2VkO1xuICAgICAgfVxuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgICB9O1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsR2FtZXBhZCk7XG4gIH1cblxuICBwcml2YXRlIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGRpYWxQb3MgPSB0aGlzLnNjZW5lPy5nZXREaWFsV29ybGRQb3MoKSA/PyB7XG4gICAgICB4OiBNYXRoLnJvdW5kKHdpbmRvdy5pbm5lcldpZHRoICogMC41KSxcbiAgICAgIHk6IE1hdGgucm91bmQod2luZG93LmlubmVySGVpZ2h0ICogMC41NSksXG4gICAgICBhaW1EaXI6ICdyaWdodCcgYXMgY29uc3QsXG4gICAgfTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnJlY29yZHMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbWF4U3RyZWFrOiB0aGlzLm1heFN0cmVhayxcbiAgICAgIHZhdWx0SW5kZXg6IHRoaXMudmF1bHRJbmRleCxcbiAgICAgIHRvdGFsVmF1bHRzOiB0aGlzLmRlY2subGVuZ3RoIHx8IDgsXG4gICAgICBlY2hvZXNDcmFja2VkOiB0aGlzLmVjaG9lc0NyYWNrZWQsXG4gICAgICBzdGFnZTogdGhpcy5zdGFnZSxcbiAgICAgIGlzRWNob0FjdGl2ZTogQm9vbGVhbih0aGlzLmFjdGl2ZVB1enpsZT8uaXNFY2hvKSxcbiAgICAgIHJhaWxGbGlwcGVkOiB0aGlzLnJhaWxGbGlwcGVkLFxuICAgICAgY3VycmVudE9wOiB0aGlzLmN1cnJlbnRPcCxcbiAgICAgIGNob3NlbkNsb3NlZDogdGhpcy5jaG9zZW5DbG9zZWQsXG4gICAgICBzb2x1dGlvbjogdGhpcy5hY3RpdmVQdXp6bGU/LnNvbHV0aW9uID8/IDAsXG4gICAgICBuZWVkc0ZsaXA6IEJvb2xlYW4odGhpcy5hY3RpdmVQdXp6bGU/Lm5lZWRzRmxpcCksXG4gICAgICB2aWN0b3J5OiB0aGlzLnZpY3RvcnksXG4gICAgICBwbGF5ZXI6IGRpYWxQb3MsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgY29udHJvbGxlciA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gY29udHJvbGxlci5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gMTAwMCAvIDYwO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBjb250cm9sbGVyLnNjZW5lPy51cGRhdGUoaSAqIGR0LCBkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgY29udHJvbGxlci5waGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdWYXVsdFNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBjb250cm9sbGVyLnBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdWYXVsdFNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCkge1xuICAgICAgICBjb250cm9sbGVyLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9LFxuICAgICAgY2hvb3NlT3BlcmF0aW9uKGluZGV4OiBudW1iZXIpIHtcbiAgICAgICAgY29udHJvbGxlci5oYW5kbGVDaG9vc2VPcGVyYXRpb24oaW5kZXgpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZVNpZ24oKSB7XG4gICAgICAgIGNvbnRyb2xsZXIuaGFuZGxlVG9nZ2xlU2lnbigpO1xuICAgICAgfSxcbiAgICAgIHRvZ2dsZUVuZHBvaW50KCkge1xuICAgICAgICBjb250cm9sbGVyLmhhbmRsZVRvZ2dsZUVuZHBvaW50KCk7XG4gICAgICB9LFxuICAgICAgZmlyZUxhc2VyKCkge1xuICAgICAgICBjb250cm9sbGVyLmhhbmRsZUZpcmVMYXNlcigpO1xuICAgICAgfSxcbiAgICAgIGFjY2VwdEVjaG8oKSB7XG4gICAgICAgIGNvbnRyb2xsZXIuaGFuZGxlQWNjZXB0RWNobygpO1xuICAgICAgfSxcbiAgICAgIHNraXBFY2hvKCkge1xuICAgICAgICBjb250cm9sbGVyLmhhbmRsZVNraXBFY2hvKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIENvbnRpbnVlIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuICBuZXcgRmxpcFRoZVNpZ25WYXVsdENvbnRyb2xsZXIoKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgSW5lcXVhbGl0eU9wLCBJbmVxdWFsaXR5UHV6emxlLCBTb2x2ZVN0YWdlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgb3BEaXJlY3Rpb24gfSBmcm9tICcuLi9tYXRoL2luZXF1YWxpdGllcyc7XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBWYXVsdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiZ0ltYWdlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFtYmllbnRHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmFpbENvbnRhaW5lcj86IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcmFpbEdmeD86IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByYWlsTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgbGFzZXJHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmZ4R2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZsaXBCYW5uZXJUZXh0PzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBkaWFsU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHNlYWxTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGFydGlmYWN0U3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBlY2hvU3ByaXRlPzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcblxuICAvLyBSYWlsIGdlb21ldHJ5ICh1cGRhdGVkIGluIGxheW91dCgpKVxuICBwcml2YXRlIHJhaWxDZW50ZXJYID0gNjQwO1xuICBwcml2YXRlIHJhaWxDZW50ZXJZID0gMzkwO1xuICBwcml2YXRlIHJhaWxIYWxmV2lkdGggPSAzNDA7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWluVGljayA9IC0xMDtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhUaWNrID0gMTA7XG5cbiAgLy8gVmlzdWFsIHN0YXRlIHN5bmNlZCBmcm9tIGNvbnRyb2xsZXJcbiAgcHJpdmF0ZSBjdXJyZW50U3RhZ2U6IFNvbHZlU3RhZ2UgPSAnc3RlcDEnO1xuICBwcml2YXRlIGlzVGl0bGUgPSB0cnVlO1xuICBwcml2YXRlIGlzRWNob01vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkaWFsVmFsdWUgPSAwO1xuICBwcml2YXRlIGRpYWxUYXJnZXRWYWx1ZSA9IDA7XG4gIHByaXZhdGUgYWltRGlyOiAnbGVmdCcgfCAncmlnaHQnID0gJ3JpZ2h0JztcbiAgcHJpdmF0ZSBjaG9zZW5DbG9zZWQgPSB0cnVlO1xuICBwcml2YXRlIGFydGlmYWN0RnJhbWUgPSAwO1xuICBwcml2YXRlIHNlYWxVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGZsaXBBbmltUHJvZ3Jlc3MgPSAwOyAvLyA+MCB3aGlsZSBmbGlwcGluZyAxODBcdTAwQjBcbiAgcHJpdmF0ZSBmbGlwQW5pbUFjdGl2ZSA9IGZhbHNlO1xuXG4gIC8vIEFjdGl2ZSBsYXNlciBzaG90IHZpc3VhbFxuICBwcml2YXRlIGFjdGl2ZUxhc2VyOiB7XG4gICAgYWN0aXZlOiBib29sZWFuO1xuICAgIGhpdDogYm9vbGVhbjtcbiAgICBkaXI6ICdsZWZ0JyB8ICdyaWdodCc7XG4gICAgdmFsdWU6IG51bWJlcjtcbiAgICBjbG9zZWQ6IGJvb2xlYW47XG4gICAgdGltZXI6IG51bWJlcjtcbiAgICBkdXJhdGlvbjogbnVtYmVyO1xuICAgIGdob3N0RGlyPzogJ2xlZnQnIHwgJ3JpZ2h0JztcbiAgICBnaG9zdENsb3NlZD86IGJvb2xlYW47XG4gIH0gPSB7XG4gICAgYWN0aXZlOiBmYWxzZSxcbiAgICBoaXQ6IGZhbHNlLFxuICAgIGRpcjogJ3JpZ2h0JyxcbiAgICB2YWx1ZTogMCxcbiAgICBjbG9zZWQ6IHRydWUsXG4gICAgdGltZXI6IDAsXG4gICAgZHVyYXRpb246IDEuMCxcbiAgfTtcblxuICBwcml2YXRlIGVuZHBvaW50Rmxhc2hUaW1lciA9IDA7XG4gIHByaXZhdGUgbWlycm9yU3dlZXBQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1ZhdWx0U2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhdWx0X2NoYW1iZXInLCAnYXNzZXRzL2JhY2tncm91bmRzL3ZhdWx0X2NoYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsb2Nrc21pdGhfZGlhbCcsICdhc3NldHMvc3ByaXRlcy9sb2Nrc21pdGhfZGlhbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NpcGhlcl9lY2hvX29yYicsICdhc3NldHMvc3ByaXRlcy9jaXBoZXJfZWNob19vcmIucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCd2YXVsdF9hcnRpZmFjdHMnLCAnYXNzZXRzL3Nwcml0ZXMvdmF1bHRfYXJ0aWZhY3RzXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyLFxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgndmF1bHRfZG9vcl9zZWFsJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhdWx0X2Rvb3Jfc2VhbF8yeDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NixcbiAgICB9KTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMucmFpbExhYmVscyA9IFtdO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5mbGlwQW5pbUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuZmxpcEFuaW1Qcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5hY3RpdmVMYXNlci5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmVuZHBvaW50Rmxhc2hUaW1lciA9IDA7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndmF1bHRfY2hhbWJlcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5hbWJpZW50R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcblxuICAgIC8vIEZsYW5rIHByb3BzOiBWYXVsdCBEb29yIFNlYWwgKGxlZnQpIGFuZCBBcnRpZmFjdC9FY2hvIFBlZGVzdGFsIChyaWdodClcbiAgICB0aGlzLnNlYWxTcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoMCwgMCwgJ3ZhdWx0X2Rvb3Jfc2VhbCcsIDApLnNldERlcHRoKDMpO1xuICAgIHRoaXMuYXJ0aWZhY3RTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLnNwcml0ZSgwLCAwLCAndmF1bHRfYXJ0aWZhY3RzJywgMClcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjcyKVxuICAgICAgLnNldERlcHRoKDMpO1xuICAgIHRoaXMuZWNob1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjaXBoZXJfZWNob19vcmInKS5zZXREZXB0aCg0KS5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIENocm9tZSBOdW1iZXIgTGluZSBDb250YWluZXIgKGZsaXBzIDE4MFx1MDBCMCBob3Jpem9udGFsbHkgb24gbmVnYXRpdmUgbXVsdGlwbHkvZGl2aWRlISlcbiAgICB0aGlzLnJhaWxDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5yYWlsR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJhaWxDb250YWluZXIuYWRkKHRoaXMucmFpbEdmeCk7XG5cbiAgICBmb3IgKGxldCB2ID0gdGhpcy5taW5UaWNrOyB2IDw9IHRoaXMubWF4VGljazsgdiArPSAyKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAyNiwgYCR7dn1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgICAgY29sb3I6IHYgPT09IDAgPyAnIzM4ZThmZicgOiAnI2M5ZGRlYicsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgICAuc2V0U2hhZG93KDAsIDIsICcjMDAwMDAwJywgNCk7XG4gICAgICB0aGlzLnJhaWxDb250YWluZXIuYWRkKGxibCk7XG4gICAgICB0aGlzLnJhaWxMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cblxuICAgIC8vIExhc2VyICYgRW5kcG9pbnQgTGF5ZXJcbiAgICB0aGlzLmxhc2VyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcblxuICAgIC8vIExvY2tzbWl0aCBNaXJyb3JlZCBMYXNlciBEaWFsIFNwcml0ZVxuICAgIHRoaXMuZGlhbFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsb2Nrc21pdGhfZGlhbCcpLnNldERlcHRoKDgpO1xuXG4gICAgLy8gUGFydGljbGVzICYgRmxhc2ggTGF5ZXJcbiAgICB0aGlzLnZmeEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gMTgwLWRlZ3JlZSBtaXJyb3IgZmxpcCBjYWxsb3V0IHRleHRcbiAgICB0aGlzLmZsaXBCYW5uZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTIxQzQgMTgwXHUwMEIwIFBPTEFSSVRZIEZMSVAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmZkMTY2JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldFNoYWRvdygwLCAyLCAnIzAwMDAwMCcsIDYpO1xuXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5nYW1lLmV2ZW50cy5lbWl0KCd2YXVsdC1zY2VuZS1yZWFkeScsIHRoaXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5yYWlsQ29udGFpbmVyIHx8ICF0aGlzLmRpYWxTcHJpdGUgfHwgIXRoaXMuc2VhbFNwcml0ZSB8fCAhdGhpcy5hcnRpZmFjdFNwcml0ZSB8fCAhdGhpcy5lY2hvU3ByaXRlKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IGggPCA0NjA7XG4gICAgdGhpcy5yYWlsQ2VudGVyWCA9IGN4O1xuICAgIHRoaXMucmFpbENlbnRlclkgPSBpc0NvbXBhY3QgPyBoICogMC42MiA6IGggKiAwLjYxO1xuICAgIHRoaXMucmFpbEhhbGZXaWR0aCA9IE1hdGgubWluKHcgKiAwLjMxLCBpc0NvbXBhY3QgPyAyNTAgOiAzNjUpO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZFxuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCd2YXVsdF9jaGFtYmVyJykuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuICAgIGlmICh0ZXggJiYgdGV4LndpZHRoID4gMCkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gdGV4LndpZHRoLCBoIC8gdGV4LmhlaWdodCk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oY3gsIGggKiAwLjUpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJhaWxDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5yYWlsQ2VudGVyWCwgdGhpcy5yYWlsQ2VudGVyWSk7XG4gICAgdGhpcy5yZWRyYXdSYWlsR3JhcGhpY3MoKTtcblxuICAgIC8vIEZsYW5rIHNwcml0ZXMgc2l6ZWQgY2xlYW5seSBzbyB0aGV5IG5ldmVyIG92ZXJsYXAgdGhlIHJhaWxcbiAgICBjb25zdCBmbGFua01hcmdpbiA9IE1hdGgubWF4KDU4LCAodyAtIHRoaXMucmFpbEhhbGZXaWR0aCAqIDIpICogMC4yNSk7XG4gICAgY29uc3QgbGVmdFggPSBNYXRoLm1heCg1NiwgdGhpcy5yYWlsQ2VudGVyWCAtIHRoaXMucmFpbEhhbGZXaWR0aCAtIGZsYW5rTWFyZ2luKTtcbiAgICBjb25zdCByaWdodFggPSBNYXRoLm1pbih3IC0gNTYsIHRoaXMucmFpbENlbnRlclggKyB0aGlzLnJhaWxIYWxmV2lkdGggKyBmbGFua01hcmdpbik7XG5cbiAgICBjb25zdCBzZWFsVGFyZ2V0ID0gaXNDb21wYWN0ID8gNjggOiBNYXRoLm1pbigxMTYsIHcgKiAwLjEpO1xuICAgIHRoaXMuc2VhbFNwcml0ZS5zZXRQb3NpdGlvbihsZWZ0WCwgdGhpcy5yYWlsQ2VudGVyWSkuc2V0U2NhbGUoc2VhbFRhcmdldCAvIDI1Nik7XG5cbiAgICBjb25zdCBhcnRUYXJnZXQgPSBpc0NvbXBhY3QgPyAxMTYgOiBNYXRoLm1pbigxODQsIHcgKiAwLjE0NSk7XG4gICAgdGhpcy5hcnRpZmFjdFNwcml0ZS5zZXRQb3NpdGlvbihyaWdodFgsIHRoaXMucmFpbENlbnRlclkpLnNldFNjYWxlKGFydFRhcmdldCAvIDUxMik7XG4gICAgdGhpcy5lY2hvU3ByaXRlLnNldFBvc2l0aW9uKHJpZ2h0WCwgdGhpcy5yYWlsQ2VudGVyWSkuc2V0U2NhbGUoKHNlYWxUYXJnZXQgKiAwLjkyKSAvIDI1Nik7XG5cbiAgICBjb25zdCBkaWFsVGFyZ2V0ID0gaXNDb21wYWN0ID8gNTQgOiA3NDtcbiAgICB0aGlzLmRpYWxTcHJpdGUuc2V0U2NhbGUoZGlhbFRhcmdldCAvIDI1Nik7XG5cbiAgICBpZiAodGhpcy5mbGlwQmFubmVyVGV4dCkge1xuICAgICAgdGhpcy5mbGlwQmFubmVyVGV4dC5zZXRQb3NpdGlvbih0aGlzLnJhaWxDZW50ZXJYLCB0aGlzLnJhaWxDZW50ZXJZIC0gKGlzQ29tcGFjdCA/IDU4IDogODgpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHZhbHVlVG9Mb2NhbFgodmFsOiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHQgPSAodmFsIC0gdGhpcy5taW5UaWNrKSAvICh0aGlzLm1heFRpY2sgLSB0aGlzLm1pblRpY2spO1xuICAgIHJldHVybiAtdGhpcy5yYWlsSGFsZldpZHRoICsgdCAqIHRoaXMucmFpbEhhbGZXaWR0aCAqIDI7XG4gIH1cblxuICBwcml2YXRlIHZhbHVlVG9Xb3JsZFgodmFsOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnJhaWxDZW50ZXJYICsgdGhpcy52YWx1ZVRvTG9jYWxYKHZhbCk7XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd1JhaWxHcmFwaGljcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucmFpbEdmeCkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLnJhaWxHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgaHcgPSB0aGlzLnJhaWxIYWxmV2lkdGg7XG4gICAgY29uc3QgYmFySCA9IDE0O1xuXG4gICAgLy8gT3V0ZXIgb3B0aWNhbCBob3VzaW5nIHBsYXRlIGJlaGluZCByYWlsXG4gICAgZy5maWxsU3R5bGUoMHgwNzBkMTQsIDAuODUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC1odyAtIDI2LCAtMjQsIChodyArIDI2KSAqIDIsIDc0LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCB0aGlzLmlzRWNob01vZGUgPyAweGZmZDE2NiA6IDB4NWM4OWEzLCAwLjU1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC1odyAtIDI2LCAtMjQsIChodyArIDI2KSAqIDIsIDc0LCAxMik7XG5cbiAgICAvLyBNZXRhbGxpYyBjaHJvbWUgcmFpbCBib2R5IChsYXllcmVkIGJldmVsKVxuICAgIGcuZmlsbFN0eWxlKDB4NDc1YTZiLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtaHcgLSAxMiwgLWJhckggKiAwLjUsIChodyArIDEyKSAqIDIsIGJhckgsIDYpO1xuICAgIGcuZmlsbFN0eWxlKDB4YzZkY2U5LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtaHcgLSAxMCwgLWJhckggKiAwLjUgKyAxLjUsIChodyArIDEwKSAqIDIsIDQsIDMpO1xuICAgIGcuZmlsbFN0eWxlKDB4MTgyMzJlLCAwLjkpO1xuICAgIGcuZmlsbFJlY3QoLWh3IC0gNiwgLTEuNSwgKGh3ICsgNikgKiAyLCAzKTtcblxuICAgIC8vIEVuZCBhcnJvd3Mgb24gY2hyb21lIHJhaWxcbiAgICBjb25zdCBhcnJvd0NvbG9yID0gdGhpcy5pc0VjaG9Nb2RlID8gMHhmZmQxNjYgOiAweDlmZDBlODtcbiAgICBnLmZpbGxTdHlsZShhcnJvd0NvbG9yLCAwLjk1KTtcbiAgICAvLyBMZWZ0IGFycm93XG4gICAgZy5maWxsVHJpYW5nbGUoLWh3IC0gMjAsIDAsIC1odyAtIDEwLCAtNywgLWh3IC0gMTAsIDcpO1xuICAgIC8vIFJpZ2h0IGFycm93XG4gICAgZy5maWxsVHJpYW5nbGUoaHcgKyAyMCwgMCwgaHcgKyAxMCwgLTcsIGh3ICsgMTAsIDcpO1xuXG4gICAgLy8gVGlja3MgZnJvbSAtMTAgdG8gKzEwXG4gICAgbGV0IGxhYmVsSWR4ID0gMDtcbiAgICBmb3IgKGxldCB2ID0gdGhpcy5taW5UaWNrOyB2IDw9IHRoaXMubWF4VGljazsgdisrKSB7XG4gICAgICBjb25zdCBseCA9IHRoaXMudmFsdWVUb0xvY2FsWCh2KTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSB2ICUgMiA9PT0gMDtcbiAgICAgIGNvbnN0IGlzWmVybyA9IHYgPT09IDA7XG4gICAgICBjb25zdCB0aWNrSCA9IGlzWmVybyA/IDE2IDogaXNNYWpvciA/IDEyIDogNztcbiAgICAgIGcubGluZVN0eWxlKGlzWmVybyA/IDIuNSA6IGlzTWFqb3IgPyAyIDogMS4yLCBpc1plcm8gPyAweDM4ZThmZiA6IDB4ZDhlYmY3LCBpc01ham9yID8gMC45NSA6IDAuNTUpO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKGx4LCAtdGlja0gpO1xuICAgICAgZy5saW5lVG8obHgsIHRpY2tIKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBpZiAoaXNNYWpvciAmJiB0aGlzLnJhaWxMYWJlbHNbbGFiZWxJZHhdKSB7XG4gICAgICAgIHRoaXMucmFpbExhYmVsc1tsYWJlbElkeF0uc2V0UG9zaXRpb24obHgsIDE4KTtcbiAgICAgICAgbGFiZWxJZHgrKztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3luY1N0YXRlKHBhcmFtczoge1xuICAgIGlzVGl0bGU6IGJvb2xlYW47XG4gICAgcHV6emxlOiBJbmVxdWFsaXR5UHV6emxlIHwgbnVsbDtcbiAgICBzdGFnZTogU29sdmVTdGFnZTtcbiAgICBjdXJyZW50T3A6IEluZXF1YWxpdHlPcDtcbiAgICBjaG9zZW5DbG9zZWQ6IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGUgPSBwYXJhbXMuaXNUaXRsZTtcbiAgICB0aGlzLmN1cnJlbnRTdGFnZSA9IHBhcmFtcy5zdGFnZTtcbiAgICB0aGlzLmNob3NlbkNsb3NlZCA9IHBhcmFtcy5jaG9zZW5DbG9zZWQ7XG4gICAgdGhpcy5haW1EaXIgPSBvcERpcmVjdGlvbihwYXJhbXMuY3VycmVudE9wKTtcblxuICAgIGNvbnN0IHByZXZFY2hvID0gdGhpcy5pc0VjaG9Nb2RlO1xuICAgIHRoaXMuaXNFY2hvTW9kZSA9IEJvb2xlYW4ocGFyYW1zLnB1enpsZT8uaXNFY2hvKTtcbiAgICBpZiAocHJldkVjaG8gIT09IHRoaXMuaXNFY2hvTW9kZSkge1xuICAgICAgdGhpcy5yZWRyYXdSYWlsR3JhcGhpY3MoKTtcbiAgICB9XG5cbiAgICBpZiAocGFyYW1zLnB1enpsZSkge1xuICAgICAgdGhpcy5hcnRpZmFjdEZyYW1lID0gcGFyYW1zLnB1enpsZS5hcnRpZmFjdEZyYW1lO1xuICAgICAgaWYgKHRoaXMuYXJ0aWZhY3RTcHJpdGUpIHtcbiAgICAgICAgdGhpcy5hcnRpZmFjdFNwcml0ZS5zZXRGcmFtZSh0aGlzLmFydGlmYWN0RnJhbWUpLnNldFZpc2libGUoIXRoaXMuaXNFY2hvTW9kZSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5lY2hvU3ByaXRlKSB7XG4gICAgICAgIHRoaXMuZWNob1Nwcml0ZS5zZXRWaXNpYmxlKHRoaXMuaXNFY2hvTW9kZSk7XG4gICAgICB9XG4gICAgICBpZiAocGFyYW1zLnN0YWdlID09PSAnYWxpZ24nIHx8IHBhcmFtcy5zdGFnZSA9PT0gJ3Jlc29sdmVkJykge1xuICAgICAgICB0aGlzLmRpYWxUYXJnZXRWYWx1ZSA9IHBhcmFtcy5wdXp6bGUuc29sdXRpb247XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRpYWxUYXJnZXRWYWx1ZSA9IDA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHBhcmFtcy5zdGFnZSA9PT0gJ3N0ZXAxJykge1xuICAgICAgdGhpcy5zZWFsVW5sb2NrZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuYWN0aXZlTGFzZXIuYWN0aXZlID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5zZWFsU3ByaXRlKSB0aGlzLnNlYWxTcHJpdGUuc2V0RnJhbWUoMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQb2xhcml0eUZsaXAoKTogdm9pZCB7XG4gICAgdGhpcy5mbGlwQW5pbUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5mbGlwQW5pbVByb2dyZXNzID0gMDtcbiAgICB0aGlzLm1pcnJvclN3ZWVwUHJvZ3Jlc3MgPSAwLjAwMTtcblxuICAgIC8vIEJ1cnN0IGN5YW4gJiBnb2xkIG1pcnJvciBzaGFyZHMgYWxvbmcgdGhlIGNocm9tZSByYWlsXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICBjb25zdCByeCA9IHRoaXMucmFpbENlbnRlclggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB0aGlzLnJhaWxIYWxmV2lkdGggKiAxLjk7XG4gICAgICBjb25zdCByeSA9IHRoaXMucmFpbENlbnRlclkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyNjtcbiAgICAgIGNvbnN0IGFuZ2xlID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BlZWQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeDogcngsXG4gICAgICAgIHk6IHJ5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweGZmZDE2NiA6IDB4MzhlOGZmLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmxpcEJhbm5lclRleHQpIHtcbiAgICAgIHRoaXMuZmxpcEJhbm5lclRleHQuc2V0QWxwaGEoMSkuc2V0U2NhbGUoMC44NSk7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5mbGlwQmFubmVyVGV4dCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmZsaXBCYW5uZXJUZXh0LFxuICAgICAgICBzY2FsZTogMS4wOCxcbiAgICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogdGhpcy5mbGlwQmFubmVyVGV4dCxcbiAgICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgICAgZHVyYXRpb246IDk1MCxcbiAgICAgICAgICAgIGRlbGF5OiA0NTAsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclN0ZXBQdWxzZShwb3NpdGl2ZSA9IHRydWUpOiB2b2lkIHtcbiAgICBjb25zdCBjb2xvciA9IHBvc2l0aXZlID8gMHgzOGU4ZmYgOiAweGZmMzY1ZTtcbiAgICBjb25zdCB4ID0gdGhpcy52YWx1ZVRvV29ybGRYKHRoaXMuZGlhbFZhbHVlKTtcbiAgICBjb25zdCB5ID0gdGhpcy5yYWlsQ2VudGVyWTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDE0O1xuICAgICAgY29uc3Qgc3AgPSA1NSArIE1hdGgucmFuZG9tKCkgKiA5MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3AsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4yLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckxhc2VyU2hvdChwYXJhbXM6IHtcbiAgICBoaXQ6IGJvb2xlYW47XG4gICAgZGlyOiAnbGVmdCcgfCAncmlnaHQnO1xuICAgIHZhbHVlOiBudW1iZXI7XG4gICAgY2xvc2VkOiBib29sZWFuO1xuICAgIGdob3N0RGlyPzogJ2xlZnQnIHwgJ3JpZ2h0JztcbiAgICBnaG9zdENsb3NlZD86IGJvb2xlYW47XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUxhc2VyID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgaGl0OiBwYXJhbXMuaGl0LFxuICAgICAgZGlyOiBwYXJhbXMuZGlyLFxuICAgICAgdmFsdWU6IHBhcmFtcy52YWx1ZSxcbiAgICAgIGNsb3NlZDogcGFyYW1zLmNsb3NlZCxcbiAgICAgIHRpbWVyOiAwLFxuICAgICAgZHVyYXRpb246IHBhcmFtcy5oaXQgPyAxLjI1IDogMC45NSxcbiAgICAgIGdob3N0RGlyOiBwYXJhbXMuZ2hvc3REaXIsXG4gICAgICBnaG9zdENsb3NlZDogcGFyYW1zLmdob3N0Q2xvc2VkLFxuICAgIH07XG5cbiAgICBjb25zdCBvcmlnaW5YID0gdGhpcy52YWx1ZVRvV29ybGRYKHBhcmFtcy52YWx1ZSk7XG4gICAgY29uc3Qgb3JpZ2luWSA9IHRoaXMucmFpbENlbnRlclk7XG5cbiAgICBpZiAocGFyYW1zLmhpdCkge1xuICAgICAgdGhpcy5lbmRwb2ludEZsYXNoVGltZXIgPSAwLjc1O1xuICAgICAgdGhpcy5zZWFsVW5sb2NrZWQgPSB0cnVlO1xuICAgICAgaWYgKHRoaXMuc2VhbFNwcml0ZSkgdGhpcy5zZWFsU3ByaXRlLnNldEZyYW1lKDEpO1xuXG4gICAgICAvLyBFbWVyYWxkIGJ1cnN0IGFsb25nIGVuZHBvaW50ICYgdGFyZ2V0IHpvbmVcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgICBjb25zdCBzcCA9IDc1ICsgTWF0aC5yYW5kb20oKSAqIDIyMDtcbiAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgeDogb3JpZ2luWCArIChwYXJhbXMuZGlyID09PSAncmlnaHQnID8gMSA6IC0xKSAqIE1hdGgucmFuZG9tKCkgKiAxNDAsXG4gICAgICAgICAgeTogb3JpZ2luWSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwLFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhmZmZmZmYgOiAweDEwZmY5YyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENyaW1zb24gZGVmbGVjdGlvbiBzcGFya3MgKyBzdWJ0bGUgY2FtZXJhIHNoYWtlXG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA1KTtcbiAgICAgIGNvbnN0IGRlZmxlY3RYID0gb3JpZ2luWCArIChwYXJhbXMuZGlyID09PSAncmlnaHQnID8gNjIgOiAtNjIpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IHNwID0gODAgKyBNYXRoLnJhbmRvbSgpICogMTgwO1xuICAgICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgICB4OiBkZWZsZWN0WCxcbiAgICAgICAgICB5OiBvcmlnaW5ZLFxuICAgICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwLFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgICAgc2l6ZTogMi41ICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhmZmE2YjggOiAweGZmMzY1ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldERpYWxXb3JsZFBvcygpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhaW1EaXI6ICdsZWZ0JyB8ICdyaWdodCcgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IE1hdGgucm91bmQodGhpcy5kaWFsU3ByaXRlPy54ID8/IHRoaXMucmFpbENlbnRlclgpLFxuICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmRpYWxTcHJpdGU/LnkgPz8gdGhpcy5yYWlsQ2VudGVyWSksXG4gICAgICBhaW1EaXI6IHRoaXMuYWltRGlyLFxuICAgIH07XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBTbW9vdGhseSBnbGlkZSBkaWFsIHRvIHRhcmdldCB2YWx1ZSBvbiBjaHJvbWUgcmFpbFxuICAgIGNvbnN0IHRhcmdldFZhbCA9IHRoaXMuaXNUaXRsZSA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuODUpICogNC41IDogdGhpcy5kaWFsVGFyZ2V0VmFsdWU7XG4gICAgdGhpcy5kaWFsVmFsdWUgKz0gKHRhcmdldFZhbCAtIHRoaXMuZGlhbFZhbHVlKSAqIE1hdGgubWluKDEsIGR0ICogMTApO1xuXG4gICAgLy8gMTgwLWRlZ3JlZSBob3Jpem9udGFsIG1pcnJvciBmbGlwIGFuaW1hdGlvbiBvbiByYWlsQ29udGFpbmVyXG4gICAgaWYgKHRoaXMuZmxpcEFuaW1BY3RpdmUgJiYgdGhpcy5yYWlsQ29udGFpbmVyKSB7XG4gICAgICB0aGlzLmZsaXBBbmltUHJvZ3Jlc3MgKz0gZHQgLyAwLjU2O1xuICAgICAgaWYgKHRoaXMuZmxpcEFuaW1Qcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZmxpcEFuaW1BY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5mbGlwQW5pbVByb2dyZXNzID0gMDtcbiAgICAgICAgdGhpcy5yYWlsQ29udGFpbmVyLnNldFNjYWxlKDEsIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gY29zKHBpICogcCkgZ29lcyAxIC0+IDAgLT4gLTEsIGdpdmluZyBhIHRydWUgMTgwLWRlZ3JlZSBvcHRpY2FsIG1pcnJvciBmbGlwIVxuICAgICAgICBjb25zdCBjID0gTWF0aC5jb3ModGhpcy5mbGlwQW5pbVByb2dyZXNzICogTWF0aC5QSSk7XG4gICAgICAgIGNvbnN0IHN4ID0gTWF0aC5hYnMoYykgPCAwLjA0ID8gMC4wNCA6IE1hdGguYWJzKGMpO1xuICAgICAgICB0aGlzLnJhaWxDb250YWluZXIuc2V0U2NhbGUoc3gsIDEgKyAoMSAtIHN4KSAqIDAuMDgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLm1pcnJvclN3ZWVwUHJvZ3Jlc3MgPiAwKSB7XG4gICAgICB0aGlzLm1pcnJvclN3ZWVwUHJvZ3Jlc3MgKz0gZHQgKiAxLjk7XG4gICAgICBpZiAodGhpcy5taXJyb3JTd2VlcFByb2dyZXNzID49IDEpIHRoaXMubWlycm9yU3dlZXBQcm9ncmVzcyA9IDA7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSBMb2Nrc21pdGggRGlhbCBTcHJpdGUgcG9zaXRpb24gJiBlbWl0dGVyIG5venpsZSByb3RhdGlvblxuICAgIGlmICh0aGlzLmRpYWxTcHJpdGUpIHtcbiAgICAgIGNvbnN0IGRpYWxYID0gdGhpcy52YWx1ZVRvV29ybGRYKHRoaXMuZGlhbFZhbHVlKTtcbiAgICAgIGNvbnN0IGlzQ29tcGFjdCA9IHRoaXMuc2NhbGUuaGVpZ2h0IDwgNDYwO1xuICAgICAgY29uc3QgZGlhbFkgPSB0aGlzLnJhaWxDZW50ZXJZIC0gKGlzQ29tcGFjdCA/IDM0IDogNDYpO1xuICAgICAgdGhpcy5kaWFsU3ByaXRlLnNldFBvc2l0aW9uKGRpYWxYLCBkaWFsWSk7XG5cbiAgICAgIGNvbnN0IHRhcmdldEFuZ2xlID0gdGhpcy5pc1RpdGxlXG4gICAgICAgID8gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC44NSkgPj0gMFxuICAgICAgICAgID8gMFxuICAgICAgICAgIDogMTgwXG4gICAgICAgIDogdGhpcy5haW1EaXIgPT09ICdyaWdodCdcbiAgICAgICAgPyAwXG4gICAgICAgIDogMTgwO1xuXG4gICAgICAvLyBTaG9ydGVzdCBhbmd1bGFyIGludGVycG9sYXRpb25cbiAgICAgIGxldCBkaWZmID0gdGFyZ2V0QW5nbGUgLSB0aGlzLmRpYWxTcHJpdGUuYW5nbGU7XG4gICAgICB3aGlsZSAoZGlmZiA+IDE4MCkgZGlmZiAtPSAzNjA7XG4gICAgICB3aGlsZSAoZGlmZiA8IC0xODApIGRpZmYgKz0gMzYwO1xuICAgICAgdGhpcy5kaWFsU3ByaXRlLmFuZ2xlICs9IGRpZmYgKiBNYXRoLm1pbigxLCBkdCAqIDE0KTtcbiAgICB9XG5cbiAgICAvLyBHZW50bGUgaG92ZXIgb24gQXJ0aWZhY3QgJiBFY2hvIHByaXNtXG4gICAgaWYgKHRoaXMuYXJ0aWZhY3RTcHJpdGUgJiYgdGhpcy5hcnRpZmFjdFNwcml0ZS52aXNpYmxlKSB7XG4gICAgICBjb25zdCBiYXNlWSA9IHRoaXMucmFpbENlbnRlclk7XG4gICAgICB0aGlzLmFydGlmYWN0U3ByaXRlLnkgPSBiYXNlWSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMikgKiA1O1xuICAgIH1cbiAgICBpZiAodGhpcy5lY2hvU3ByaXRlICYmIHRoaXMuZWNob1Nwcml0ZS52aXNpYmxlKSB7XG4gICAgICB0aGlzLmVjaG9TcHJpdGUueSA9IHRoaXMucmFpbENlbnRlclkgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjEpICogNjtcbiAgICAgIHRoaXMuZWNob1Nwcml0ZS5hbmdsZSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNikgKiA4O1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0FtYmllbnRFZmZlY3RzKCk7XG4gICAgdGhpcy5kcmF3TGFzZXJzQW5kRW5kcG9pbnQoZHQpO1xuICAgIHRoaXMuZHJhd1NwYXJrc0FuZEZsYXNoKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FtYmllbnRFZmZlY3RzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hbWJpZW50R2Z4KSByZXR1cm47XG4gICAgY29uc3QgZyA9IHRoaXMuYW1iaWVudEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgY29udGFpbm1lbnQgaGFsbyBiZWhpbmQgcmlnaHQgYXJ0aWZhY3QvZWNobyBwZWRlc3RhbFxuICAgIGlmICh0aGlzLmFydGlmYWN0U3ByaXRlKSB7XG4gICAgICBjb25zdCBheCA9IHRoaXMuYXJ0aWZhY3RTcHJpdGUueDtcbiAgICAgIGNvbnN0IGF5ID0gdGhpcy5yYWlsQ2VudGVyWTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC4yNSArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjQpO1xuICAgICAgY29uc3QgaGFsb0NvbG9yID0gdGhpcy5pc0VjaG9Nb2RlID8gMHhmZmQxNjYgOiB0aGlzLnNlYWxVbmxvY2tlZCA/IDB4MTBmZjljIDogMHgzOGU4ZmY7XG4gICAgICBnLmxpbmVTdHlsZSgyLCBoYWxvQ29sb3IsIHB1bHNlICsgMC4yNSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShheCwgYXksIDU0ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMikgKiAzKTtcbiAgICAgIGcuZmlsbFN0eWxlKGhhbG9Db2xvciwgcHVsc2UgKiAwLjI1KTtcbiAgICAgIGcuZmlsbENpcmNsZShheCwgYXksIDQ2KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgc3RhdHVzIGhhbG8gYmVoaW5kIGxlZnQgdmF1bHQgZG9vciBzZWFsXG4gICAgaWYgKHRoaXMuc2VhbFNwcml0ZSkge1xuICAgICAgY29uc3Qgc3ggPSB0aGlzLnNlYWxTcHJpdGUueDtcbiAgICAgIGNvbnN0IHN5ID0gdGhpcy5yYWlsQ2VudGVyWTtcbiAgICAgIGNvbnN0IHNlYWxDb2xvciA9IHRoaXMuc2VhbFVubG9ja2VkID8gMHgxMGZmOWMgOiAweGZmMzY1ZTtcbiAgICAgIGcubGluZVN0eWxlKDIsIHNlYWxDb2xvciwgMC4zNSArIDAuMTUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzKSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShzeCwgc3ksIDUwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdMYXNlcnNBbmRFbmRwb2ludChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxhc2VyR2Z4KSByZXR1cm47XG4gICAgY29uc3QgZyA9IHRoaXMubGFzZXJHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgcnkgPSB0aGlzLnJhaWxDZW50ZXJZO1xuICAgIGNvbnN0IGxlZnRFbmQgPSB0aGlzLnJhaWxDZW50ZXJYIC0gdGhpcy5yYWlsSGFsZldpZHRoIC0gMTg7XG4gICAgY29uc3QgcmlnaHRFbmQgPSB0aGlzLnJhaWxDZW50ZXJYICsgdGhpcy5yYWlsSGFsZldpZHRoICsgMTg7XG5cbiAgICAvLyBNaXJyb3Igc2hlZW4gc3dlZXAgYWNyb3NzIHRoZSByYWlsIGR1cmluZyBwb2xhcml0eSBmbGlwXG4gICAgaWYgKHRoaXMubWlycm9yU3dlZXBQcm9ncmVzcyA+IDApIHtcbiAgICAgIGNvbnN0IHN4ID0gbGVmdEVuZCArIChyaWdodEVuZCAtIGxlZnRFbmQpICogdGhpcy5taXJyb3JTd2VlcFByb2dyZXNzO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLnNpbih0aGlzLm1pcnJvclN3ZWVwUHJvZ3Jlc3MgKiBNYXRoLlBJKSAqIDAuNzU7XG4gICAgICBnLmZpbGxTdHlsZSgweDM4ZThmZiwgYWxwaGEgKiAwLjQ1KTtcbiAgICAgIGcuZmlsbFJlY3Qoc3ggLSAyOCwgcnkgLSAyNiwgNTYsIDUyKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCBhbHBoYSAqIDAuOCk7XG4gICAgICBnLmZpbGxSZWN0KHN4IC0gNCwgcnkgLSAyNiwgOCwgNTIpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmlzVGl0bGUpIHtcbiAgICAgIC8vIERlY29yYXRpdmUgY2FsaWJyYXRpb24gbGFzZXIgc3dlZXAgb24gdGl0bGUgc2NyZWVuXG4gICAgICBjb25zdCBvcmlnaW5YID0gdGhpcy52YWx1ZVRvV29ybGRYKHRoaXMuZGlhbFZhbHVlKTtcbiAgICAgIGNvbnN0IGRpclJpZ2h0ID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC44NSkgPj0gMDtcbiAgICAgIGNvbnN0IHRhcmdldFggPSBkaXJSaWdodCA/IHJpZ2h0RW5kIDogbGVmdEVuZDtcbiAgICAgIGcubGluZVN0eWxlKDgsIDB4MTBmZjljLCAwLjE4KTtcbiAgICAgIGcubGluZUJldHdlZW4ob3JpZ2luWCwgcnksIHRhcmdldFgsIHJ5KTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHgxMGZmOWMsIDAuNyk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKG9yaWdpblgsIHJ5LCB0YXJnZXRYLCByeSk7XG4gICAgICBnLmZpbGxTdHlsZSgweDEwZmY5YywgMC45NSk7XG4gICAgICBnLmZpbGxDaXJjbGUob3JpZ2luWCwgcnksIDcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG9yaWdpblggPSB0aGlzLnZhbHVlVG9Xb3JsZFgodGhpcy5kaWFsVmFsdWUpO1xuXG4gICAgLy8gTGl2ZSBhaW1pbmcgZ3VpZGUgaW4gU3RlcCAzIChhbGlnbiBzdGFnZSkgd2hlbiBub3QgYWN0aXZlbHkgZmlyaW5nXG4gICAgaWYgKHRoaXMuY3VycmVudFN0YWdlID09PSAnYWxpZ24nICYmICF0aGlzLmFjdGl2ZUxhc2VyLmFjdGl2ZSkge1xuICAgICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMuYWltRGlyID09PSAncmlnaHQnID8gcmlnaHRFbmQgOiBsZWZ0RW5kO1xuICAgICAgY29uc3QgZ3VpZGVDb2xvciA9IHRoaXMuaXNFY2hvTW9kZSA/IDB4ZmZkMTY2IDogMHgzOGU4ZmY7XG5cbiAgICAgIC8vIERhc2hlZCBhaW1pbmcgcmF5XG4gICAgICBnLmxpbmVTdHlsZSgzLCBndWlkZUNvbG9yLCAwLjMyKTtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxODtcbiAgICAgIGNvbnN0IGRpclNpZ24gPSB0aGlzLmFpbURpciA9PT0gJ3JpZ2h0JyA/IDEgOiAtMTtcbiAgICAgIGZvciAobGV0IHggPSBvcmlnaW5YICsgZGlyU2lnbiAqIDE0OyBkaXJTaWduID4gMCA/IHggPCB0YXJnZXRYIDogeCA+IHRhcmdldFg7IHggKz0gZGlyU2lnbiAqIHN0ZXApIHtcbiAgICAgICAgY29uc3QgbmV4dFggPSBkaXJTaWduID4gMCA/IE1hdGgubWluKHRhcmdldFgsIHggKyA5KSA6IE1hdGgubWF4KHRhcmdldFgsIHggLSA5KTtcbiAgICAgICAgZy5saW5lQmV0d2Vlbih4LCByeSwgbmV4dFgsIHJ5KTtcbiAgICAgIH1cblxuICAgICAgLy8gRGlyZWN0aW9uIGFycm93aGVhZCBhdCBlbmQgb2YgcmFpbFxuICAgICAgZy5maWxsU3R5bGUoZ3VpZGVDb2xvciwgMC44NSk7XG4gICAgICBpZiAodGhpcy5haW1EaXIgPT09ICdyaWdodCcpIHtcbiAgICAgICAgZy5maWxsVHJpYW5nbGUocmlnaHRFbmQgKyA0LCByeSwgcmlnaHRFbmQgLSAxMCwgcnkgLSA4LCByaWdodEVuZCAtIDEwLCByeSArIDgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5maWxsVHJpYW5nbGUobGVmdEVuZCAtIDQsIHJ5LCBsZWZ0RW5kICsgMTAsIHJ5IC0gOCwgbGVmdEVuZCArIDEwLCByeSArIDgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDcmlzcCBPcGVuIG9yIENsb3NlZCBFbmRwb2ludCBtYXJrZXIgYXQgeCA9IGtcbiAgICAgIHRoaXMuZHJhd0VuZHBvaW50TWFya2VyKGcsIG9yaWdpblgsIHJ5LCB0aGlzLmNob3NlbkNsb3NlZCwgZ3VpZGVDb2xvcik7XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIExhc2VyIFNob3QgKEVtZXJhbGQgTG9jayBvciBDcmltc29uIERlZmxlY3Rpb24pXG4gICAgaWYgKHRoaXMuYWN0aXZlTGFzZXIuYWN0aXZlKSB7XG4gICAgICB0aGlzLmFjdGl2ZUxhc2VyLnRpbWVyICs9IGR0O1xuICAgICAgY29uc3QgcCA9IE1hdGgubWluKDEsIHRoaXMuYWN0aXZlTGFzZXIudGltZXIgLyB0aGlzLmFjdGl2ZUxhc2VyLmR1cmF0aW9uKTtcbiAgICAgIGNvbnN0IGZhZGUgPSBwIDwgMC43NSA/IDEgOiAxIC0gKHAgLSAwLjc1KSAvIDAuMjU7XG5cbiAgICAgIGNvbnN0IG94ID0gdGhpcy52YWx1ZVRvV29ybGRYKHRoaXMuYWN0aXZlTGFzZXIudmFsdWUpO1xuICAgICAgY29uc3QgdHggPSB0aGlzLmFjdGl2ZUxhc2VyLmRpciA9PT0gJ3JpZ2h0JyA/IHJpZ2h0RW5kIDogbGVmdEVuZDtcblxuICAgICAgaWYgKHRoaXMuYWN0aXZlTGFzZXIuaGl0KSB7XG4gICAgICAgIC8vIEJyaWxsaWFudCBFbWVyYWxkIExhc2VyIExvY2sgQmVhbSFcbiAgICAgICAgZy5saW5lU3R5bGUoMTgsIDB4MTBmZjljLCAwLjIyICogZmFkZSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ob3gsIHJ5LCB0eCwgcnkpO1xuICAgICAgICBnLmxpbmVTdHlsZSg5LCAweDEwZmY5YywgMC41NSAqIGZhZGUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKG94LCByeSwgdHgsIHJ5KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMy41LCAweGZmZmZmZiwgMC45NSAqIGZhZGUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKG94LCByeSwgdHgsIHJ5KTtcblxuICAgICAgICAvLyBFbWVyYWxkIGFycm93IGxvY2sgdGlwXG4gICAgICAgIGcuZmlsbFN0eWxlKDB4MTBmZjljLCBmYWRlKTtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlTGFzZXIuZGlyID09PSAncmlnaHQnKSB7XG4gICAgICAgICAgZy5maWxsVHJpYW5nbGUocmlnaHRFbmQgKyA2LCByeSwgcmlnaHRFbmQgLSAxMiwgcnkgLSAxMCwgcmlnaHRFbmQgLSAxMiwgcnkgKyAxMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZy5maWxsVHJpYW5nbGUobGVmdEVuZCAtIDYsIHJ5LCBsZWZ0RW5kICsgMTIsIHJ5IC0gMTAsIGxlZnRFbmQgKyAxMiwgcnkgKyAxMCk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmRyYXdFbmRwb2ludE1hcmtlcihnLCBveCwgcnksIHRoaXMuYWN0aXZlTGFzZXIuY2xvc2VkLCAweDEwZmY5Yyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDcmltc29uIExhc2VyIE1pc3MgKyBNaXJyb3IgRGVmbGVjdGlvbiFcbiAgICAgICAgY29uc3QgZGVmbGVjdFggPSBveCArICh0aGlzLmFjdGl2ZUxhc2VyLmRpciA9PT0gJ3JpZ2h0JyA/IDY4IDogLTY4KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMTQsIDB4ZmYzNjVlLCAwLjI2ICogZmFkZSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ob3gsIHJ5LCBkZWZsZWN0WCwgcnkpO1xuICAgICAgICBnLmxpbmVTdHlsZSg1LCAweGZmMzY1ZSwgMC44NSAqIGZhZGUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKG94LCByeSwgZGVmbGVjdFgsIHJ5KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuOSAqIGZhZGUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKG94LCByeSwgZGVmbGVjdFgsIHJ5KTtcblxuICAgICAgICAvLyBEZWZsZWN0ZWQgcmljb2NoZXQgcmF5c1xuICAgICAgICBnLmxpbmVTdHlsZSgzLCAweGZmMzY1ZSwgMC43ICogZmFkZSk7XG4gICAgICAgIGcubGluZUJldHdlZW4oZGVmbGVjdFgsIHJ5LCBkZWZsZWN0WCAtICh0aGlzLmFjdGl2ZUxhc2VyLmRpciA9PT0gJ3JpZ2h0JyA/IDI4IDogLTI4KSwgcnkgLSA0Mik7XG4gICAgICAgIGcubGluZUJldHdlZW4oZGVmbGVjdFgsIHJ5LCBkZWZsZWN0WCAtICh0aGlzLmFjdGl2ZUxhc2VyLmRpciA9PT0gJ3JpZ2h0JyA/IDI0IDogLTI0KSwgcnkgKyAzOCk7XG5cbiAgICAgICAgLy8gR2hvc3QgaGludCBvZiB0cnVlIHRhcmdldCB6b25lIHNvIHBsYXllciBpbW1lZGlhdGVseSB1bmRlcnN0YW5kcyB0aGUgcG9sYXJpdHkhXG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZUxhc2VyLmdob3N0RGlyKSB7XG4gICAgICAgICAgY29uc3QgZ3ggPSB0aGlzLmFjdGl2ZUxhc2VyLmdob3N0RGlyID09PSAncmlnaHQnID8gcmlnaHRFbmQgOiBsZWZ0RW5kO1xuICAgICAgICAgIGcubGluZVN0eWxlKDYsIDB4MTBmZjljLCAwLjIyICogZmFkZSk7XG4gICAgICAgICAgZy5saW5lQmV0d2VlbihveCwgcnksIGd4LCByeSk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmRyYXdFbmRwb2ludE1hcmtlcihnLCBveCwgcnksIHRoaXMuYWN0aXZlTGFzZXIuY2xvc2VkLCAweGZmMzY1ZSk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmFjdGl2ZUxhc2VyLnRpbWVyID49IHRoaXMuYWN0aXZlTGFzZXIuZHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy5hY3RpdmVMYXNlci5hY3RpdmUgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdFbmRwb2ludE1hcmtlcihcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBjbG9zZWQ6IGJvb2xlYW4sXG4gICAgY29sb3I6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgLy8gT3V0ZXIgb3B0aWNhbCBnbG93IHJpbmdcbiAgICBnLmxpbmVTdHlsZSg0LCBjb2xvciwgMC4zNSk7XG4gICAgZy5zdHJva2VDaXJjbGUoeCwgeSwgMTQpO1xuXG4gICAgaWYgKGNsb3NlZCkge1xuICAgICAgZy5maWxsU3R5bGUoY29sb3IsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHgsIHksIDkuNSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMC45KTtcbiAgICAgIGcuZmlsbENpcmNsZSh4LCB5LCA0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgZy5maWxsU3R5bGUoMHgwNzBjMTIsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHgsIHksIDkuNSk7XG4gICAgICBnLmxpbmVTdHlsZSgzLjIsIGNvbG9yLCAxKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHgsIHksIDkuNSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BhcmtzQW5kRmxhc2goZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy52ZnhHZngpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy52ZnhHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gRW1lcmFsZCBlbmRwb2ludCBzZWFsIGZsYXNoXG4gICAgaWYgKHRoaXMuZW5kcG9pbnRGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5lbmRwb2ludEZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmVuZHBvaW50Rmxhc2hUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmVuZHBvaW50Rmxhc2hUaW1lciAvIDAuNzU7XG4gICAgICBjb25zdCBleCA9IHRoaXMudmFsdWVUb1dvcmxkWCh0aGlzLmRpYWxWYWx1ZSk7XG4gICAgICBjb25zdCBleSA9IHRoaXMucmFpbENlbnRlclk7XG4gICAgICBjb25zdCByID0gMTQgKyAoMSAtIHQpICogNTg7XG4gICAgICBnLmxpbmVTdHlsZSg0ICogdCwgMHgxMGZmOWMsIHQgKiAwLjkpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoZXgsIGV5LCByKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTBmZjljLCB0ICogMC4zNSk7XG4gICAgICBnLmZpbGxDaXJjbGUoZXgsIGV5LCAyMiAqIHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSAmIHJlbmRlciBzcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSArPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBzLnggKz0gcy52eCAqIGR0O1xuICAgICAgcy55ICs9IHMudnkgKiBkdDtcbiAgICAgIHMudnggKj0gMC45NTtcbiAgICAgIHMudnkgKj0gMC45NTtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIGcuZmlsbFN0eWxlKHMuY29sb3IsIGFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShzLngsIHMueSwgcy5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEluZXF1YWxpdHlPcCwgSW5lcXVhbGl0eVB1enpsZSwgT3BlcmF0aW9uQ2hvaWNlLCBQdXp6bGVGb3JtIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQVJUSUZBQ1RTID0gW1xuICB7IG5hbWU6ICdFbWVyYWxkIFByaXNtJywgZnJhbWU6IDAgfSxcbiAgeyBuYW1lOiAnU29sYXIgQXN0cm9sYWJlJywgZnJhbWU6IDEgfSxcbiAgeyBuYW1lOiAnU2FwcGhpcmUgVGVzc2VyYWN0JywgZnJhbWU6IDIgfSxcbiAgeyBuYW1lOiAnT2JzaWRpYW4gQ3Jvd24nLCBmcmFtZTogMyB9LFxuXSBhcyBjb25zdDtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE9wU3ltYm9sKG9wOiBJbmVxdWFsaXR5T3ApOiBzdHJpbmcge1xuICBzd2l0Y2ggKG9wKSB7XG4gICAgY2FzZSAnPCc6IHJldHVybiAnPCc7XG4gICAgY2FzZSAnPic6IHJldHVybiAnPic7XG4gICAgY2FzZSAnPD0nOiByZXR1cm4gJ1x1MjI2NCc7XG4gICAgY2FzZSAnPj0nOiByZXR1cm4gJ1x1MjI2NSc7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZsaXBPcChvcDogSW5lcXVhbGl0eU9wKTogSW5lcXVhbGl0eU9wIHtcbiAgc3dpdGNoIChvcCkge1xuICAgIGNhc2UgJzwnOiByZXR1cm4gJz4nO1xuICAgIGNhc2UgJz4nOiByZXR1cm4gJzwnO1xuICAgIGNhc2UgJzw9JzogcmV0dXJuICc+PSc7XG4gICAgY2FzZSAnPj0nOiByZXR1cm4gJzw9JztcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gb3BJc0Nsb3NlZChvcDogSW5lcXVhbGl0eU9wKTogYm9vbGVhbiB7XG4gIHJldHVybiBvcCA9PT0gJzw9JyB8fCBvcCA9PT0gJz49Jztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG9wRGlyZWN0aW9uKG9wOiBJbmVxdWFsaXR5T3ApOiAnbGVmdCcgfCAncmlnaHQnIHtcbiAgcmV0dXJuIG9wID09PSAnPCcgfHwgb3AgPT09ICc8PScgPyAnbGVmdCcgOiAncmlnaHQnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0TGVmdFN0ZXAwKGZvcm06IFB1enpsZUZvcm0sIGNvZWZmOiBudW1iZXIsIGNvbnN0YW50OiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCB2YXJQYXJ0ID1cbiAgICBmb3JtID09PSAnbXVsJ1xuICAgICAgPyBjb2VmZiA9PT0gLTFcbiAgICAgICAgPyAnLXgnXG4gICAgICAgIDogYCR7Y29lZmZ9eGBcbiAgICAgIDogY29lZmYgPCAwXG4gICAgICA/IGB4IC8gKCR7Y29lZmZ9KWBcbiAgICAgIDogYHggLyAke2NvZWZmfWA7XG4gIGNvbnN0IHNpZ24gPSBjb25zdGFudCA+PSAwID8gJysnIDogJ1x1MjIxMic7XG4gIHJldHVybiBgJHt2YXJQYXJ0fSAke3NpZ259ICR7TWF0aC5hYnMoY29uc3RhbnQpfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRMZWZ0U3RlcDEoZm9ybTogUHV6emxlRm9ybSwgY29lZmY6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChmb3JtID09PSAnbXVsJykge1xuICAgIHJldHVybiBjb2VmZiA9PT0gLTEgPyAnLXgnIDogYCR7Y29lZmZ9eGA7XG4gIH1cbiAgcmV0dXJuIGNvZWZmIDwgMCA/IGB4IC8gKCR7Y29lZmZ9KWAgOiBgeCAvICR7Y29lZmZ9YDtcbn1cblxuZnVuY3Rpb24gc2h1ZmZsZVdpdGhTZWVkPFQ+KGl0ZW1zOiBUW10sIHNlZWQ6IG51bWJlcik6IFRbXSB7XG4gIGNvbnN0IGFyciA9IFsuLi5pdGVtc107XG4gIGxldCBzID0gc2VlZCA+Pj4gMDtcbiAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIGNvbnN0IGogPSBzICUgKGkgKyAxKTtcbiAgICBbYXJyW2ldLCBhcnJbal1dID0gW2FycltqXSwgYXJyW2ldXTtcbiAgfVxuICByZXR1cm4gYXJyO1xufVxuXG5mdW5jdGlvbiBidWlsZFN0ZXAxQ2hvaWNlcyhcbiAgZm9ybTogUHV6emxlRm9ybSxcbiAgY29lZmY6IG51bWJlcixcbiAgY29uc3RhbnQ6IG51bWJlcixcbiAgc2VlZDogbnVtYmVyLFxuKTogT3BlcmF0aW9uQ2hvaWNlW10ge1xuICBjb25zdCBhYnNCID0gTWF0aC5hYnMoY29uc3RhbnQpO1xuICBjb25zdCBhYnNBID0gTWF0aC5hYnMoY29lZmYpO1xuICBjb25zdCBjb3JyZWN0TGFiZWwgPSBjb25zdGFudCA+IDAgPyBgXHUyMjEyICR7YWJzQn1gIDogYCsgJHthYnNCfWA7XG4gIGNvbnN0IHdyb25nU2lnbkxhYmVsID0gY29uc3RhbnQgPiAwID8gYCsgJHthYnNCfWAgOiBgXHUyMjEyICR7YWJzQn1gO1xuICBjb25zdCBwcmVtYXR1cmVTdGVwMkxhYmVsID1cbiAgICBmb3JtID09PSAnbXVsJ1xuICAgICAgPyBjb2VmZiA8IDBcbiAgICAgICAgPyBgXHUwMEY3ICgke2NvZWZmfSlgXG4gICAgICAgIDogYFx1MDBGNyAke2NvZWZmfWBcbiAgICAgIDogY29lZmYgPCAwXG4gICAgICA/IGBcdTAwRDcgKCR7Y29lZmZ9KWBcbiAgICAgIDogYFx1MDBENyAke2NvZWZmfWA7XG5cbiAgbGV0IGZvdXJ0aExhYmVsID0gY29uc3RhbnQgPiAwID8gYFx1MjIxMiAke2Fic0F9YCA6IGArICR7YWJzQX1gO1xuICBpZiAoZm91cnRoTGFiZWwgPT09IGNvcnJlY3RMYWJlbCB8fCBmb3VydGhMYWJlbCA9PT0gd3JvbmdTaWduTGFiZWwpIHtcbiAgICBmb3VydGhMYWJlbCA9IGNvbnN0YW50ID4gMCA/IGBcdTIyMTIgJHthYnNCICsgMn1gIDogYCsgJHthYnNCICsgMn1gO1xuICB9XG5cbiAgY29uc3QgcmF3OiBPcGVyYXRpb25DaG9pY2VbXSA9IFtcbiAgICB7XG4gICAgICBpZDogJ3MxLWNvcnJlY3QnLFxuICAgICAgbGFiZWw6IGNvcnJlY3RMYWJlbCxcbiAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIGhpbnQ6ICcnLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdzMS13cm9uZy1zaWduJyxcbiAgICAgIGxhYmVsOiB3cm9uZ1NpZ25MYWJlbCxcbiAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICBoaW50OlxuICAgICAgICBjb25zdGFudCA+IDBcbiAgICAgICAgICA/IGBVc2UgdGhlIGludmVyc2Ugb2YgKyAke2Fic0J9OiBzdWJ0cmFjdCAke2Fic0J9IGZyb20gYm90aCBzaWRlcy5gXG4gICAgICAgICAgOiBgVXNlIHRoZSBpbnZlcnNlIG9mIFx1MjIxMiAke2Fic0J9OiBhZGQgJHthYnNCfSB0byBib3RoIHNpZGVzLmAsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3MxLXByZW1hdHVyZScsXG4gICAgICBsYWJlbDogcHJlbWF0dXJlU3RlcDJMYWJlbCxcbiAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICBoaW50OiBgSXNvbGF0ZSB0aGUgdmFyaWFibGUgdGVybSBmaXJzdCBieSB1bmRvaW5nICR7Y29uc3RhbnQgPiAwID8gYCsgJHthYnNCfWAgOiBgXHUyMjEyICR7YWJzQn1gfS5gLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdzMS13cm9uZy1udW0nLFxuICAgICAgbGFiZWw6IGZvdXJ0aExhYmVsLFxuICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIGhpbnQ6IGBDYW5jZWwgdGhlIGNvbnN0YW50IHRlcm0gKCR7Y29uc3RhbnQgPiAwID8gYCsgJHthYnNCfWAgOiBgXHUyMjEyICR7YWJzQn1gfSkgZmlyc3QuYCxcbiAgICB9LFxuICBdO1xuXG4gIHJldHVybiBzaHVmZmxlV2l0aFNlZWQocmF3LCBzZWVkKTtcbn1cblxuZnVuY3Rpb24gYnVpbGRTdGVwMkNob2ljZXMoXG4gIGZvcm06IFB1enpsZUZvcm0sXG4gIGNvZWZmOiBudW1iZXIsXG4gIHNlZWQ6IG51bWJlcixcbik6IE9wZXJhdGlvbkNob2ljZVtdIHtcbiAgY29uc3QgYWJzQSA9IE1hdGguYWJzKGNvZWZmKTtcbiAgY29uc3QgaXNOZWcgPSBjb2VmZiA8IDA7XG5cbiAgaWYgKGZvcm0gPT09ICdtdWwnKSB7XG4gICAgY29uc3QgY29ycmVjdExhYmVsID0gaXNOZWcgPyBgXHUwMEY3ICgke2NvZWZmfSlgIDogYFx1MDBGNyAke2NvZWZmfWA7XG4gICAgY29uc3QgZmxpcHBlZFNpZ25MYWJlbCA9IGlzTmVnID8gYFx1MDBGNyAke2Fic0F9YCA6IGBcdTAwRjcgKC0ke2Fic0F9KWA7XG4gICAgY29uc3Qgd3JvbmdPcExhYmVsID0gaXNOZWcgPyBgXHUwMEQ3ICgke2NvZWZmfSlgIDogYFx1MDBENyAke2NvZWZmfWA7XG4gICAgY29uc3QgYWRkU3ViTGFiZWwgPSBpc05lZyA/IGArICR7YWJzQX1gIDogYFx1MjIxMiAke2Fic0F9YDtcblxuICAgIGNvbnN0IHJhdzogT3BlcmF0aW9uQ2hvaWNlW10gPSBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczItY29ycmVjdCcsXG4gICAgICAgIGxhYmVsOiBjb3JyZWN0TGFiZWwsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgaXNOZWdhdGl2ZUZhY3RvcjogaXNOZWcsXG4gICAgICAgIGhpbnQ6ICcnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMi13cm9uZy1zaWduJyxcbiAgICAgICAgbGFiZWw6IGZsaXBwZWRTaWduTGFiZWwsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGlzTmVnXG4gICAgICAgICAgPyBgRGl2aWRlIGJ5IHRoZSBmdWxsIG5lZ2F0aXZlIGNvZWZmaWNpZW50ICgke2NvZWZmfSkgdG8gZ2V0ICt4LmBcbiAgICAgICAgICA6IGBUaGUgY29lZmZpY2llbnQgaXMgcG9zaXRpdmUgJHtjb2VmZn0sIHNvIGRpdmlkZSBieSArJHtjb2VmZn0uYCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczItd3Jvbmctb3AnLFxuICAgICAgICBsYWJlbDogd3JvbmdPcExhYmVsLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBoaW50OiBgJHtjb2VmZn14IG1lYW5zICR7Y29lZmZ9IHRpbWVzIHggXHUyMDE0IGRpdmlkZSBib3RoIHNpZGVzIGJ5ICR7Y29lZmZ9LmAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyLWFkZC1zdWInLFxuICAgICAgICBsYWJlbDogYWRkU3ViTGFiZWwsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGBVbmRvIG11bHRpcGxpY2F0aW9uIGJ5ICR7Y29lZmZ9IHdpdGggZGl2aXNpb24sIG5vdCBhZGRpdGlvbi9zdWJ0cmFjdGlvbi5gLFxuICAgICAgfSxcbiAgICBdO1xuICAgIHJldHVybiBzaHVmZmxlV2l0aFNlZWQocmF3LCBzZWVkICsgMTcpO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IGNvcnJlY3RMYWJlbCA9IGlzTmVnID8gYFx1MDBENyAoJHtjb2VmZn0pYCA6IGBcdTAwRDcgJHtjb2VmZn1gO1xuICAgIGNvbnN0IGZsaXBwZWRTaWduTGFiZWwgPSBpc05lZyA/IGBcdTAwRDcgJHthYnNBfWAgOiBgXHUwMEQ3ICgtJHthYnNBfSlgO1xuICAgIGNvbnN0IHdyb25nT3BMYWJlbCA9IGlzTmVnID8gYFx1MDBGNyAoJHtjb2VmZn0pYCA6IGBcdTAwRjcgJHtjb2VmZn1gO1xuICAgIGNvbnN0IGFkZFN1YkxhYmVsID0gaXNOZWcgPyBgKyAke2Fic0F9YCA6IGBcdTIyMTIgJHthYnNBfWA7XG5cbiAgICBjb25zdCByYXc6IE9wZXJhdGlvbkNob2ljZVtdID0gW1xuICAgICAge1xuICAgICAgICBpZDogJ3MyLWNvcnJlY3QnLFxuICAgICAgICBsYWJlbDogY29ycmVjdExhYmVsLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGlzTmVnYXRpdmVGYWN0b3I6IGlzTmVnLFxuICAgICAgICBoaW50OiAnJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczItd3Jvbmctc2lnbicsXG4gICAgICAgIGxhYmVsOiBmbGlwcGVkU2lnbkxhYmVsLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBoaW50OiBpc05lZ1xuICAgICAgICAgID8gYE11bHRpcGx5IGJ5IHRoZSBuZWdhdGl2ZSBkZW5vbWluYXRvciAoJHtjb2VmZn0pIHRvIGlzb2xhdGUgK3guYFxuICAgICAgICAgIDogYFRoZSBkZW5vbWluYXRvciBpcyBwb3NpdGl2ZSAke2NvZWZmfSwgc28gbXVsdGlwbHkgYnkgKyR7Y29lZmZ9LmAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyLXdyb25nLW9wJyxcbiAgICAgICAgbGFiZWw6IHdyb25nT3BMYWJlbCxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgaGludDogYHggLyAoJHtjb2VmZn0pIGlzIGRpdmlzaW9uIFx1MjAxNCBtdWx0aXBseSBib3RoIHNpZGVzIGJ5ICR7Y29lZmZ9LmAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyLWFkZC1zdWInLFxuICAgICAgICBsYWJlbDogYWRkU3ViTGFiZWwsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6IGBVbmRvIGRpdmlzaW9uIGJ5ICR7Y29lZmZ9IHdpdGggbXVsdGlwbGljYXRpb24sIG5vdCBhZGRpdGlvbi9zdWJ0cmFjdGlvbi5gLFxuICAgICAgfSxcbiAgICBdO1xuICAgIHJldHVybiBzaHVmZmxlV2l0aFNlZWQocmF3LCBzZWVkICsgMjkpO1xuICB9XG59XG5cbmludGVyZmFjZSBQdXp6bGVTcGVjIHtcbiAgZm9ybTogUHV6emxlRm9ybTtcbiAgY29lZmY6IG51bWJlcjtcbiAgY29uc3RhbnQ6IG51bWJlcjtcbiAgc29sdXRpb246IG51bWJlcjtcbiAgaW5pdGlhbE9wOiBJbmVxdWFsaXR5T3A7XG59XG5cbmZ1bmN0aW9uIGNyZWF0ZVB1enpsZShcbiAgc3BlYzogUHV6emxlU3BlYyxcbiAgdmF1bHRJbmRleDogbnVtYmVyLFxuICBpc0VjaG86IGJvb2xlYW4sXG4gIHNlZWQ6IG51bWJlcixcbik6IEluZXF1YWxpdHlQdXp6bGUge1xuICBjb25zdCB7IGZvcm0sIGNvZWZmLCBjb25zdGFudCwgc29sdXRpb24sIGluaXRpYWxPcCB9ID0gc3BlYztcbiAgY29uc3QgcmhzQWZ0ZXJTdGVwMSA9IGZvcm0gPT09ICdtdWwnID8gY29lZmYgKiBzb2x1dGlvbiA6IHNvbHV0aW9uIC8gY29lZmY7XG4gIGNvbnN0IHJocyA9IHJoc0FmdGVyU3RlcDEgKyBjb25zdGFudDtcbiAgY29uc3QgbmVlZHNGbGlwID0gY29lZmYgPCAwO1xuICBjb25zdCBmaW5hbE9wID0gbmVlZHNGbGlwID8gZmxpcE9wKGluaXRpYWxPcCkgOiBpbml0aWFsT3A7XG4gIGNvbnN0IGFydGlmYWN0ID0gQVJUSUZBQ1RTW01hdGguZmxvb3IodmF1bHRJbmRleCAvIDIpICUgQVJUSUZBQ1RTLmxlbmd0aF07XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogYCR7aXNFY2hvID8gJ2VjaG8nIDogJ3ZhdWx0J30tJHt2YXVsdEluZGV4fS0ke3NlZWR9YCxcbiAgICB2YXVsdEluZGV4LFxuICAgIGFydGlmYWN0TmFtZTogaXNFY2hvID8gJ0NpcGhlciBFY2hvIFByaXNtJyA6IGFydGlmYWN0Lm5hbWUsXG4gICAgYXJ0aWZhY3RGcmFtZTogYXJ0aWZhY3QuZnJhbWUsXG4gICAgaXNFY2hvLFxuICAgIGZvcm0sXG4gICAgY29lZmYsXG4gICAgY29uc3RhbnQsXG4gICAgcmhzLFxuICAgIGluaXRpYWxPcCxcbiAgICByaHNBZnRlclN0ZXAxLFxuICAgIHNvbHV0aW9uLFxuICAgIG5lZWRzRmxpcCxcbiAgICBmaW5hbE9wLFxuICAgIGlzQ2xvc2VkRW5kcG9pbnQ6IG9wSXNDbG9zZWQoZmluYWxPcCksXG4gICAgc3RlcDFDaG9pY2VzOiBidWlsZFN0ZXAxQ2hvaWNlcyhmb3JtLCBjb2VmZiwgY29uc3RhbnQsIHNlZWQpLFxuICAgIHN0ZXAyQ2hvaWNlczogYnVpbGRTdGVwMkNob2ljZXMoZm9ybSwgY29lZmYsIHNlZWQpLFxuICB9O1xufVxuXG5jb25zdCBDVVJBVEVEX0ZJUlNUX1JVTjogUHV6emxlU3BlY1tdID0gW1xuICAvLyBWYXVsdCAxOiBFbWVyYWxkIFByaXNtXG4gIHsgZm9ybTogJ211bCcsIGNvZWZmOiAtNCwgY29uc3RhbnQ6IDcsIHNvbHV0aW9uOiAtNCwgaW5pdGlhbE9wOiAnPD0nIH0sICAgLy8gLTR4ICsgNyA8PSAyMyAtPiB4ID49IC00XG4gIHsgZm9ybTogJ211bCcsIGNvZWZmOiAzLCBjb25zdGFudDogLTUsIHNvbHV0aW9uOiA0LCBpbml0aWFsT3A6ICc+JyB9LCAgICAgLy8gM3ggLSA1ID4gNyAtPiB4ID4gNFxuICAvLyBWYXVsdCAyOiBTb2xhciBBc3Ryb2xhYmVcbiAgeyBmb3JtOiAnbXVsJywgY29lZmY6IC0yLCBjb25zdGFudDogLTUsIHNvbHV0aW9uOiAtNywgaW5pdGlhbE9wOiAnPicgfSwgICAvLyAtMnggLSA1ID4gOSAtPiB4IDwgLTdcbiAgeyBmb3JtOiAnZGl2JywgY29lZmY6IC0yLCBjb25zdGFudDogMywgc29sdXRpb246IC02LCBpbml0aWFsT3A6ICc8PScgfSwgICAvLyB4LygtMikgKyAzIDw9IDYgLT4geCA+PSAtNlxuICAvLyBWYXVsdCAzOiBTYXBwaGlyZSBUZXNzZXJhY3RcbiAgeyBmb3JtOiAnbXVsJywgY29lZmY6IDQsIGNvbnN0YW50OiA5LCBzb2x1dGlvbjogLTQsIGluaXRpYWxPcDogJz49JyB9LCAgICAvLyA0eCArIDkgPj0gLTcgLT4geCA+PSAtNFxuICB7IGZvcm06ICdtdWwnLCBjb2VmZjogLTUsIGNvbnN0YW50OiAxMiwgc29sdXRpb246IDMsIGluaXRpYWxPcDogJzwnIH0sICAgIC8vIC01eCArIDEyIDwgLTMgLT4geCA+IDNcbiAgLy8gVmF1bHQgNDogT2JzaWRpYW4gQ3Jvd25cbiAgeyBmb3JtOiAnZGl2JywgY29lZmY6IC0zLCBjb25zdGFudDogLTIsIHNvbHV0aW9uOiA2LCBpbml0aWFsT3A6ICc+PScgfSwgICAvLyB4LygtMykgLSAyID49IC00IC0+IHggPD0gNlxuICB7IGZvcm06ICdtdWwnLCBjb2VmZjogLTMsIGNvbnN0YW50OiAtOCwgc29sdXRpb246IC02LCBpbml0aWFsT3A6ICc8JyB9LCAgIC8vIC0zeCAtIDggPCAxMCAtPiB4ID4gLTZcbl07XG5cbmNvbnN0IE9QUzogSW5lcXVhbGl0eU9wW10gPSBbJzwnLCAnPicsICc8PScsICc+PSddO1xuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRIZWlzdERlY2socnVuTnVtYmVyOiBudW1iZXIpOiBJbmVxdWFsaXR5UHV6emxlW10ge1xuICBpZiAocnVuTnVtYmVyID09PSAxKSB7XG4gICAgcmV0dXJuIENVUkFURURfRklSU1RfUlVOLm1hcCgoc3BlYywgaWR4KSA9PlxuICAgICAgY3JlYXRlUHV6emxlKHNwZWMsIGlkeCwgZmFsc2UsIDEwMCArIGlkeCAqIDMxKSxcbiAgICApO1xuICB9XG5cbiAgLy8gRnJlc2ggcmFuZG9taXplZCBHcmFkZSA3IHR3by1zdGVwIGluZXF1YWxpdHkgcnVuIHdpdGggZ3VhcmFudGVlZCBuZWdhdGl2ZS9wb3NpdGl2ZSBiYWxhbmNlXG4gIGNvbnN0IGRlY2s6IEluZXF1YWxpdHlQdXp6bGVbXSA9IFtdO1xuICBjb25zdCBwYXR0ZXJuTmVnID0gW3RydWUsIGZhbHNlLCB0cnVlLCB0cnVlLCBmYWxzZSwgdHJ1ZSwgdHJ1ZSwgZmFsc2VdO1xuICBjb25zdCBwYXR0ZXJuRGl2ID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2UsIHRydWUsIGZhbHNlLCBmYWxzZSwgdHJ1ZSwgZmFsc2VdO1xuXG4gIGxldCBzID0gKHJ1bk51bWJlciAqIDc5MTkgKyA0MikgPj4+IDA7XG4gIGNvbnN0IHJhbmQgPSAobWluOiBudW1iZXIsIG1heDogbnVtYmVyKSA9PiB7XG4gICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIHJldHVybiBtaW4gKyAocyAlIChtYXggLSBtaW4gKyAxKSk7XG4gIH07XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICBjb25zdCBpc05lZyA9IHBhdHRlcm5OZWdbaV07XG4gICAgY29uc3QgaXNEaXYgPSBwYXR0ZXJuRGl2W2ldO1xuICAgIGNvbnN0IG9wID0gT1BTW3JhbmQoMCwgMyldO1xuICAgIGxldCBjb25zdGFudCA9IHJhbmQoMiwgMTIpICogKHJhbmQoMCwgMSkgPT09IDAgPyAxIDogLTEpO1xuXG4gICAgaWYgKGlzRGl2KSB7XG4gICAgICBjb25zdCBkTWFnID0gcmFuZCgyLCAzKTtcbiAgICAgIGNvbnN0IGNvZWZmID0gaXNOZWcgPyAtZE1hZyA6IGRNYWc7XG4gICAgICBjb25zdCByaHMxID0gcmFuZCgxLCAyKSAqIChyYW5kKDAsIDEpID09PSAwID8gMSA6IC0xKTtcbiAgICAgIGNvbnN0IHNvbHV0aW9uID0gY29lZmYgKiByaHMxO1xuICAgICAgZGVjay5wdXNoKFxuICAgICAgICBjcmVhdGVQdXp6bGUoXG4gICAgICAgICAgeyBmb3JtOiAnZGl2JywgY29lZmYsIGNvbnN0YW50LCBzb2x1dGlvbiwgaW5pdGlhbE9wOiBvcCB9LFxuICAgICAgICAgIGksXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgcyArIGkgKiAxOSxcbiAgICAgICAgKSxcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGFNYWcgPSByYW5kKDIsIDUpO1xuICAgICAgY29uc3QgY29lZmYgPSBpc05lZyA/IC1hTWFnIDogYU1hZztcbiAgICAgIGNvbnN0IHNvbHV0aW9uID0gcmFuZCgtNywgNyk7XG4gICAgICBpZiAoTWF0aC5hYnMoY29uc3RhbnQpID09PSBhTWFnKSBjb25zdGFudCArPSAyO1xuICAgICAgZGVjay5wdXNoKFxuICAgICAgICBjcmVhdGVQdXp6bGUoXG4gICAgICAgICAgeyBmb3JtOiAnbXVsJywgY29lZmYsIGNvbnN0YW50LCBzb2x1dGlvbiwgaW5pdGlhbE9wOiBvcCB9LFxuICAgICAgICAgIGksXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICAgcyArIGkgKiAyMyxcbiAgICAgICAgKSxcbiAgICAgICk7XG4gICAgfVxuICB9XG4gIHJldHVybiBkZWNrO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRDaXBoZXJFY2hvUHV6emxlKGVjaG9Db3VudDogbnVtYmVyLCB2YXVsdEluZGV4OiBudW1iZXIpOiBJbmVxdWFsaXR5UHV6emxlIHtcbiAgY29uc3QgcG9vbDogUHV6emxlU3BlY1tdID0gW1xuICAgIHsgZm9ybTogJ211bCcsIGNvZWZmOiAtNiwgY29uc3RhbnQ6IDUsIHNvbHV0aW9uOiAyLCBpbml0aWFsT3A6ICc+PScgfSwgICAvLyAtNnggKyA1ID49IC03IC0+IHggPD0gMlxuICAgIHsgZm9ybTogJ2RpdicsIGNvZWZmOiAtMiwgY29uc3RhbnQ6IC00LCBzb2x1dGlvbjogOCwgaW5pdGlhbE9wOiAnPCcgfSwgICAvLyB4LygtMikgLSA0IDwgLTggLT4geCA+IDhcbiAgICB7IGZvcm06ICdtdWwnLCBjb2VmZjogLTMsIGNvbnN0YW50OiAxMSwgc29sdXRpb246IDUsIGluaXRpYWxPcDogJzw9JyB9LCAgLy8gLTN4ICsgMTEgPD0gLTQgLT4geCA+PSA1XG4gICAgeyBmb3JtOiAnZGl2JywgY29lZmY6IC00LCBjb25zdGFudDogNiwgc29sdXRpb246IC04LCBpbml0aWFsT3A6ICc+JyB9LCAgIC8vIHgvKC00KSArIDYgPiA4IC0+IHggPCAtOFxuICAgIHsgZm9ybTogJ211bCcsIGNvZWZmOiAtNSwgY29uc3RhbnQ6IC03LCBzb2x1dGlvbjogLTMsIGluaXRpYWxPcDogJzwnIH0sICAvLyAtNXggLSA3IDwgOCAtPiB4ID4gLTNcbiAgXTtcbiAgY29uc3Qgc3BlYyA9IHBvb2xbZWNob0NvdW50ICUgcG9vbC5sZW5ndGhdO1xuICByZXR1cm4gY3JlYXRlUHV6emxlKHNwZWMsIHZhdWx0SW5kZXgsIHRydWUsIDkwMCArIGVjaG9Db3VudCAqIDUzKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRpYWdub3NlTGFzZXJNaXNzKFxuICBwdXp6bGU6IEluZXF1YWxpdHlQdXp6bGUsXG4gIGNob3Nlbk9wOiBJbmVxdWFsaXR5T3AsXG4gIGNob3NlbkNsb3NlZDogYm9vbGVhbixcbik6IHN0cmluZyB7XG4gIGNvbnN0IHNpZ25NYXRjaGVzID0gY2hvc2VuT3AgPT09IHB1enpsZS5maW5hbE9wO1xuICBjb25zdCBlbmRwb2ludE1hdGNoZXMgPSBjaG9zZW5DbG9zZWQgPT09IHB1enpsZS5pc0Nsb3NlZEVuZHBvaW50O1xuXG4gIGlmICghc2lnbk1hdGNoZXMpIHtcbiAgICBpZiAocHV6emxlLm5lZWRzRmxpcCkge1xuICAgICAgcmV0dXJuIHB1enpsZS5mb3JtID09PSAnbXVsJ1xuICAgICAgICA/IGBEaXZpZGVkIGJ5IGEgbmVnYXRpdmUgKCR7cHV6emxlLmNvZWZmfSkgXHUyMDE0IGZsaXAgdGhlIHNpZ24hYFxuICAgICAgICA6IGBNdWx0aXBsaWVkIGJ5IGEgbmVnYXRpdmUgKCR7cHV6emxlLmNvZWZmfSkgXHUyMDE0IGZsaXAgdGhlIHNpZ24hYDtcbiAgICB9XG4gICAgcmV0dXJuIHB1enpsZS5mb3JtID09PSAnbXVsJ1xuICAgICAgPyBgRGl2aWRlZCBieSBhIHBvc2l0aXZlICgke3B1enpsZS5jb2VmZn0pIFx1MjAxNCBrZWVwIHRoZSBvcmlnaW5hbCBzaWduIWBcbiAgICAgIDogYE11bHRpcGxpZWQgYnkgYSBwb3NpdGl2ZSAoJHtwdXp6bGUuY29lZmZ9KSBcdTIwMTQga2VlcCB0aGUgb3JpZ2luYWwgc2lnbiFgO1xuICB9XG5cbiAgaWYgKCFlbmRwb2ludE1hdGNoZXMpIHtcbiAgICByZXR1cm4gcHV6emxlLmlzQ2xvc2VkRW5kcG9pbnRcbiAgICAgID8gYFVzZSBhIENMT1NFRCBkb3QgKFx1MjVDRikgZm9yICR7Zm9ybWF0T3BTeW1ib2wocHV6emxlLmZpbmFsT3ApfSFgXG4gICAgICA6IGBVc2UgYW4gT1BFTiBjaXJjbGUgKFx1MjVDQikgZm9yICR7Zm9ybWF0T3BTeW1ib2wocHV6emxlLmZpbmFsT3ApfSFgO1xuICB9XG5cbiAgcmV0dXJuICdPcHRpY2FsIGxvY2sgbWlzYWxpZ25lZCBcdTIwMTQgY2hlY2sgc2lnbiBhbmQgZW5kcG9pbnQhJztcbn1cbiIsICJpbXBvcnQge1xuICBmb3JtYXRMZWZ0U3RlcDAsXG4gIGZvcm1hdExlZnRTdGVwMSxcbiAgZm9ybWF0T3BTeW1ib2wsXG59IGZyb20gJy4uL21hdGgvaW5lcXVhbGl0aWVzJztcbmltcG9ydCB7IEluZXF1YWxpdHlPcCwgSW5lcXVhbGl0eVB1enpsZSwgU29sdmVTdGFnZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBWYXVsdFVpQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uQ2hvb3NlT3A6IChpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblRvZ2dsZVNpZ246ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlRW5kcG9pbnQ6ICgpID0+IHZvaWQ7XG4gIG9uRmlyZUxhc2VyOiAoKSA9PiB2b2lkO1xuICBvbkFjY2VwdEVjaG86ICgpID0+IHZvaWQ7XG4gIG9uU2tpcEVjaG86ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBWYXVsdFVpIHtcbiAgcHJpdmF0ZSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSBlcVpvbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXF1YXRpb24tem9uZScpITtcbiAgcHJpdmF0ZSBjb25zb2xlWm9uZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25zb2xlLXpvbmUnKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtb3ZlcmxheScpITtcblxuICBwcml2YXRlIGh1ZFZhdWx0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC12YXVsdCcpITtcbiAgcHJpdmF0ZSBodWRBcnRpZmFjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYXJ0aWZhY3QnKSE7XG4gIHByaXZhdGUgaHVkU2hpZWxkcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZWxkcycpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSE7XG4gIHByaXZhdGUgaHVkRWNob2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lY2hvZXMnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAtYmFkZ2UnKSE7XG4gIHByaXZhdGUgZXFDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxdWF0aW9uLWNhcmQnKSE7XG4gIHByaXZhdGUgZXFMZWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxLWxlZnQnKSE7XG4gIHByaXZhdGUgZXFTaWduID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxLXNpZ24nKSE7XG4gIHByaXZhdGUgZXFSaWdodCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS1yaWdodCcpITtcbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1iYW5uZXInKSE7XG4gIHByaXZhdGUgY29uc29sZVJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25zb2xlLXJvdycpITtcblxuICBwcml2YXRlIGVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXN1YicpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kSGlnaCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtaGlnaCcpITtcbiAgcHJpdmF0ZSBlbmRMb2NrcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtbG9ja3MnKSE7XG4gIHByaXZhdGUgZW5kRWNob2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1lY2hvZXMnKSE7XG5cbiAgcHJpdmF0ZSBjYjogVmF1bHRVaUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBjYW5DbGlja1NpZ24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFZhdWx0VWlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuXG4gICAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3QgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnQoKSk7XG4gICAgYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuZXFTaWduLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuY2FuQ2xpY2tTaWduKSB0aGlzLmNiLm9uVG9nZ2xlU2lnbigpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lcVpvbmUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25zb2xlWm9uZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGxheWluZygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lcVpvbmUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb25zb2xlWm9uZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93RW5kKHBhcmFtczoge1xuICAgIHZpY3Rvcnk6IGJvb2xlYW47XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgICBsb2Nrc0NyYWNrZWQ6IG51bWJlcjtcbiAgICB0b3RhbFZhdWx0czogbnVtYmVyO1xuICAgIGVjaG9lc0NyYWNrZWQ6IG51bWJlcjtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW5kT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVxWm9uZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbnNvbGVab25lLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHBhcmFtcy52aWN0b3J5KSB7XG4gICAgICB0aGlzLmVuZEtpY2tlci50ZXh0Q29udGVudCA9ICdPUFRJQ0FMIEhFSVNUIENPTVBMRVRFJztcbiAgICAgIHRoaXMuZW5kVGl0bGUuaW5uZXJIVE1MID0gJ1ZBVUxUIDxzcGFuPkNMRUFSRUQ8L3NwYW4+JztcbiAgICAgIHRoaXMuZW5kU3ViLnRleHRDb250ZW50ID1cbiAgICAgICAgJ0FsbCBmb3VyIGFydGlmYWN0cyBleHRyYWN0ZWQuIFlvdXIgbWlycm9yIHBvbGFyaXR5IHByZWNpc2lvbiBpcyB1bm1hdGNoZWQuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbmRLaWNrZXIudGV4dENvbnRlbnQgPSAnU0VDVVJJVFkgTE9DS0RPV04nO1xuICAgICAgdGhpcy5lbmRUaXRsZS5pbm5lckhUTUwgPSAnU0hJRUxEUyA8c3Bhbj5ERVBMRVRFRDwvc3Bhbj4nO1xuICAgICAgdGhpcy5lbmRTdWIudGV4dENvbnRlbnQgPVxuICAgICAgICAnV2F0Y2ggZm9yIG5lZ2F0aXZlIG11bHRpcGxpZXJzIGFuZCBkaXZpc29ycyBcdTIwMTQgZmxpcCB0aGUgaW5lcXVhbGl0eSBzaWduIHdoZW5ldmVyIHRoZSByYWlsIG1pcnJvcnMgMTgwXHUwMEIwISc7XG4gICAgfVxuXG4gICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IGAke3BhcmFtcy5zY29yZX1gO1xuICAgIHRoaXMuZW5kSGlnaC50ZXh0Q29udGVudCA9IGAke3BhcmFtcy5oaWdoU2NvcmV9YDtcbiAgICB0aGlzLmVuZExvY2tzLnRleHRDb250ZW50ID0gYCR7cGFyYW1zLmxvY2tzQ3JhY2tlZH0vJHtwYXJhbXMudG90YWxWYXVsdHN9YDtcbiAgICB0aGlzLmVuZEVjaG9lcy50ZXh0Q29udGVudCA9IGAke3BhcmFtcy5lY2hvZXNDcmFja2VkfWA7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkKHBhcmFtczoge1xuICAgIHZhdWx0SW5kZXg6IG51bWJlcjtcbiAgICB0b3RhbFZhdWx0czogbnVtYmVyO1xuICAgIGFydGlmYWN0TmFtZTogc3RyaW5nO1xuICAgIGlzRWNobzogYm9vbGVhbjtcbiAgICBsaXZlczogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgc3RyZWFrOiBudW1iZXI7XG4gICAgZWNob2VzQ3JhY2tlZDogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5odWRWYXVsdC50ZXh0Q29udGVudCA9IHBhcmFtcy5pc0VjaG9cbiAgICAgID8gJ0VDSE8nXG4gICAgICA6IGAke01hdGgubWluKHBhcmFtcy52YXVsdEluZGV4ICsgMSwgcGFyYW1zLnRvdGFsVmF1bHRzKX0vJHtwYXJhbXMudG90YWxWYXVsdHN9YDtcbiAgICB0aGlzLmh1ZEFydGlmYWN0LnRleHRDb250ZW50ID0gcGFyYW1zLmFydGlmYWN0TmFtZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7cGFyYW1zLnNjb3JlfWA7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMuc3RyZWFrfWA7XG4gICAgdGhpcy5odWRFY2hvZXMudGV4dENvbnRlbnQgPSBgJHtwYXJhbXMuZWNob2VzQ3JhY2tlZH1gO1xuXG4gICAgY29uc3QgcGlwcyA9IHRoaXMuaHVkU2hpZWxkcy5xdWVyeVNlbGVjdG9yQWxsKCcuc2hpZWxkLXBpcCcpO1xuICAgIHBpcHMuZm9yRWFjaCgocGlwLCBpKSA9PiB7XG4gICAgICBwaXAuY2xhc3NMaXN0LnRvZ2dsZSgnbG9zdCcsIGkgPj0gcGFyYW1zLmxpdmVzKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRGZWVkYmFjayh0ZXh0OiBzdHJpbmcsIHRvbmU6ICdlbWVyYWxkJyB8ICdjcmltc29uJyB8ICdnb2xkJyB8ICdub25lJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgaWYgKHRvbmUgIT09ICdub25lJyAmJiB0ZXh0KSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnLCB0b25lKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hha2VCdXR0b24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGJ0bnMgPSB0aGlzLmNvbnNvbGVSb3cucXVlcnlTZWxlY3RvckFsbCgnLmRpYWwtYnRuJyk7XG4gICAgY29uc3QgdGFyZ2V0ID0gYnRuc1tpbmRleF07XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcbiAgICB0YXJnZXQuY2xhc3NMaXN0LnJlbW92ZSgnd3Jvbmctc2hha2UnKTtcbiAgICAvLyBUcmlnZ2VyIHJlZmxvdyBmb3IgcmVwZWF0IHNoYWtlc1xuICAgIHZvaWQgKHRhcmdldCBhcyBIVE1MRWxlbWVudCkub2Zmc2V0V2lkdGg7XG4gICAgdGFyZ2V0LmNsYXNzTGlzdC5hZGQoJ3dyb25nLXNoYWtlJyk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyU3RhZ2UocGFyYW1zOiB7XG4gICAgcHV6emxlOiBJbmVxdWFsaXR5UHV6emxlO1xuICAgIHN0YWdlOiBTb2x2ZVN0YWdlO1xuICAgIGN1cnJlbnRPcDogSW5lcXVhbGl0eU9wO1xuICAgIGNob3NlbkNsb3NlZDogYm9vbGVhbjtcbiAgICByYWlsRmxpcHBlZDogYm9vbGVhbjtcbiAgICBzaWduV2FzRmxpcHBlZEJ5UGxheWVyOiBib29sZWFuO1xuICB9KTogdm9pZCB7XG4gICAgY29uc3QgeyBwdXp6bGUsIHN0YWdlLCBjdXJyZW50T3AsIGNob3NlbkNsb3NlZCwgcmFpbEZsaXBwZWQsIHNpZ25XYXNGbGlwcGVkQnlQbGF5ZXIgfSA9IHBhcmFtcztcblxuICAgIHRoaXMuZXFDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2VjaG8tbW9kZScsIHB1enpsZS5pc0VjaG8pO1xuICAgIHRoaXMuY2FuQ2xpY2tTaWduID0gc3RhZ2UgPT09ICdhbGlnbic7XG4gICAgdGhpcy5lcVNpZ24uY2xhc3NMaXN0LnRvZ2dsZSgnY2xpY2thYmxlJywgdGhpcy5jYW5DbGlja1NpZ24pO1xuICAgIHRoaXMuZXFTaWduLmNsYXNzTGlzdC50b2dnbGUoJ2ZsaXBwZWQnLCBzaWduV2FzRmxpcHBlZEJ5UGxheWVyKTtcblxuICAgIC8vIFN0ZXAgYmFkZ2UgJiBlcXVhdGlvbiBkaXNwbGF5XG4gICAgaWYgKHN0YWdlID09PSAnc3RlcDEnKSB7XG4gICAgICB0aGlzLnN0ZXBCYWRnZS5jbGFzc05hbWUgPSBwdXp6bGUuaXNFY2hvID8gJ3N0ZXAtYmFkZ2UgZWNobycgOiAnc3RlcC1iYWRnZSc7XG4gICAgICB0aGlzLnN0ZXBCYWRnZS50ZXh0Q29udGVudCA9IHB1enpsZS5pc0VjaG9cbiAgICAgICAgPyAnXHUyNkExIENJUEhFUiBFQ0hPIFx1MDBCNyBTVEVQIDE6IElTT0xBVEUgVkFSSUFCTEUgVEVSTSdcbiAgICAgICAgOiAnU1RFUCAxIFx1MDBCNyBJU09MQVRFIFZBUklBQkxFIFRFUk0nO1xuICAgICAgdGhpcy5lcUxlZnQudGV4dENvbnRlbnQgPSBmb3JtYXRMZWZ0U3RlcDAocHV6emxlLmZvcm0sIHB1enpsZS5jb2VmZiwgcHV6emxlLmNvbnN0YW50KTtcbiAgICAgIHRoaXMuZXFTaWduLnRleHRDb250ZW50ID0gZm9ybWF0T3BTeW1ib2woY3VycmVudE9wKTtcbiAgICAgIHRoaXMuZXFSaWdodC50ZXh0Q29udGVudCA9IGAke3B1enpsZS5yaHN9YDtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnc3RlcDInKSB7XG4gICAgICB0aGlzLnN0ZXBCYWRnZS5jbGFzc05hbWUgPSBwdXp6bGUuaXNFY2hvID8gJ3N0ZXAtYmFkZ2UgZWNobycgOiAnc3RlcC1iYWRnZSc7XG4gICAgICB0aGlzLnN0ZXBCYWRnZS50ZXh0Q29udGVudCA9IHB1enpsZS5pc0VjaG9cbiAgICAgICAgPyAnXHUyNkExIENJUEhFUiBFQ0hPIFx1MDBCNyBTVEVQIDI6IFNPTFZFIEZPUiB4J1xuICAgICAgICA6ICdTVEVQIDIgXHUwMEI3IFNPTFZFIEZPUiB4JztcbiAgICAgIHRoaXMuZXFMZWZ0LnRleHRDb250ZW50ID0gZm9ybWF0TGVmdFN0ZXAxKHB1enpsZS5mb3JtLCBwdXp6bGUuY29lZmYpO1xuICAgICAgdGhpcy5lcVNpZ24udGV4dENvbnRlbnQgPSBmb3JtYXRPcFN5bWJvbChjdXJyZW50T3ApO1xuICAgICAgdGhpcy5lcVJpZ2h0LnRleHRDb250ZW50ID0gYCR7cHV6emxlLnJoc0FmdGVyU3RlcDF9YDtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnYWxpZ24nKSB7XG4gICAgICBpZiAocmFpbEZsaXBwZWQgJiYgIXNpZ25XYXNGbGlwcGVkQnlQbGF5ZXIpIHtcbiAgICAgICAgdGhpcy5zdGVwQmFkZ2UuY2xhc3NOYW1lID0gJ3N0ZXAtYmFkZ2UgZmxpcC13YXJuJztcbiAgICAgICAgdGhpcy5zdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnXHUyMUM0IFJBSUwgRkxJUFBFRCAxODBcdTAwQjAgXHUwMEI3IENIRUNLIFNJR04gJiBFTkRQT0lOVCwgVEhFTiBGSVJFISc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0ZXBCYWRnZS5jbGFzc05hbWUgPSBwdXp6bGUuaXNFY2hvID8gJ3N0ZXAtYmFkZ2UgZWNobycgOiAnc3RlcC1iYWRnZSc7XG4gICAgICAgIHRoaXMuc3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1NURVAgMyBcdTAwQjcgQUxJR04gU0lHTiAmIEVORFBPSU5ULCBUSEVOIEZJUkUgTEFTRVInO1xuICAgICAgfVxuICAgICAgdGhpcy5lcUxlZnQudGV4dENvbnRlbnQgPSAneCc7XG4gICAgICB0aGlzLmVxU2lnbi50ZXh0Q29udGVudCA9IGZvcm1hdE9wU3ltYm9sKGN1cnJlbnRPcCk7XG4gICAgICB0aGlzLmVxUmlnaHQudGV4dENvbnRlbnQgPSBgJHtwdXp6bGUuc29sdXRpb259YDtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnZWNob19vZmZlcicpIHtcbiAgICAgIHRoaXMuc3RlcEJhZGdlLmNsYXNzTmFtZSA9ICdzdGVwLWJhZGdlIGVjaG8nO1xuICAgICAgdGhpcy5zdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnXHUyNkExIENJUEhFUiBFQ0hPIERFVEVDVEVEIFx1MDBCNyBISURERU4gQk9OVVMgTE9DSyc7XG4gICAgICB0aGlzLmVxTGVmdC50ZXh0Q29udGVudCA9ICdCT05VUyc7XG4gICAgICB0aGlzLmVxU2lnbi50ZXh0Q29udGVudCA9ICdcdTI2QTEnO1xuICAgICAgdGhpcy5lcVJpZ2h0LnRleHRDb250ZW50ID0gJyszMDAgUFRTJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGVwQmFkZ2UuY2xhc3NOYW1lID0gJ3N0ZXAtYmFkZ2UnO1xuICAgICAgdGhpcy5zdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnTE9DSyBDUkFDS0VEIFx1MDBCNyBFWFRSQUNUSU5HIEFSVElGQUNUJztcbiAgICAgIHRoaXMuZXFMZWZ0LnRleHRDb250ZW50ID0gJ3gnO1xuICAgICAgdGhpcy5lcVNpZ24udGV4dENvbnRlbnQgPSBmb3JtYXRPcFN5bWJvbChjdXJyZW50T3ApO1xuICAgICAgdGhpcy5lcVJpZ2h0LnRleHRDb250ZW50ID0gYCR7cHV6emxlLnNvbHV0aW9ufWA7XG4gICAgfVxuXG4gICAgLy8gQm90dG9tIGNvbnNvbGUgYnV0dG9uc1xuICAgIHRoaXMuY29uc29sZVJvdy5pbm5lckhUTUwgPSAnJztcblxuICAgIGlmIChzdGFnZSA9PT0gJ3N0ZXAxJyB8fCBzdGFnZSA9PT0gJ3N0ZXAyJykge1xuICAgICAgY29uc3QgY2hvaWNlcyA9IHN0YWdlID09PSAnc3RlcDEnID8gcHV6emxlLnN0ZXAxQ2hvaWNlcyA6IHB1enpsZS5zdGVwMkNob2ljZXM7XG4gICAgICBjaG9pY2VzLmZvckVhY2goKGNob2ljZSwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2RpYWwtYnRuJztcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImtleS1oaW50XCI+JHtpZHggKyAxfTwvc3Bhbj48c3Bhbj4ke2Nob2ljZS5sYWJlbH08L3NwYW4+YDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNob29zZU9wKGlkeCkpO1xuICAgICAgICB0aGlzLmNvbnNvbGVSb3cuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09ICdhbGlnbicpIHtcbiAgICAgIC8vIDEuIEZsaXAgU2lnbiBidXR0b25cbiAgICAgIGNvbnN0IGZsaXBCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGZsaXBCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgZmxpcEJ0bi5jbGFzc05hbWUgPSBgZGlhbC1idG4gYWN0aW9uLWZsaXAke3JhaWxGbGlwcGVkICYmICFzaWduV2FzRmxpcHBlZEJ5UGxheWVyID8gJyBhY3RpdmUtZ2xvdycgOiAnJ31gO1xuICAgICAgZmxpcEJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJrZXktaGludFwiPkY8L3NwYW4+PHNwYW4+RkxJUCBTSUdOICgke2Zvcm1hdE9wU3ltYm9sKGN1cnJlbnRPcCl9KTwvc3Bhbj5gO1xuICAgICAgZmxpcEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVTaWduKCkpO1xuICAgICAgdGhpcy5jb25zb2xlUm93LmFwcGVuZENoaWxkKGZsaXBCdG4pO1xuXG4gICAgICAvLyAyLiBFbmRwb2ludCBPcGVuL0Nsb3NlZCBUb2dnbGVcbiAgICAgIGNvbnN0IGVwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBlcEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBlcEJ0bi5jbGFzc05hbWUgPSAnZGlhbC1idG4gYWN0aW9uLWVuZHBvaW50JztcbiAgICAgIGVwQnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImtleS1oaW50XCI+RTwvc3Bhbj48c3Bhbj4ke2Nob3NlbkNsb3NlZCA/ICdcdTI1Q0YgQ0xPU0VEJyA6ICdcdTI1Q0IgT1BFTid9PC9zcGFuPmA7XG4gICAgICBlcEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVFbmRwb2ludCgpKTtcbiAgICAgIHRoaXMuY29uc29sZVJvdy5hcHBlbmRDaGlsZChlcEJ0bik7XG5cbiAgICAgIC8vIDMuIEZpcmUgTGFzZXIgYnV0dG9uXG4gICAgICBjb25zdCBmaXJlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBmaXJlQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGZpcmVCdG4uY2xhc3NOYW1lID0gJ2RpYWwtYnRuIGFjdGlvbi1maXJlJztcbiAgICAgIGZpcmVCdG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwia2V5LWhpbnRcIj5TUEFDRTwvc3Bhbj48c3Bhbj5GSVJFIExBU0VSPC9zcGFuPmA7XG4gICAgICBmaXJlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkZpcmVMYXNlcigpKTtcbiAgICAgIHRoaXMuY29uc29sZVJvdy5hcHBlbmRDaGlsZChmaXJlQnRuKTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnZWNob19vZmZlcicpIHtcbiAgICAgIGNvbnN0IGFjY2VwdEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYWNjZXB0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGFjY2VwdEJ0bi5jbGFzc05hbWUgPSAnZGlhbC1idG4gYWN0aW9uLWVjaG8nO1xuICAgICAgYWNjZXB0QnRuLmlubmVySFRNTCA9IGA8c3Bhbj5cdTI2QTEgQ1JBQ0sgQ0lQSEVSIEVDSE8gKCszMDApPC9zcGFuPmA7XG4gICAgICBhY2NlcHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQWNjZXB0RWNobygpKTtcbiAgICAgIHRoaXMuY29uc29sZVJvdy5hcHBlbmRDaGlsZChhY2NlcHRCdG4pO1xuXG4gICAgICBjb25zdCBza2lwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBza2lwQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHNraXBCdG4uY2xhc3NOYW1lID0gJ2RpYWwtYnRuJztcbiAgICAgIHNraXBCdG4udGV4dENvbnRlbnQgPSAnU0tJUCBFQ0hPJztcbiAgICAgIHNraXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2tpcEVjaG8oKSk7XG4gICAgICB0aGlzLmNvbnNvbGVSb3cuYXBwZW5kQ2hpbGQoc2tpcEJ0bik7XG4gICAgfVxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby92YXVsdF9iZ20ubXAzJyxcbiAgZGlhbF9jbGljazogJ2Fzc2V0cy9hdWRpby9kaWFsX2NsaWNrLndhdicsXG4gIHN0ZXBfYXBwbHk6ICdhc3NldHMvYXVkaW8vc3RlcF9hcHBseS53YXYnLFxuICBtaXJyb3JfZmxpcDogJ2Fzc2V0cy9hdWRpby9taXJyb3JfZmxpcC53YXYnLFxuICBzaWduX3RvZ2dsZTogJ2Fzc2V0cy9hdWRpby9zaWduX3RvZ2dsZS53YXYnLFxuICBsYXNlcl9lbWVyYWxkOiAnYXNzZXRzL2F1ZGlvL2xhc2VyX2VtZXJhbGQud2F2JyxcbiAgbGFzZXJfY3JpbXNvbjogJ2Fzc2V0cy9hdWRpby9sYXNlcl9jcmltc29uLndhdicsXG4gIGNpcGhlcl91bmxvY2s6ICdhc3NldHMvYXVkaW8vY2lwaGVyX3VubG9jay53YXYnLFxufTtcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnZGlhbF9jbGljaydcbiAgfCAnc3RlcF9hcHBseSdcbiAgfCAnbWlycm9yX2ZsaXAnXG4gIHwgJ3NpZ25fdG9nZ2xlJ1xuICB8ICdsYXNlcl9lbWVyYWxkJ1xuICB8ICdsYXNlcl9jcmltc29uJ1xuICB8ICdjaXBoZXJfdW5sb2NrJztcblxuZXhwb3J0IGNsYXNzIFZhdWx0QXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43OCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZmxpcF9zaWduX3ZhdWx0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyB1bmxvY2tBbmRTdGFydEJnbSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB2b2lkIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFZhdWx0U2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2ZsaXBfc2lnbl92YXVsdF9yZWNvcmRzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBWYXVsdFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIHRvdGFsVmF1bHRzQ3JhY2tlZDogMCxcbiAgdG90YWxFY2hvZXNDcmFja2VkOiAwLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRWYXVsdFJlY29yZHMoKTogUHJvbWlzZTxWYXVsdFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFZhdWx0U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwLFxuICAgIHRvdGFsVmF1bHRzQ3JhY2tlZDogTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbFZhdWx0c0NyYWNrZWQpXG4gICAgICA/IE51bWJlcihyYXcudG90YWxWYXVsdHNDcmFja2VkKVxuICAgICAgOiAwLFxuICAgIHRvdGFsRWNob2VzQ3JhY2tlZDogTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbEVjaG9lc0NyYWNrZWQpXG4gICAgICA/IE51bWJlcihyYXcudG90YWxFY2hvZXNDcmFja2VkKVxuICAgICAgOiAwLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVZhdWx0UmVjb3JkcyhkYXRhOiBWYXVsdFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kVmF1bHRBdXRvU2F2ZShnZXREYXRhOiAoKSA9PiBWYXVsdFNhdmVEYXRhKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGdldERhdGEoKSwge1xuICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIGtleTogU0FWRV9LRVksXG4gIH0pO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUNFWixNQUFNLFlBQVk7QUFBQSxJQUN2QixFQUFFLE1BQU0saUJBQWlCLE9BQU8sRUFBRTtBQUFBLElBQ2xDLEVBQUUsTUFBTSxtQkFBbUIsT0FBTyxFQUFFO0FBQUEsSUFDcEMsRUFBRSxNQUFNLHNCQUFzQixPQUFPLEVBQUU7QUFBQSxJQUN2QyxFQUFFLE1BQU0sa0JBQWtCLE9BQU8sRUFBRTtBQUFBLEVBQ3JDO0FBRU8sV0FBUyxlQUFlLElBQTBCO0FBQ3ZELFlBQVEsSUFBSTtBQUFBLE1BQ1YsS0FBSztBQUFLLGVBQU87QUFBQSxNQUNqQixLQUFLO0FBQUssZUFBTztBQUFBLE1BQ2pCLEtBQUs7QUFBTSxlQUFPO0FBQUEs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QUFBQSxRQUM5QjtBQUFBLFFBQ0EsaUJBQWlCO0FBQ2YscUJBQVcscUJBQXFCO0FBQUEsUUFDbEM7QUFBQSxRQUNBLFlBQVk7QUFDVixxQkFBVyxnQkFBZ0I7QUFBQSxRQUM3QjtBQUFBLFFBQ0EsYUFBYTtBQUNYLHFCQUFXLGlCQUFpQjtBQUFBLFFBQzlCO0FBQUEsUUFDQSxXQUFXO0FBQ1QscUJBQVcsZUFBZTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUNBLGFBQU8sT0FBTztBQUFBLElBQ2hCO0FBQUEsRUFDRjtBQUVBLGlCQUFlLE9BQXNCO0FBQ25DLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsUUFBSSwyQkFBMkI7QUFBQSxFQUNqQztBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAib3JpZ2luWCIsICJQaGFzZXIiXQp9Cg==
