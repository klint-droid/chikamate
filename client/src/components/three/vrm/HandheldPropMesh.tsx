import React from 'react';
import { PropType } from '../../../types';

interface HandheldPropMeshProps {
  heldProp: PropType;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

export const HandheldPropMesh: React.FC<HandheldPropMeshProps> = ({
  heldProp,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}) => {
  if (heldProp === 'none') return null;

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Boba Milk Tea Prop */}
      {heldProp === 'milktea' && (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.09, 0.068, 0.24, 14]} />
            <meshStandardMaterial color="#f3d5b5" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <sphereGeometry args={[0.09, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.75} />
          </mesh>
          <mesh position={[0.01, 0.21, 0]} rotation={[0, 0, -0.12]}>
            <cylinderGeometry args={[0.016, 0.016, 0.18, 8]} />
            <meshStandardMaterial color="#ec4899" />
          </mesh>
          <mesh position={[-0.03, -0.08, 0.05]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#1c1917" />
          </mesh>
          <mesh position={[0.03, -0.09, 0.05]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#1c1917" />
          </mesh>
        </group>
      )}

      {/* Iced Barako Coffee Prop */}
      {heldProp === 'coffee' && (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.085, 0.065, 0.22, 14]} />
            <meshStandardMaterial color="#451a03" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.088, 0.075, 0.1, 14]} />
            <meshStandardMaterial color="#d97706" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.025, 14]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0.02, 0.19, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.15, 8]} />
            <meshStandardMaterial color="#10b981" />
          </mesh>
        </group>
      )}

      {/* Street Isaw Skewer Prop */}
      {heldProp === 'isaw' && (
        <group>
          <mesh>
            <cylinderGeometry args={[0.01, 0.01, 0.36, 8]} />
            <meshStandardMaterial color="#fde68a" />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <torusGeometry args={[0.04, 0.022, 8, 12]} />
            <meshStandardMaterial color="#ea580c" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <torusGeometry args={[0.038, 0.022, 8, 12]} />
            <meshStandardMaterial color="#c2410c" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
};
