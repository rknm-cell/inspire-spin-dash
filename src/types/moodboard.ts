export type CardType = 'image' | 'postit';

export interface ImageCard {
  id: string;
  type: 'image';
  src: string;
  sourceDomain?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
}

export interface PostitCard {
  id: string;
  type: 'postit';
  text: string;
  color: PostitColor;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
}

export type CanvasCard = ImageCard | PostitCard;

export type PostitColor = 'yellow' | 'pink' | 'mint' | 'lavender' | 'peach' | 'white';

export interface StringConnection {
  id: string;
  fromId: string;
  toId: string;
}

export interface Board {
  id: string;
  name: string;
  cards: CanvasCard[];
  connections: StringConnection[];
  nextZIndex: number;
}

export interface CanvasViewport {
  x: number;
  y: number;
  zoom: number;
}
