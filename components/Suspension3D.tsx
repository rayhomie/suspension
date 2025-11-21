import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows, Cylinder, Box, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { SuspensionType } from '../types';

// --- Reusable Parts ---

const MetalMaterial = ({ color = "#cbd5e1", roughness = 0.4, metalness = 0.8 }) => (
  <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
);

const RubberMaterial = () => (
  <meshStandardMaterial color="#1e293b" roughness={0.9} metalness={0.1} />
);

const Joint = ({ position }: { position: [number, number, number] }) => (
  <mesh position={position}>
    <sphereGeometry args={[0.8, 16, 16]} />
    <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
  </mesh>
);

const Link = ({ start, end, radius = 0.5, color = "#64748b" }: { start: [number, number, number], end: [number, number, number], radius?: number, color?: string }) => {
  const vecStart = new THREE.Vector3(...start);
  const vecEnd = new THREE.Vector3(...end);
  const distance = vecStart.distanceTo(vecEnd);
  const position = vecStart.clone().add(vecEnd).multiplyScalar(0.5);
  
  const orientation = new THREE.Matrix4();
  orientation.lookAt(vecStart, vecEnd, new THREE.Vector3(0, 1, 0));
  const quaternion = new THREE.Quaternion();
  quaternion.setFromRotationMatrix(orientation);
  const rotFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), Math.PI / 2);
  quaternion.multiply(rotFix);

  return (
    <group position={position} quaternion={quaternion}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, distance, 12]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Joint visual at ends */}
      <mesh position={[0, distance/2, 0]} rotation={[Math.PI/2,0,0]}>
         <cylinderGeometry args={[radius*1.2, radius*1.2, radius*2.5, 8]} />
         <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />
      </mesh>
       <mesh position={[0, -distance/2, 0]} rotation={[Math.PI/2,0,0]}>
         <cylinderGeometry args={[radius*1.2, radius*1.2, radius*2.5, 8]} />
         <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
};

const Coilover = ({ top, bottom, radius = 0.8, color = "#ef4444" }: { top: [number, number, number], bottom: [number, number, number], radius?: number, color?: string }) => {
    const vecTop = new THREE.Vector3(...top);
    const vecBottom = new THREE.Vector3(...bottom);
    const distance = vecTop.distanceTo(vecBottom);
    const position = vecTop.clone().add(vecBottom).multiplyScalar(0.5);
    
    const orientation = new THREE.Matrix4();
    orientation.lookAt(vecTop, vecBottom, new THREE.Vector3(0, 0, 1));
    const quaternion = new THREE.Quaternion();
    quaternion.setFromRotationMatrix(orientation);
    const rotFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), Math.PI / 2);
    quaternion.multiply(rotFix);

    return (
      <group position={position} quaternion={quaternion}>
        {/* Upper Housing */}
        <mesh position={[0, distance/4, 0]}>
           <cylinderGeometry args={[radius * 1.2, radius * 1.2, distance/2, 16]} />
           <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        {/* Piston Rod */}
        <mesh position={[0, -distance/4, 0]}>
           <cylinderGeometry args={[radius * 0.5, radius * 0.5, distance/2, 8]} />
           <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Spring */}
        <mesh position={[0, 0, 0]}>
           <cylinderGeometry args={[radius * 2.2, radius * 2.2, distance * 0.7, 8, 12, true]} />
           <meshStandardMaterial color={color} wireframe={true} wireframeLinewidth={2} />
        </mesh>
      </group>
    );
};

const BrakeDisc = () => (
    <group rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow receiveShadow>
            <cylinderGeometry args={[8, 8, 1.5, 32]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Caliper */}
        <mesh position={[6, 2, 0]} castShadow>
             <boxGeometry args={[4, 6, 3]} />
             <meshStandardMaterial color="#ef4444" metalness={0.6} roughness={0.4} />
        </mesh>
    </group>
);

