import { Canvas } from "@react-three/fiber";
import { Cylinder, Box } from "@react-three/drei";
import { Physics, RigidBody } from "@react-three/rapier";
import type { Room } from "../types";
// The bumpers settle onto the turf locally. Go owns the competitive ball path.
export default function Green({ g }: { g: NonNullable<Room["Golf"]> }) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 120], zoom: 1 }}
      frameloop="always"
      onCreated={({ camera, size }) => {
        camera.zoom = size.width / 100;
        camera.updateProjectionMatrix();
      }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[50, 60, 85]} intensity={2.5} />
      <Physics gravity={[0, 0, -70]}>
        <RigidBody type="fixed">
          <Box args={[102, 102, 2]} position={[0, 0, -1]}>
            <meshStandardMaterial color="#23876b" />
          </Box>
        </RigidBody>
        {g.Bumpers.map((p) => (
          <RigidBody
            key={p.X}
            position={[p.X - 50, 50 - p.Y, 12]}
            colliders="hull"
            restitution={0.5}
            lockRotations
            enabledTranslations={[false, false, true]}
          >
            <Cylinder args={[7, 8, 4, 36]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#f2ab56" />
            </Cylinder>
          </RigidBody>
        ))}
      </Physics>
    </Canvas>
  );
}
