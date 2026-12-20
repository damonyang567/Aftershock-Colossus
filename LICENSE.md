# Licensing and credits

This repository contains the Colossus extension, the upstream game and separately licensed material. The MIT license below applies only to the original Colossus code. 本仓库中的 MIT 许可仅适用于巨人版原创新增代码。

## Original Colossus code

The grant covers original code in `runtime/colossus/`, the original campus simulation code in `runtime/campus/`, the new tests and launch code, and the original Colossus integration changes to the offline runtime. It excludes all pre-existing code, characters, designs, artwork, music, recordings, models, marks and third-party data.

### MIT License

Copyright (c) 2026 damonyang567 and Aftershock Colossus contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Upstream game and media

- [Aftershock Offline by waylonthomas-creator](https://github.com/waylonthomas-creator/Aftershock-Offline/tree/a8a7194cf51246bc1d1ef95c8c7834f9d4b0e514) is the base for this release. The original files in `aftershock-src/`, upstream runtime code and bundled assets retain their respective rights. The linked revision identifies the base for comparison.
- The game is an unofficial modification. Rights in pre-existing character designs, names and marks remain with their owners.
- The game distributor has confirmed permission to distribute the base game and accompanying assets with this edition. The recordings in `runtime/colossus/transform.wav` and `runtime/colossus/rumble.wav` are included for use with the game. The MIT license grants no rights to the musical works or recordings. Check the relevant permissions before using these materials separately.

## Campus data

The South Campus is a gameplay approximation. Sources and transformation notes are listed in [SOURCES.md](runtime/campus/SOURCES.md). Data in [context.mjs](runtime/campus/context.mjs) includes an adapted extract © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) provided under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates were transformed, clipped and simplified for the simulation. Other source materials remain subject to their respective terms.

## Vehicle credits

The following GLB files are distributed as provided by the upstream offline build. Original model licenses and logo rights are separate. The files may have undergone conversion before inclusion in that build.

| File | Credit and source |
| --- | --- |
| `car_concept.glb` | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Khronos and 3D Commerce logos © 2015 and 2017 Khronos Group. |
| `milk_truck.glb` | [Cesium Milk Truck](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMilkTruck), © 2017 Cesium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cesium logo © 2015 Cesium. |
| `ground_vehicle.glb` | [Ground Vehicle](https://github.com/CesiumGS/cesium/tree/main/Apps/SampleData/models/GroundVehicle), © 2018 Analytical Graphics, Inc. |
| `porsche_911.glb` | [1975 Porsche 911 (930) Turbo](https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e) by [Lionsharp Studios](https://sketchfab.com/lionsharp), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). |
| `ferrari_458.glb` | Ferrari 458 Italia, credited to vicent091036 in the [three.js car example](https://threejs.org/examples/webgl_materials_car.html). |
