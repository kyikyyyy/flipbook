/**
 * Content schema for the birthday scrapbook.
 * All coordinates and sizes are in "page units":
 * a page is PAGE_W (1000) wide and PAGE_H (1428) tall.
 */

export type PageId = "cover" | "p1" | "p2" | "p3" | "p4" | "closing" | "back";

/** Visual order of the seven sides. */
export const SIDE_ORDER: PageId[] = ["cover", "p1", "p2", "p3", "p4", "closing", "back"];

export const PAGE_W = 1000;
export const PAGE_H = 1428;

/** "spread" = desktop two-page view, "single" = mobile one-page-per-swipe view. */
export type RenderMode = "spread" | "single";

export type PaperKey =
  | "ivory"
  | "ivory-grid"
  | "ivory-dots"
  | "lined"
  | "blush"
  | "butter"
  | "kraft"
  | "paper"
  | "oxblood";

export type FontKey = "display" | "hand" | "mono";

export type ColorKey =
  | "ink"
  | "cream"
  | "paper"
  | "white"
  | "vermilion"
  | "gold"
  | "rose"
  | "blush"
  | "sage"
  | "kraft"
  | "brown"
  | "rust"
  | "oxblood";

export type TapeColorKey = "gold" | "vermilion" | "rose" | "sage" | "cream" | "kraft";

export type TapePattern = "solid" | "stripes" | "dots";

export type TapePlacement = "none" | "top" | "corners" | "top-left" | "top-right" | "bottom";

export type PhotoFrame = "polaroid" | "plain";

export type NoteBg = "butter" | "white" | "blush" | "kraft" | "sage" | "rose";

export interface ElementBase {
  x: number;
  y: number;
  /** Degrees, clockwise. */
  rotate?: number;
  /** Paint order: larger is drawn later (on top). Default 0. */
  z?: number;
  /** Draw this element only in the given mode. */
  only?: RenderMode;
  /**
   * Spread-only: draw in spread coordinates (x from 0..2000, relative to the
   * left page). List the element on BOTH pages of the spread so it continues
   * across the gutter. Without `span`, x is relative to its own page (0..1000).
   */
  span?: boolean;
  /**
   * Overrides applied only in single-page (mobile) mode.
   * Set to null to hide this element on mobile.
   */
  mobile?: unknown;
  opacity?: number;
}

export interface PhotoEl extends ElementBase {
  type: "photo";
  /** Public URL path, e.g. "/scrapbook/photos/picnic.jpg". */
  src: string;
  w: number;
  h: number;
  /** "polaroid" = thick paper frame with caption band, "plain" = even mat. */
  frame?: PhotoFrame;
  /** Object-fit focus, 0..1 (default 0.5, 0.5). */
  focus?: [number, number];
  caption?: string;
  captionColor?: ColorKey | string;
  /** Frame border width in page units. */
  border?: number;
  radius?: number;
  tape?: TapePlacement;
  tapeColor?: TapeColorKey;
  tapePattern?: TapePattern;
  mobile?: Partial<PhotoEl> | null;
}

export interface TextEl extends ElementBase {
  type: "text";
  text: string;
  font?: FontKey;
  size?: number;
  weight?: number;
  italic?: boolean;
  color?: ColorKey | string;
  /** Wrap width in page units. Without it, only explicit \n breaks are used. */
  w?: number;
  align?: "left" | "center" | "right";
  lineHeight?: number;
  letterSpacing?: number;
  mobile?: Partial<TextEl> | null;
}

export interface NoteEl extends ElementBase {
  type: "note";
  text: string;
  w: number;
  h: number;
  bg?: NoteBg | string;
  font?: FontKey;
  size?: number;
  weight?: number;
  italic?: boolean;
  color?: ColorKey | string;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle";
  lineHeight?: number;
  padding?: number;
  tape?: TapePlacement;
  tapeColor?: TapeColorKey;
  tapePattern?: TapePattern;
  lining?: "none" | "lines";
  torn?: "none" | "bottom" | "top";
  mobile?: Partial<NoteEl> | null;
}

export interface TapeEl extends ElementBase {
  type: "tape";
  /** x,y is the top-left corner before rotation. */
  w: number;
  h?: number;
  color?: TapeColorKey;
  pattern?: TapePattern;
  mobile?: Partial<TapeEl> | null;
}

export type StickerKind = "sparkle" | "star" | "heart" | "daisy" | "badge18";

export interface StickerEl extends ElementBase {
  type: "sticker";
  /** x,y is the CENTER of the sticker. */
  kind: StickerKind;
  size: number;
  color?: ColorKey | string;
  color2?: ColorKey | string;
  /** White die-cut outline (default true). */
  outline?: boolean;
  /** Label for badge18 (default "18"). */
  text?: string;
  mobile?: Partial<StickerEl> | null;
}

export type DoodleKind = "underline" | "underline-double" | "arrow-curve" | "asterisk" | "spiral" | "heart";

export interface DoodleEl extends ElementBase {
  type: "doodle";
  /** x,y is the top-left corner of the w x h box. */
  kind: DoodleKind;
  w: number;
  h?: number;
  color?: ColorKey | string;
  stroke?: number;
  mobile?: Partial<DoodleEl> | null;
}

export interface StampEl extends ElementBase {
  type: "stamp";
  /** x,y is the CENTER of the round stamp. */
  main: string;
  top?: string;
  bottom?: string;
  size?: number;
  color?: ColorKey | string;
  mobile?: Partial<StampEl> | null;
}

export type ScrapElement = PhotoEl | TextEl | NoteEl | TapeEl | StickerEl | DoodleEl | StampEl;

export interface PageSpec {
  /** Human readable name shown in the 2D preview and HUD. */
  label: string;
  paper: PaperKey;
  elements: ScrapElement[];
  /** Small folio printed at the bottom (e.g. "01"). Empty = none. */
  folio?: string;
}

export interface IntroCopy {
  eyebrowLeft: string;
  eyebrowRight: string;
  counterTarget: number;
  counterLabel: string;
  titleOld: string;
  titleNew: string;
  subtitle: string;
  subtitleAfter: string;
  nextLabel: string;
  bookBrand: string;
  hintSpread: string;
  hintSingle: string;
}

export interface ScrapbookContent {
  intro: IntroCopy;
  music: { src: string; volume: number };
  pages: Record<PageId, PageSpec>;
}
