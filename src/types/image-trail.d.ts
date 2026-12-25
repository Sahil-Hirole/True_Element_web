import type { CSSProperties, ReactElement } from 'react';

export interface ImageTrailProps {
  items?: string[];
  size?: number | string;
  aspectRatio?: number;
  radius?: number | string;
  threshold?: number;
  lifetime?: number;
  appearScale?: number;
  zoom?: number;
  flash?: number;
  exitScale?: number;
  drift?: number;
  rotation?: number;
  sizeVariance?: number;
  alignToMotion?: boolean;
  stack?: number;
  tilt?: number;
  className?: string;
  style?: CSSProperties;
}

declare module './ImageTrail' {
  export default function ImageTrail(props: ImageTrailProps): ReactElement;
}
