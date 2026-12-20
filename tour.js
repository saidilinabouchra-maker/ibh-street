// Viewpoint graph. Each node is a real capture position, ordered uphill.
// Photos: rectilinear 0.5x shots reprojected to partial equirect (85.7° x 102°).
// Panos: stitched from the two on-site rotation videos (only the parts that stitched cleanly).
const PH = { haov: 85.7, vaov: 102, vOffset: 0, yawLim: 42.8, pitch: [-49, 49], vmax: 96, hsPitch: -18 };
const NODES = {
  p6663: { ...PH, label: 'Bottom of the street', x: 4 },
  p6664: { ...PH, label: 'Along the fence', x: 13 },
  p6665: { ...PH, label: 'Along the fence', x: 22 },
  p6666: { ...PH, label: 'Along the fence', x: 31 },
  p6667: { ...PH, label: 'Approaching the tower', x: 40 },
  p6668: { ...PH, label: 'Old wall', x: 49 },
  panoA: { haov: 268, vaov: 116.5, vOffset: 22, yawLim: 134, pitch: [-25, 62], vmax: 80, hsPitch: -10, pano: true, label: 'Look around — mid street', x: 55 },
  p6669: { ...PH, label: 'Crane side', x: 62 },
  p6670: { ...PH, label: 'Blue hoarding', x: 71 },
  panoB: { haov: 300.4, vaov: 103.2, vOffset: 23.7, yawLim: 150, pitch: [-18, 63], vmax: 76, hsPitch: -8, pano: true, label: 'Look around — tower base', x: 79 },
  p6671: { ...PH, label: 'Tower base', x: 87 },
  p6672: { ...PH, label: 'Top of the street', x: 96 },
};
const ORDER = Object.keys(NODES);
// forward / back yaw inside each node (degrees). Photos face uphill (yaw 0).
const DIR = { panoA: { f: -125, b: 25 }, panoB: { f: -89, b: 90 } };
const dirOf = (id, k) => (DIR[id] ? DIR[id][k] : k === 'f' ? 0 : 180);
function links(id) {
  const i = ORDER.indexOf(id), L = [];
  if (i < ORDER.length - 1) L.push({ to: ORDER[i + 1], yaw: dirOf(id, 'f'), kind: 'fwd' });
  if (i > 0) L.push({ to: ORDER[i - 1], yaw: dirOf(id, 'b'), kind: 'back' });
  return L;
}