const Wheel = ({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) => {
  return (
    <group position={position} rotation={rotation}>
      <group>
        {/* Tire */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[12, 12, 10, 48]} />
            <RubberMaterial />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[12.1, 12.1, 3, 48]} />
            <meshStandardMaterial color="#0f172a" transparent opacity={0.1} /> {/* Thread visual hint */}
        </mesh>
        {/* Rim */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0, 0.5]}>
            <cylinderGeometry args={[7.5, 7.5, 9, 32]} />
            <MetalMaterial color="#e2e8f0" />
        </mesh>
        {/* Spokes */}
        <group position={[0, 0, 2]} rotation={[0, 0, Math.PI / 2]}>
             <mesh>
                <boxGeometry args={[13, 1.5, 1]} />
                <MetalMaterial />
             </mesh>
             <mesh rotation={[0, Math.PI/3, 0]}>
                <boxGeometry args={[13, 1.5, 1]} />
                <MetalMaterial />
             </mesh>
             <mesh rotation={[0, -Math.PI/3, 0]}>
                <boxGeometry args={[13, 1.5, 1]} />
                <MetalMaterial />
             </mesh>
        </group>
        <BrakeDisc />
      </group>
    </group>
  );
};

const ChassisFrame = () => {
    return (
        <group position={[-15, 15, 0]}>
            {/* Main Subframe Block */}
            <mesh castShadow receiveShadow>
                <boxGeometry args={[10, 15, 40]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.7} />
            </mesh>
            {/* Mount points visual */}
            <mesh position={[5, -5, 10]}>
                <boxGeometry args={[2, 4, 4]} />
                <MetalMaterial color="#475569" />
            </mesh>
            <mesh position={[5, -5, -10]}>
                <boxGeometry args={[2, 4, 4]} />
                <MetalMaterial color="#475569" />
            </mesh>
             <mesh position={[5, 10, 0]}>
                <boxGeometry args={[4, 2, 8]} />
                <MetalMaterial color="#475569" />
            </mesh>
        </group>
    )
}

const RoadPlatform = ({ y }: { y: number }) => {
    return (
        <group position={[20, y - 2.5, 0]}>
             <mesh receiveShadow>
                 <boxGeometry args={[20, 5, 24]} />
                 <meshStandardMaterial color="#1e293b" roughness={0.8} />
             </mesh>
             {/* Hydraulic Piston Underneath */}
             <mesh position={[0, -15, 0]}>
                 <cylinderGeometry args={[4, 4, 30, 16]} />
                 <meshStandardMaterial color="#64748b" metalness={0.8} />
             </mesh>
        </group>
    )
}

// --- Main Logic ---

interface Suspension3DProps {
  type: SuspensionType;
  bumpHeight: number;
}

