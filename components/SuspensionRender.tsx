import React, { useMemo } from 'react';
import { SuspensionType } from '../types';

interface SuspensionRenderProps {
  type: SuspensionType;
  bumpHeight: number; // -50 to 50 (arbitrary units)
  width?: number;
  height?: number;
}

const SuspensionRender: React.FC<SuspensionRenderProps> = ({ type, bumpHeight, width = 300, height = 400 }) => {
  
  // Visual Constants
  const centerX = width / 2;
  const groundY = height - 50;
  const wheelRadius = 40;
  const wheelWidth = 25;
  const chassisX = centerX - 80; // Where the chassis mount points are
  
  // Calculated positions based on bumpHeight
  // bumpHeight positive = wheel moves UP (compression)
  
  const wheelCenterY = (groundY - wheelRadius) - bumpHeight;
  
  // Camber Calculation (Simplified geometry simulation)
  // MacPherson gains negative camber quickly on bump (top tilts in)
  // Double Wishbone keeps it straighter
  let rotationAngle = 0;
  
  if (type === SuspensionType.MACPHERSON) {
    // Simple strut logic: wheel goes up, lower arm pulls bottom in, top is fixed -> negative camber
    rotationAngle = bumpHeight * -0.15; 
  } else if (type === SuspensionType.DOUBLE_WISHBONE) {
    // Parallel arms -> less camber change, but usually designed for slight negative gain
    rotationAngle = bumpHeight * -0.05;
  } else if (type === SuspensionType.MULTI_LINK) {
      // Very stable
      rotationAngle = bumpHeight * -0.02;
  } else if (type === SuspensionType.SOLID_AXLE) {
     // In a 2D side/front slice view of one wheel, solid axle just moves up/down mostly.
     // But if we assume single wheel bump, the whole axle tilts. Let's visualize linear movement for simplicity here
     // or slight tilt assuming the other wheel is flat.
     rotationAngle = bumpHeight * 0.05; // Slight positive camber relative to chassis if other wheel is fixed
  }

  // Components Generation
  
  // 1. The Wheel
  const renderWheel = () => (
    <g transform={`translate(${centerX}, ${wheelCenterY}) rotate(${rotationAngle})`}>
      {/* Tire */}
      <rect 
        x={-wheelWidth / 2} 
        y={-wheelRadius} 
        width={wheelWidth} 
        height={wheelRadius * 2} 
        rx={5}
        fill="#1e293b" 
        stroke="#94a3b8" 
        strokeWidth="2"
      />
      {/* Rim/Hub */}
      <circle cx={0} cy={0} r={10} fill="#475569" />
      <circle cx={0} cy={0} r={4} fill="#e2e8f0" />
    </g>
  );

  // 2. The Spring (Zig Zag Path)
  const renderSpring = (startX: number, startY: number, endX: number, endY: number, width: number = 10) => {
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.sqrt(dx*dx + dy*dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    
    const zigZags = 6;
    const segmentLen = length / zigZags;
    
    let pathData = `M 0 0`;
    for(let i=0; i<zigZags; i++) {
        pathData += ` L ${segmentLen * (i + 0.25)} ${width} L ${segmentLen * (i + 0.75)} ${-width}`;
    }
    pathData += ` L ${length} 0`;

    return (
      <g transform={`translate(${startX}, ${startY}) rotate(${angle})`}>
        <path d={pathData} stroke="#ef4444" strokeWidth="3" fill="none" />
      </g>
    );
  };

  // 3. The Damper (Cylinder)
  const renderDamper = (startX: number, startY: number, endX: number, endY: number) => {
     // Simplified line for damper inside spring or separate
      return (
        <line x1={startX} y1={startY} x2={endX} y2={endY} stroke="#64748b" strokeWidth="6" opacity="0.7" />
      );
  }

  // 4. Arms/Links
  const renderArm = (x1: number, y1: number, x2: number, y2: number, color = "#3b82f6") => {
    return (
      <g>
         <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="4" strokeLinecap="round" />
         <circle cx={x1} cy={y1} r={3} fill="#e2e8f0" />
         <circle cx={x2} cy={y2} r={3} fill="#e2e8f0" />
      </g>
    )
  }

  // Specific Logic per Type
  const renderSuspensionGeometry = () => {
    const wheelMountX = centerX; // Simplified attachment point
    const wheelMountY = wheelCenterY; // Center of wheel

    // Chassis Mount Points (Fixed)
    const lowerArmMountY = groundY - 60;
    const upperArmMountY = groundY - 140;
    const strutTopMountY = groundY - 200;

    // Wheel Carrier / Knuckle Points (Move with wheel)
    // We apply the rotationAngle to these points relative to wheel center
    const rotatePoint = (x: number, y: number) => {
        const rad = rotationAngle * Math.PI / 180;
        const dx = x - centerX;
        const dy = y - wheelCenterY;
        return {
            x: centerX + (dx * Math.cos(rad) - dy * Math.sin(rad)),
            y: wheelCenterY + (dx * Math.sin(rad) + dy * Math.cos(rad))
        };
    };

    if (type === SuspensionType.MACPHERSON) {
        // MacPherson: Lower Arm + Strut
        const knucleBottom = rotatePoint(centerX, wheelCenterY + 20);
        
        // Strut Top (Fixed to chassis)
        const strutTop = { x: chassisX + 20, y: strutTopMountY };
        // Strut connects to Wheel Hub/Knuckle
        const strutBottom = rotatePoint(centerX, wheelCenterY - 10);

        return (
            <>
                {/* Lower Arm */}
                {renderArm(chassisX, lowerArmMountY, knucleBottom.x, knucleBottom.y)}
                {/* Damper/Strut */}
                {renderDamper(strutTop.x, strutTop.y, strutBottom.x, strutBottom.y)}
                {/* Spring around damper */}
                {renderSpring(strutTop.x, strutTop.y, strutBottom.x, strutBottom.y, 12)}
            </>
        );
    } else if (type === SuspensionType.DOUBLE_WISHBONE) {
        const knucleTop = rotatePoint(centerX, wheelCenterY - 30);
        const knucleBottom = rotatePoint(centerX, wheelCenterY + 30);

        return (
            <>
                 {/* Upper Arm */}
                 {renderArm(chassisX, upperArmMountY, knucleTop.x, knucleTop.y, '#06b6d4')}
                 {/* Lower Arm */}
                 {renderArm(chassisX, lowerArmMountY, knucleBottom.x, knucleBottom.y, '#3b82f6')}
                 {/* Shock/Spring (usually on lower arm) */}
                 {renderDamper(chassisX + 20, strutTopMountY, knucleBottom.x - 10, knucleBottom.y - 10)}
                 {renderSpring(chassisX + 20, strutTopMountY, knucleBottom.x - 10, knucleBottom.y - 10, 10)}
                 {/* Knuckle upright connecting arms */}
                 <line x1={knucleTop.x} y1={knucleTop.y} x2={knucleBottom.x} y2={knucleBottom.y} stroke="#94a3b8" strokeWidth="3" />
            </>
        )
    } else if (type === SuspensionType.MULTI_LINK) {
        const k1 = rotatePoint(centerX, wheelCenterY - 25);
        const k2 = rotatePoint(centerX, wheelCenterY + 25);
        const k3 = rotatePoint(centerX + 10, wheelCenterY + 10);

         return (
            <>
                 {/* Multiple Arms - visual chaos to represent complexity */}
                 {renderArm(chassisX, upperArmMountY, k1.x, k1.y, '#06b6d4')}
                 {renderArm(chassisX, lowerArmMountY, k2.x, k2.y, '#3b82f6')}
                 {renderArm(chassisX + 10, lowerArmMountY - 20, k3.x, k3.y, '#8b5cf6')}
                 
                 {/* Shock */}
                 {renderDamper(chassisX + 30, strutTopMountY + 20, k2.x, k2.y)}
                 {renderSpring(chassisX + 30, strutTopMountY + 20, k2.x, k2.y, 10)}
                 <line x1={k1.x} y1={k1.y} x2={k2.x} y2={k2.y} stroke="#94a3b8" strokeWidth="3" />
            </>
        )
    } else if (type === SuspensionType.SOLID_AXLE) {
        // Representing a beam connected to chassis
        const axleX = centerX;
        const axleY = wheelCenterY;
        
        return (
            <>
                {/* The Axle Beam (going left towards other wheel/chassis center) */}
                <rect x={chassisX - 20} y={axleY - 10} width={width - (chassisX - 20) - (width - centerX)} height={20} fill="#475569" rx={4} />
                
                {/* Leaf Spring or Coil representation attached to chassis */}
                {renderSpring(chassisX, upperArmMountY, chassisX, axleY - 10, 15)}
                {renderDamper(chassisX + 40, upperArmMountY + 20, chassisX + 40, axleY - 10)}
            </>
        )
    }
    return null;
  };

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id="groundGradient" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      
      {/* Ground */}
      <rect x="0" y={groundY} width={width} height={height - groundY} fill="url(#groundGradient)" />
      
      {/* Chassis Reference (Static Wall) */}
      <rect x={chassisX - 20} y={50} width={20} height={height - 100} fill="#1e293b" rx={4} />
      <text x={chassisX - 15} y={70} fill="#64748b" fontSize="10" style={{writingMode: 'vertical-rl'}}>CHASSIS</text>

      {renderSuspensionGeometry()}
      {renderWheel()}

      {/* Visual Guides */}
      <line x1={0} y1={groundY} x2={width} y2={groundY} stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
    </svg>
  );
};

export default SuspensionRender;