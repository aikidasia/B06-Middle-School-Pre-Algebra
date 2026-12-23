import type { ScrapBudgetSpec, ScrapTileSpec } from './types';

export interface PlacedTile {
  tile: ScrapTileSpec;
  col: number;
  row: number;
  rotated: boolean;
}

export interface ScrapPackerCallbacks {
  onSnap: () => void;
  onInvalid: () => void;
  onComplete: () => void;
  onChange: (placedCount: number, totalCount: number) => void;
}

export class ScrapPackerController {
  private spec: ScrapBudgetSpec | null = null;
  private placed = new Map<string, PlacedTile>();
  private selectedId: string | null = null;
  private rotated = false;
  private hoverCell: { col: number; row: number } | null = null;

  private readonly gridEl: HTMLElement;
  private readonly trayEl: HTMLElement;
  private readonly statusEl: HTMLElement;
  private readonly rotateBtn: HTMLButtonElement;
  private readonly clearBtn: HTMLButtonElement;
  private readonly callbacks: ScrapPackerCallbacks;

  constructor(
    gridEl: HTMLElement,
    trayEl: HTMLElement,
    statusEl: HTMLElement,
    rotateBtn: HTMLButtonElement,
    clearBtn: HTMLButtonElement,
    callbacks: ScrapPackerCallbacks
  ) {
    this.gridEl = gridEl;
    this.trayEl = trayEl;
    this.statusEl = statusEl;
    this.rotateBtn = rotateBtn;
    this.clearBtn = clearBtn;
    this.callbacks = callbacks;

    this.rotateBtn.addEventListener('click', () => this.toggleRotate());
    this.clearBtn.addEventListener('click', () => this.resetPlacements());
  }

  public load(spec: ScrapBudgetSpec): void {
    this.spec = spec;
    this.placed.clear();
    this.rotated = false;
    this.hoverCell = null;
    this.selectedId = spec.tiles[0]?.id ?? null;
    this.render();
    this.callbacks.onChange(0, spec.tiles.length);
  }

  public getProgress(): { packed: number; total: number } {
    return {
      packed: this.placed.size,
      total: this.spec?.tiles.length ?? 0,
    };
  }

  public toggleRotate(): void {
    this.rotated = !this.rotated;
    this.callbacks.onSnap();
    this.render();
  }

  public resetPlacements(): void {
    if (!this.spec) return;
    this.placed.clear();
    this.selectedId = this.spec.tiles[0]?.id ?? null;
    this.rotated = false;
    this.render();
    this.callbacks.onChange(0, this.spec.tiles.length);
  }