const SceneContent: React.FC<Suspension3DProps> = ({ type, bumpHeight }) => {
  
  // --- Configuration & Kinematics ---
  
  // Map Input (-60 to 60) to World Units (-8 to 8)
  // Positive bump = Compression = Wheel moves UP relative to chassis
  const bumpScale = 0.14; 
  const worldBump = bumpHeight * bumpScale;

  // Fixed Chassis Parameters
  const subframeX = -10;
  
  // Wheel Parameters
  const wheelRadius = 12;
  // At rest (bump=0), the wheel center is at Y=12 + basic clearance.
  // Let's define Chassis Bottom at Y=20 (fixed).
  // Wheel Center Rest Y = 16.
  const wheelRestY = 16;
  
  const currentWheelY = wheelRestY + worldBump;
  const wheelPos: [number, number, number] = [20, currentWheelY, 0];

  // Camber & Steering Calculation
  let camberRad = 0;
  // Simplified camber curves
  if (type === SuspensionType.MACPHERSON) camberRad = worldBump * -0.03; 
  else if (type === SuspensionType.DOUBLE_WISHBONE) camberRad = worldBump * -0.015;
  
  const wheelRot: [number, number, number] = [0, 0, camberRad];

  // Knuckle Transform Helper
  // Returns a point in World Space attached to the wheel carrier
  const getKnucklePoint = (localX: number, localY: number, localZ: number): [number, number, number] => {
      const cz = Math.cos(camberRad);
      const sz = Math.sin(camberRad);
      
      // Rotate local offset by camber
      const rx = localX * cz - localY * sz;
      const ry = localX * sz + localY * cz;
      
      return [wheelPos[0] + rx, wheelPos[1] + ry, wheelPos[2] + localZ];
  };

  // --- Suspension Type Geometries ---

  const renderSuspension = () => {
    if (type === SuspensionType.MACPHERSON) {
        // MacPherson Strut
        // Lower Control Arm (LCA) - A shape
        const lcaInnerF = [subframeX, 10, 10] as [number, number, number];
        const lcaInnerR = [subframeX, 10, -10] as [number, number, number];
        const lcaOuter = getKnucklePoint(0, -6, 0); // Ball joint below wheel center

        // Strut
        const strutTop = [subframeX + 5, 38, 0] as [number, number, number]; // High up on chassis
        const strutMount = getKnucklePoint(-1, 6, 0); // Fixed to knuckle top

        // Tie Rod (Steering)
        const tieRodInner = [subframeX, 10, -12] as [number, number, number];
        const tieRodOuter = getKnucklePoint(3, -2, -5);

        return (
            <>
                <Link start={lcaInnerF} end={lcaOuter} color="#3b82f6" radius={0.7} />
                <Link start={lcaInnerR} end={lcaOuter} color="#3b82f6" radius={0.7} />
                <Coilover top={strutTop} bottom={strutMount} radius={1.2} />
                <Link start={strutMount} end={lcaOuter} radius={1.5} color="#475569" /> {/* Knuckle Body */}
                <Joint position={lcaOuter} />
                {/* Tie Rod */}
                <Link start={tieRodInner} end={tieRodOuter} radius={0.4} color="#94a3b8" />
            </>
        );
    } 
    else if (type === SuspensionType.DOUBLE_WISHBONE) {
        // Double Wishbone
        const lcaInnerF = [subframeX, 8, 10] as [number, number, number];
        const lcaInnerR = [subframeX, 8, -10] as [number, number, number];
        const lcaOuter = getKnucklePoint(0, -7, 0);

        const ucaInnerF = [subframeX, 25, 8] as [number, number, number];
        const ucaInnerR = [subframeX, 25, -8] as [number, number, number];
        const ucaOuter = getKnucklePoint(-1, 9, 0);

        // Shock (Mounted to Lower Arm usually)
        const shockTop = [subframeX + 2, 35, 0] as [number, number, number];
        // Approx midpoint of LCA
        const shockBottom = [
            (lcaInnerF[0] + lcaOuter[0])/2,
            (lcaInnerF[1] + lcaOuter[1])/2 + 1, // slightly up
            0
        ] as [number, number, number];

        return (
            <>
                {/* Lower Wishbone */}
                <Link start={lcaInnerF} end={lcaOuter} color="#3b82f6" />
                <Link start={lcaInnerR} end={lcaOuter} color="#3b82f6" />
                
                {/* Upper Wishbone */}
                <Link start={ucaInnerF} end={ucaOuter} color="#06b6d4" />
                <Link start={ucaInnerR} end={ucaOuter} color="#06b6d4" />

                {/* Upright / Knuckle */}
                <Link start={lcaOuter} end={ucaOuter} radius={1.2} color="#475569" />
                
                {/* Coilover */}
                <Coilover top={shockTop} bottom={shockBottom} />
                
                <Joint position={lcaOuter} />
                <Joint position={ucaOuter} />
            </>
        );
    }
    else if (type === SuspensionType.MULTI_LINK) {
        // 5-Link Setup (Simplified to 4 visible)
        const kLowerF = getKnucklePoint(0, -6, 5);
        const kLowerR = getKnucklePoint(0, -6, -5);
        const kUpper = getKnucklePoint(-2, 8, 0);
        const kToe = getKnucklePoint(4, -2, -8);

        return (
            <>
                {/* Lower Links */}
                <Link start={[subframeX, 8, 8]} end={kLowerF} color="#3b82f6" />
                <Link start={[subframeX, 8, -8]} end={kLowerR} color="#3b82f6" />
                {/* Upper Link */}
                <Link start={[subframeX, 24, 0]} end={kUpper} color="#06b6d4" />
                {/* Toe Link */}
                <Link start={[subframeX, 10, -15]} end={kToe} color="#8b5cf6" radius={0.4} />
                
                {/* Upright */}
                <group position={getKnucklePoint(0,0,0)} rotation={[0,0,camberRad]}>
                   <mesh>
                      <boxGeometry args={[4, 16, 6]} />
                      <meshStandardMaterial color="#475569" />
                   </mesh>
                </group>

                {/* Shock separate from spring often, but combined here for viz */}
                <Coilover 
                    top={[subframeX+5, 30, 5]} 
                    bottom={getKnucklePoint(-2, -4, 5)} 
                    color="#f59e0b" 
                />
            </>
        );
    }
    else if (type === SuspensionType.SOLID_AXLE) {
        // Solid Axle (Live Axle)
        // The axle is a rigid beam moving with the wheel
        // We simulate the beam center at subframeX (simplified for quarter car view)
        
        const axleTubeStart = [subframeX - 5, currentWheelY, 0] as [number, number, number];
        const axleTubeEnd = [wheelPos[0], currentWheelY, 0] as [number, number, number];
        
        // Trailing Arm
        const trailArmChassis = [subframeX + 5, 15, 15] as [number, number, number]; // Forward of axle
        const trailArmAxle = [wheelPos[0] - 5, currentWheelY - 4, 8] as [number, number, number];

        return (
            <>
                {/* Main Axle Tube */}
                <mesh position={[(axleTubeStart[0]+axleTubeEnd[0])/2, currentWheelY, 0]} rotation={[0,0,Math.PI/2]}>
                    <cylinderGeometry args={[2.5, 2.5, 30, 16]} />
                    <meshStandardMaterial color="#334155" metalness={0.6} />
                </mesh>
                {/* Differential Housing (Half visible) */}
                <mesh position={[subframeX, currentWheelY, 0]}>
                    <sphereGeometry args={[6]} />
                    <meshStandardMaterial color="#334155" metalness={0.6} />
                </mesh>

                {/* Trailing Arm */}
                <Link start={trailArmChassis} end={trailArmAxle} radius={1} color="#64748b" />
                
                {/* Shock/Spring sitting on axle */}
                <Coilover 
                    top={[subframeX + 10, 35, 0]} 
                    bottom={[wheelPos[0] - 5, currentWheelY + 2.5, 0]} 
                    radius={1.5}
                    color="#10b981"
                />
            </>
        )
    }
    return null;
  };

  return (
    <group position={[0, -10, 0]}> 
      {/* Static Elements */}
      <ChassisFrame />
      
      {/* Dynamic Elements */}
      {renderSuspension()}
      <Wheel position={wheelPos} rotation={wheelRot} />
      <RoadPlatform y={currentWheelY - wheelRadius} />

      {/* Environment / Floor Reference */}
      {/* We use ContactShadows for grounding effect without a solid floor plane intersecting the rig */}
      <ContactShadows resolution={1024} scale={100} blur={2} opacity={0.5} far={50} color="#000000" />
      <gridHelper args={[100, 20, 0x334155, 0x1e293b]} position={[0, -15, 0]} />
    </group>
  );
};

