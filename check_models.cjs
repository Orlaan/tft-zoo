const fs = require('fs');

function parseGlb(path) {
  const buf = fs.readFileSync(path);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));

  const meshCount = json.meshes ? json.meshes.length : 0;
  const materialCount = json.materials ? json.materials.length : 0;
  const nodeCount = json.nodes ? json.nodes.length : 0;
  const imageCount = json.images ? json.images.length : 0;

  const materials = (json.materials || []).map(function (m) {
    const pbr = m.pbrMetallicRoughness || {};
    return {
      name: m.name,
      alphaMode: m.alphaMode || 'OPAQUE',
      doubleSided: m.doubleSided || false,
      baseColorFactor: pbr.baseColorFactor,
      hasTexture: pbr.baseColorTexture !== undefined,
    };
  });

  // Get all VEC3 accessor bounds (position data)
  const accessors = json.accessors || [];
  const posAccessors = accessors
    .filter(function (a) { return a.type === 'VEC3' && a.min && a.max; })
    .map(function (a) { return { min: a.min, max: a.max }; });

  // Node transforms
  const nodes = (json.nodes || []).map(function (n) {
    return {
      name: n.name,
      translation: n.translation,
      rotation: n.rotation,
      scale: n.scale,
      hasMesh: n.mesh !== undefined,
    };
  });

  return { meshCount, materialCount, nodeCount, imageCount, materials, posAccessors, nodes };
}

const animals = ['rabbit', 'crab', 'lion'];
for (const animal of animals) {
  const path = 'public/assets/models/animals_poly_pizza/' + animal + '/' + animal + '.glb';
  console.log('=== ' + animal.toUpperCase() + ' ===');
  const data = parseGlb(path);
  console.log('meshes:', data.meshCount, 'materials:', data.materialCount, 'nodes:', data.nodeCount, 'images:', data.imageCount);
  console.log('materials:', JSON.stringify(data.materials, null, 2));
  console.log('position bounds:', JSON.stringify(data.posAccessors, null, 2));
  console.log('nodes:', JSON.stringify(data.nodes.filter(n => n.hasMesh || n.translation || n.scale), null, 2));
  console.log('');
}
