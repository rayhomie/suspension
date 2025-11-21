import { SuspensionConfig, SuspensionType } from './types';

export const SUSPENSION_DATA: SuspensionConfig[] = [
  {
    id: 'macpherson',
    name: '麦弗逊独立悬挂 (MacPherson)',
    type: SuspensionType.MACPHERSON,
    description: '结构简单，占用空间小，成本低。常用于前驱家用车。',
    camberGain: 0.8, // Significant camber change on bump (simplified visualization factor)
    scrubRadius: 1,
    complexity: 3,
    comfort: 6,
    performance: 5
  },
  {
    id: 'double_wishbone',
    name: '双叉臂独立悬挂 (Double Wishbone)',
    type: SuspensionType.DOUBLE_WISHBONE,
    description: '横向刚度大，抗侧倾性能优异，抓地力好。常用于运动型轿车和跑车。',
    camberGain: 0.2, // Keeps tire flatter
    scrubRadius: 0.5,
    complexity: 7,
    comfort: 7,
    performance: 9
  },
  {
    id: 'multi_link',
    name: '多连杆独立悬挂 (Multi-Link)',
    type: SuspensionType.MULTI_LINK,
    description: '设计自由度最大，舒适性与操控性的最佳平衡，但结构复杂成本高。',
    camberGain: 0.1, // Very stable
    scrubRadius: 0.2,
    complexity: 9,
    comfort: 9,
    performance: 8
  },
  {
    id: 'solid_axle',
    name: '整体桥非独立悬挂 (Solid Axle)',
    type: SuspensionType.SOLID_AXLE,
    description: '结构坚固，承载能力强，行程大。常用于硬派越野车和卡车。',
    camberGain: 0.0, // Camber doesn't change relative to axle, but changes relative to road on single wheel bump (simplified here as 0 for local frame)
    scrubRadius: 0,
    complexity: 2,
    comfort: 4,
    performance: 4
  }
];