  public autoPack(): boolean {
    if (!this.spec) return false;
    this.placed.clear();
    // Simple deterministic backtracking solver for exact tiling
    const tiles = [...this.spec.tiles].sort((a, b) => b.area - a.area);
    const cols = this.spec.gridCols;
    const rows = this.spec.gridRows;
    const occupied = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));

    const canFit = (c: number, r: number, w: number, h: number) => {
      if (c + w > cols || r + h > rows) return false;
      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          if (occupied[rr][cc]) return false;
        }
      }
      return true;
    };

    const setOcc = (c: number, r: number, w: number, h: number, val: boolean) => {
      for (let rr = r; rr < r + h; rr++) {
        for (let cc = c; cc < c + w; cc++) {
          occupied[rr][cc] = val;
        }
      }
    };

    const solve = (idx: number): boolean => {
      if (idx >= tiles.length) return true;
      const tile = tiles[idx];
      const orientations = tile.w === tile.h ? [false] : [false, true];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (occupied[r][c]) continue;
          for (const rot of orientations) {
            const w = rot ? tile.h : tile.w;
            const h = rot ? tile.w : tile.h;
            if (canFit(c, r, w, h)) {
              setOcc(c, r, w, h, true);
              this.placed.set(tile.id, { tile, col: c, row: r, rotated: rot });
              if (solve(idx + 1)) return true;
              this.placed.delete(tile.id);
              setOcc(c, r, w, h, false);
            }
          }
        }
      }
      return false;
    };

    const ok = solve(0);
    this.selectedId = null;
    this.render();
    this.callbacks.onChange(this.placed.size, this.spec.tiles.length);
    if (ok) {
      this.callbacks.onComplete();
    }
    return ok;
  }

  private getDims(tile: ScrapTileSpec, rotated: boolean): { w: number; h: number } {
    return rotated ? { w: tile.h, h: tile.w } : { w: tile.w, h: tile.h };
  }

  private canPlace(tile: ScrapTileSpec, col: number, row: number, rotated: boolean): boolean {
    if (!this.spec) return false;
    const { w, h } = this.getDims(tile, rotated);
    if (col < 0 || row < 0 || col + w > this.spec.gridCols || row + h > this.spec.gridRows) {
      return false;
    }
    for (const p of this.placed.values()) {
      if (p.tile.id === tile.id) continue;
      const pd = this.getDims(p.tile, p.rotated);
      const overlapX = col < p.col + pd.w && col + w > p.col;
      const overlapY = row < p.row + pd.h && row + h > p.row;
      if (overlapX && overlapY) return false;
    }
    return true;
  }

  private tryPlaceAt(col: number, row: number): void {
    if (!this.spec || !this.selectedId) return;
    const tile = this.spec.tiles.find((t) => t.id === this.selectedId);
    if (!tile) return;

    if (!this.canPlace(tile, col, row, this.rotated)) {
      this.callbacks.onInvalid();
      return;
    }

    this.placed.set(tile.id, { tile, col, row, rotated: this.rotated });
    this.callbacks.onSnap();

    // Auto-select next unplaced tile
    const nextUnplaced = this.spec.tiles.find((t) => !this.placed.has(t.id));
    this.selectedId = nextUnplaced ? nextUnplaced.id : null;
    this.rotated = false;
    this.render();
    this.callbacks.onChange(this.placed.size, this.spec.tiles.length);

    if (this.placed.size === this.spec.tiles.length) {
      this.callbacks.onComplete();
    }
  }

  private render(): void {
    if (!this.spec) return;
    const { gridCols, gridRows, tiles } = this.spec;
    const totalArea = gridCols * gridRows;
    let covered = 0;
    for (const p of this.placed.values()) covered += p.tile.area;

    this.statusEl.textContent = `Scrap Sheet: ${gridCols} × ${gridRows} cm (${totalArea} cm²) — Packed: ${covered}/${totalArea} cm² (${totalArea - covered} cm² left)`;

    // Build grid cells
    this.gridEl.innerHTML = '';
    this.gridEl.style.gridTemplateColumns = `repeat(${gridCols}, minmax(22px, 1fr))`;
    this.gridEl.style.gridTemplateRows = `repeat(${gridRows}, minmax(26px, 1fr))`;

    // Lookup occupancy
    const cellOwner = Array.from({ length: gridRows }, () => Array<PlacedTile | null>(gridCols).fill(null));
    for (const p of this.placed.values()) {
      const { w, h } = this.getDims(p.tile, p.rotated);
      for (let r = p.row; r < p.row + h; r++) {
        for (let c = p.col; c < p.col + w; c++) {
          if (r >= 0 && r < gridRows && c >= 0 && c < gridCols) {
            cellOwner[r][c] = p;
          }
        }
      }
    }

    // Hover preview bounds
    const selectedTile = this.selectedId ? tiles.find((t) => t.id === this.selectedId) ?? null : null;
    const previewValid =
      selectedTile && this.hoverCell
        ? this.canPlace(selectedTile, this.hoverCell.col, this.hoverCell.row, this.rotated)
        : false;
    const previewDims = selectedTile ? this.getDims(selectedTile, this.rotated) : null;

    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'scrap-cell';
        const owner = cellOwner[r][c];
        if (owner) {
          cell.style.background = owner.tile.color;
          cell.classList.add('filled');
          if (c === owner.col && r === owner.row) {
            cell.textContent = `${owner.tile.area}`;
            cell.title = `${owner.tile.label} (click to remove)`;
          }
          cell.addEventListener('click', () => {
            this.placed.delete(owner.tile.id);
            this.selectedId = owner.tile.id;
            this.rotated = owner.rotated;
            this.callbacks.onSnap();
            this.render();
            this.callbacks.onChange(this.placed.size, tiles.length);
          });
        } else {
          if (
            selectedTile &&
            this.hoverCell &&
            previewDims &&
            c >= this.hoverCell.col &&
            c < this.hoverCell.col + previewDims.w &&
            r >= this.hoverCell.row &&
            r < this.hoverCell.row + previewDims.h
          ) {
            cell.classList.add(previewValid ? 'preview-ok' : 'preview-bad');
          }
          cell.addEventListener('pointerenter', () => {
            this.hoverCell = { col: c, row: r };
            this.render();
          });
          cell.addEventListener('click', () => {
            this.tryPlaceAt(c, r);
          });
        }
        this.gridEl.appendChild(cell);
      }
    }

    // Build tile tray
    this.trayEl.innerHTML = '';
    for (const tile of tiles) {
      const isPlaced = this.placed.has(tile.id);
      const isSelected = this.selectedId === tile.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scrap-tile-chip${isSelected ? ' selected' : ''}${isPlaced ? ' placed' : ''}`;
      const dims = isSelected ? this.getDims(tile, this.rotated) : { w: tile.w, h: tile.h };
      btn.innerHTML = `<span class="swatch" style="background:${tile.color}"></span><span>${tile.label} → <strong>${dims.w}×${dims.h}</strong></span>`;
      btn.addEventListener('click', () => {
        if (isPlaced) {
          this.placed.delete(tile.id);
          this.callbacks.onChange(this.placed.size, tiles.length);
        }
        this.selectedId = tile.id;
        this.rotated = false;
        this.callbacks.onSnap();
        this.render();
      });
      this.trayEl.appendChild(btn);
    }

    const selDims = selectedTile ? this.getDims(selectedTile, this.rotated) : null;
    this.rotateBtn.textContent = selDims ? `Rotate 90° (${selDims.w}×${selDims.h})` : 'Rotate 90°';
    this.rotateBtn.disabled = !selectedTile;
  }
}
