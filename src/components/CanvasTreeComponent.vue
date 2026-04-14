<template>
  <div class="canvas-tree-container" ref="container">
    <canvas ref="canvas" class="tree-canvas"></canvas>

    <!-- Tooltip (DOM-based for better accessibility/styling) -->
    <div
      v-if="hoveredNode"
      class="canvas-tooltip"
      :style="{ left: hoveredNode.screenX + 'px', top: hoveredNode.screenY + 'px' }"
    >
      <h3>{{ hoveredNode.data.label || hoveredNode.data.name }}</h3>
      <p v-if="hoveredNode.data.description">{{ hoveredNode.data.description }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import * as d3 from 'd3';
// Import the generated leaf asset
import leafImageSrc from '../assets/leaf_texture.png';
import trunkImageSrc from '../assets/tree_trunk_roots_1767460697336.png';

const props = defineProps({
  treeData: {
    type: Object,
    required: true
  },
  width: {
    type: Number,
    default: 1200
  },
  height: {
    type: Number,
    default: 800
  },
  nodeSize: {
    type: Number,
    default: 70
  }
});

const emit = defineEmits(['node-click', 'node-hover']);

const container = ref(null);
const canvas = ref(null);
const hoveredNode = ref(null);
let ctx = null;
let animationId = null;
let nodes = [];
let links = [];

// Assets
const leafImg = new Image();
const trunkImg = new Image();
let leafLoaded = false;
let trunkLoaded = false;

// Physics / Animation State
let time = 0;
const windSpeed = 0.002;
const windStrength = 0.1;

// Load assets
const loadAssets = () => {
  leafImg.src = leafImageSrc;
  leafImg.onload = () => {
    leafLoaded = true;
  };
  trunkImg.src = trunkImageSrc;
  trunkImg.onload = () => {
    trunkLoaded = true;
  };
};

const initCanvas = () => {
  if (!canvas.value || !container.value) return;

  // Handle high-DPI displays
  const dpr = window.devicePixelRatio || 1;
  const rect = container.value.getBoundingClientRect();

  canvas.value.width = rect.width * dpr;
  canvas.value.height = rect.height * dpr;

  ctx = canvas.value.getContext('2d');
  ctx.scale(dpr, dpr);

  // Set CSS size
  canvas.value.style.width = `${rect.width}px`;
  canvas.value.style.height = `${rect.height}px`;
};

const computeLayout = () => {
  if (!props.treeData || !props.treeData.nodes) return;

  // Same hierarchy logic as D3 component (simplified for now)
  const rootData = d3.hierarchy(props.treeData, d => d.children);

  // Note: If data is flat, we need the converter.
  // reusing the logic from D3TreeComponent (we'll copy the helper function)
  const hierarchyData = convertToHierarchy(props.treeData);
  const root = d3.hierarchy(hierarchyData);

  const treeLayout = d3.tree()
    .size([props.width - 200, props.height - 300])
    .separation((a, b) => (a.parent === b.parent ? 1.2 : 1.5));

  treeLayout(root);

  // Center the tree at the bottom (moved up to fit the large trunk/roots)
  const offsetX = props.width / 2;
  const offsetY = props.height - 280;

  // Process nodes
  nodes = root.descendants();
  nodes.forEach(d => {
    // Invert Y for bottom-up growth
    // d.x is centered around 0 by layout? No, usually 0 to width.
    // Let's adjust:
    // d.x comes from 0 to width-200.
    // We want to center it.

    // Correction: Tree layout is normally top-down.
    // We want Bottom-Up.
    // Map d.x -> x, d.y -> y (inverted)

    // Relative to the root (which should be at bottom enter)
    // Actually, let's just use the computed X/Y and shift the viewport.

    // We shift everything so root is at (width/2, height-80)
    // And y grows upwards (negative offset).

    // Adjust coordinates for rendering
    // Root is at x=width/2 approx (from layout size), y=0 (top)
    // We want root at y=bottom

    d.renderX = d.x - (root.x) + offsetX; // Center based on root's X
    d.renderY = offsetY - d.y; // Flip Y

    // Add randomness for leaves
    d.randomRotation = (Math.random() - 0.5) * 0.5; // rads
    d.randomScale = 0.8 + Math.random() * 0.4;
    d.phaseOffset = Math.random() * Math.PI * 2;
  });

  links = root.links();
};

const drawTrunk = (root) => {
    if (!trunkLoaded) return;

    // Make trunk bigger and more visible
    const trunkWidth = 280;
    const trunkHeight = 320;

    // Center logic
    const x = root.renderX - trunkWidth / 2;
    // Position top of trunk slightly above root point
    const y = root.renderY - 40;

    // Ground Shadow
    ctx.save();
    ctx.beginPath();
    // Shadow at the bottom of the trunk
    ctx.ellipse(root.renderX, y + trunkHeight - 15, trunkWidth / 3, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(62, 39, 35, 0.2)'; // Dark brown shadow
    ctx.filter = 'blur(8px)';
    ctx.fill();
    ctx.restore();

    ctx.shadowBlur = 0;
    ctx.drawImage(trunkImg, x, y, trunkWidth, trunkHeight);
};

// Helper: draw Branch
const drawBranch = (source, target) => {
  const sx = source.renderX;
  const sy = source.renderY;
  const tx = target.renderX;
  const ty = target.renderY;

  const midY = (sy + ty) / 2;

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  // Bezier curve for smooth branch
  ctx.bezierCurveTo(sx, midY, tx, midY, tx, ty);

  // Dynamic width based on depth
  const depth = target.depth;
  ctx.lineWidth = Math.max(8 - depth * 1.5, 1);
  ctx.strokeStyle = '#5D4037'; // Bark color
  ctx.lineCap = 'round';
  ctx.stroke();
};

const drawLeaf = (node) => {
  if (!leafLoaded) return;

  const size = props.nodeSize * node.randomScale;

  // Calculate wind sway
  const sway = Math.sin(time + node.phaseOffset) * windStrength;
  const totalRotation = node.randomRotation + sway;

  ctx.save();
  ctx.translate(node.renderX, node.renderY);
  ctx.rotate(totalRotation);

  // Visual Enchancements
  ctx.shadowColor = 'rgba(0,0,0,0.2)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 5;

  // Add random color variation using filters
  // We use the node's random properties to decide hue/brightness
  // Using filter is expensive, but for <100 nodes it's fine on modern canvas
  // hue-rotate: varying from -15deg (yellowish) to +10deg (bluish green)
  // brightness: 0.9 to 1.1
  const hue = Math.floor((node.phaseOffset * 57.2958) % 25 - 15); // Randomish hash from phase
  const brightness = (0.9 + (node.randomScale - 0.8) * 0.5).toFixed(2); // brightness linked to size (smaller=darker?)

  ctx.filter = `hue-rotate(${hue}deg) brightness(${brightness})`;

  ctx.drawImage(leafImg, -size/2, -size/2, size, size);

  ctx.restore();
};

const drawLabels = () => {
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.font = 'bold 12px Cairo';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1B5E20';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;

    nodes.forEach(node => {
        if(node.depth > 0) {
             ctx.strokeText(node.data.label || node.data.name, node.renderX, node.renderY);
             ctx.fillText(node.data.label || node.data.name, node.renderX, node.renderY);
        }
    });

    // Root label
    const root = nodes.find(n => n.depth === 0);
    if(root) {
        ctx.font = 'bold 16px Cairo';
        ctx.fillStyle = '#3E2723';
        ctx.fillText(root.data.label || root.data.name, root.renderX, root.renderY + 40);
    }
};

const render = () => {
  if (!ctx) return;

  // Clear
  ctx.clearRect(0, 0, canvas.value.width, canvas.value.height);

  // Update time
  time += windSpeed * 20; // frame independent-ish

  // 1. Draw Trunk & Roots
  const root = nodes.find(n => n.depth === 0);
  if (root) {
      drawTrunk(root);
  }


  // 2. Draw Branches
  links.forEach(link => {
      drawBranch(link.source, link.target);
  });

  // 3. Draw Leaves (only for non-root nodes)
  nodes.forEach(node => {
      if (node.depth > 0) {
          drawLeaf(node);
      }
  });

  // 4. Draw Labels
  drawLabels();

  animationId = requestAnimationFrame(render);
};

// Hit Detection
const checkHover = (x, y) => {
  // Simple distance check
  let found = null;
  // Check in reverse draw order (top on top)
  for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      const dx = x - node.renderX;
      const dy = y - node.renderY;
      // Assume circular hit area matching nodeSize roughly
      if (dx*dx + dy*dy < (props.nodeSize/2)*(props.nodeSize/2)) {
          found = node;
          break;
      }
  }

  if (found !== hoveredNode.value) {
      hoveredNode.value = found;
      // Setup tooltip position relative to screen/viewport
      if (found) {
        // We'll update screen positions in the template logic or here
        // Just storing data here, template handles offset
        found.screenX = x; // Approximate or use node.renderX projected
        found.screenY = y;
      }
      emit('node-hover', { node: found, isHovering: !!found });
  }
};

const handleMouseMove = (e) => {
    const rect = canvas.value.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    checkHover(x, y);

    // Update tooltip position if active
    if (hoveredNode.value) {
        hoveredNode.value.screenX = x + 20;
        hoveredNode.value.screenY = y;
    }
};

const handleClick = (e) => {
    if (hoveredNode.value) {
        emit('node-click', hoveredNode.value);
    }
};


// Copied utility from old component to ensure data compatibility
const convertToHierarchy = (data) => {
  const root = {
    name: data.root || 'الجذر',
    label: data.root || 'الجذر',
    id: 'root',
    children: []
  };

  if (!data.nodes || data.nodes.length === 0) return root;

  // Check parentId
  const hasParentIds = data.nodes.some(node => node.parentId);

  if (hasParentIds) {
    const nodeMap = new Map();
    nodeMap.set('root', root);
    data.nodes.forEach(node => {
      nodeMap.set(node.id, { ...node, name: node.label || node.name, children: [] });
    });
    data.nodes.forEach(node => {
      const hierarchyNode = nodeMap.get(node.id);
      const parent = nodeMap.get(node.parentId || 'root');
      if (parent) parent.children.push(hierarchyNode);
      else root.children.push(hierarchyNode);
    });
    return root;
  }

  // Fallback layout (starburst/levels)
  const nodesPerLevel = Math.ceil(Math.sqrt(data.nodes.length));
  const levels = Math.ceil(data.nodes.length / nodesPerLevel);
  for (let level = 0; level < levels; level++) {
    const levelNodes = data.nodes.slice(level * nodesPerLevel, (level + 1) * nodesPerLevel);
    if(level === 0) {
        root.children = levelNodes.map(n => ({...n, name: n.label, children: []}));
    } else {
        const parentLevel = root.children; // Simply attach to first level for now
        levelNodes.forEach((node, idx) => {
             const parent = parentLevel[idx % parentLevel.length];
             if(!parent.children) parent.children = [];
             parent.children.push({...node, name: node.label});
        });
    }
  }
  return root;
};


onMounted(() => {
    loadAssets();
    initCanvas();
    computeLayout();
    render();

    window.addEventListener('resize', initCanvas);
    if(canvas.value) {
        canvas.value.addEventListener('mousemove', handleMouseMove);
        canvas.value.addEventListener('click', handleClick);
    }
});

onUnmounted(() => {
    cancelAnimationFrame(animationId);
    window.removeEventListener('resize', initCanvas);
});

watch(() => props.treeData, () => {
    computeLayout();
}, { deep: true });

</script>

<style scoped>
.canvas-tree-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background: linear-gradient(to bottom, #FFF8E1 0%, #FFECB3 50%, #FFE082 100%);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.tree-canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: pointer; /* Change to specific cursor on hover via JS if desired */
}

.canvas-tooltip {
  position: absolute;
  background: rgba(255, 255, 255, 0.95);
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #8BC34A;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  pointer-events: none;
  z-index: 100;
  transform: translate(10px, -50%); /* Offset slightly */
  min-width: 120px;
}

.canvas-tooltip h3 {
  margin: 0 0 5px 0;
  color: #2E7D32;
  font-size: 16px;
}

.canvas-tooltip p {
  margin: 0;
  color: #555;
  font-size: 13px;
}
</style>
