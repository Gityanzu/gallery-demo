// 生成最小合法 GLB（三角形 + 蓝色 PBR 材质），用于前端 Three.js 查看器联调
import { writeFileSync } from 'node:fs'

const positions = new Float32Array([0, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0])
const indices = new Uint16Array([0, 1, 2])

const json = {
  asset: { version: '2.0', generator: 'gallery-demo' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0 }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
  materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.3, 0.6, 1, 1] } }],
  accessors: [
    {
      bufferView: 0,
      componentType: 5126, // FLOAT
      count: 3,
      type: 'VEC3',
      min: [-0.5, -0.5, 0],
      max: [0.5, 0.5, 0],
    },
    { bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR' }, // UNSIGNED_SHORT
  ],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: positions.byteLength },
    { buffer: 0, byteOffset: positions.byteLength, byteLength: indices.byteLength },
  ],
  buffers: [{ byteLength: positions.byteLength + indices.byteLength }],
}

const jsonBuf = Buffer.from(JSON.stringify(json))
// GLB 规范：JSON chunk 4 字节对齐用空格（0x20）填充，Buffer.alloc 默认零填充会导致 JSON.parse 失败
const paddedJson = Buffer.alloc(Math.ceil(jsonBuf.length / 4) * 4, 0x20)
jsonBuf.copy(paddedJson)

const bin = Buffer.alloc(positions.byteLength + indices.byteLength)
Buffer.from(positions.buffer).copy(bin, 0)
Buffer.from(indices.buffer).copy(bin, positions.byteLength)

const total = 12 + 8 + paddedJson.length + 8 + bin.length
const out = Buffer.alloc(total)
let o = 0
out.writeUInt32LE(0x46546c67, o); o += 4 // magic 'glTF'
out.writeUInt32LE(2, o); o += 4 // version
out.writeUInt32LE(total, o); o += 4
out.writeUInt32LE(paddedJson.length, o); o += 4
out.writeUInt32LE(0x4e4f534a, o); o += 4 // chunk type 'JSON'
paddedJson.copy(out, o); o += paddedJson.length
out.writeUInt32LE(bin.length, o); o += 4
out.writeUInt32LE(0x004e4942, o); o += 4 // chunk type 'BIN\0'
bin.copy(out, o)

writeFileSync(process.argv[2] || 'triangle.glb', out)
console.log('written', out.length, 'bytes')
