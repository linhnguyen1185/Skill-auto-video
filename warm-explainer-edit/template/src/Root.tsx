import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import type {Timeline} from './types';
import timeline from '../public/timeline.json';

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Main as React.FC<any>}
    defaultProps={timeline as unknown as Timeline}
    calculateMetadata={({props}) => {
      const p = props as unknown as Timeline;
      return {
        fps: p.fps,
        width: p.width,
        height: p.height,
        durationInFrames: Math.ceil(p.duration * p.fps),
      };
    }}
  />
);
