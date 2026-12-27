import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Sphere,
  Stars,
  useTexture
} from "@react-three/drei";

import { useRef } from "react";



function Globe() {

  const earthRef = useRef();


  const earthTexture = useTexture(
    "/textures/earth.jpg"
  );



  useFrame(() => {

    if (earthRef.current) {

      earthRef.current.rotation.y += 0.002;

    }

  });



  return (

    <>

      {/* Earth */}

      <Sphere

        ref={earthRef}

        args={[1, 64, 64]}

      >

        <meshStandardMaterial

          map={earthTexture}

          roughness={0.85}

        />

      </Sphere>




      {/* Atmosphere Glow */}

      <Sphere

        args={[1.08, 64, 64]}

      >

        <meshBasicMaterial

          color="#38bdf8"

          transparent

          opacity={0.15}

          side={2}

        />

      </Sphere>


    </>

  );

}





function Earth() {


  return (

    <div

      className="
      w-[220px]
      h-[220px]

      sm:w-[300px]
      sm:h-[300px]

      lg:w-[380px]
      lg:h-[380px]
      "

    >


      <Canvas

        camera={{
          position: [0, 0, 3]
        }}

        dpr={[1, 2]}

      >


        <ambientLight

          intensity={1}

        />



        <directionalLight

          position={[5, 5, 5]}

          intensity={2}

        />



        <Stars

          radius={50}

          depth={50}

          count={1500}

          factor={3}

        />



        <Globe />



        <OrbitControls

          enableZoom={false}

          enablePan={false}

        />


      </Canvas>


    </div>

  );

}



export default Earth;