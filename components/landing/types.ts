export interface WebsitePlan {
  name: string;
  tagline: string;
  description: string;
  colorPalette: string[];
  sections: Section[];
}

export interface Section {
  title: string;
  description: string;
  layout: 'hero' | 'grid' | 'text' | 'gallery' | 'contact';
}

export enum BuildState {
  IDLE = 'IDLE',
  THINKING = 'THINKING',
  GENERATING = 'GENERATING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}