const Suspension3D: React.FC<Suspension3DProps> = (props) => {
  return (
    <div className="w-full h-full bg-gradient-to-b from-slate-900 to-slate-950 cursor-move relative">
      <Canvas shadows dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[40, 30, 50]} fov={45} />
        <OrbitControls 
            enablePan={false} 
            minPolarAngle={0.2} 
            maxPolarAngle={Math.PI / 2 - 0.05} 
            minDistance={20}
            maxDistance={120}
            target={[5, 10, 0]}
        />
        
        <ambientLight intensity={0.4} />
        <spotLight 
            position={[50, 80, 40]} 
            angle={0.5} 
            penumbra={0.5} 
            intensity={2} 
            castShadow 
            shadow-bias={-0.0001}
        />
        <pointLight position={[-20, 20, 20]} intensity={0.5} color="#3b82f6" />
        
        <Environment preset="warehouse" />

        <SceneContent {...props} />
      </Canvas>
      
      <div className="absolute bottom-4 left-4 pointer-events-none select-none bg-slate-900/80 backdrop-blur px-3 py-2 rounded border border-white/10">
         <p className="text-xs text-slate-400">3D 交互模式</p>
         <p className="text-[10px] text-slate-500">左键旋转 • 滚轮缩放</p>
      </div>
    </div>
  );
};

export default Suspension3D;