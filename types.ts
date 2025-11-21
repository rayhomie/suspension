export enum SuspensionType {
  MACPHERSON = 'MacPherson Strut',
  DOUBLE_WISHBONE = 'Double Wishbone',
  MULTI_LINK = 'Multi-Link',
  SOLID_AXLE = 'Solid Live Axle'
}

export interface SuspensionConfig {
  id: string;
  name: string;
  type: SuspensionType;
  description: string;
  // Visual parameters for the simulation
  camberGain: number; // How much camber changes per unit of compression
  scrubRadius: number;
  complexity: number; // 1-10
  comfort: number; // 1-10
  performance: number; // 1-10
}

export interface AnalysisResult {
  summary: string;
  pros: string[];
  cons: string[];
  suitableCars: string[];
}

export interface ComparisonResult {
  text: string;
}