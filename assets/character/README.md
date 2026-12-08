# Original student asset (Session 2 work in progress)

`student.glb` is original geometry, skin weights and authored motion created for this project by `tools/make_student.py`. No downloaded character, photograph, texture, or motion is incorporated. Rebuild with `python3 tools/make_student.py`.

Y up, forward -Z, metres. 17 joints, 10,684 triangles, seven material groups; 438,812 bytes at this checkpoint. Named idle/walk/run/turn/wave/bicycle/mount/dismount clips. Runtime adds distance-driven stance/swing targets, hip/foot support correction and bicycle hand/foot solving; GLB clips alone are not the complete gameplay pose system. Materials are linear glTF colors; customization uses Three.js color conversion.

Three.js GLTFLoader and SkeletonUtils were extracted from the existing official `data/three-0.180.0.tgz`; GLTFLoader's relative BufferGeometryUtils import was adjusted for this vendor directory. Their MIT license is `vendor/THREE-LICENSE.txt` and remains included in the game export.

This is a prototype awaiting full visual/functional acceptance. Do not interpret clip names or passing structural tests as proof of lifelike movement.
