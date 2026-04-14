<template>
  <div class="d3-tree-container" dir="rtl">
    <!-- SVG Container for D3 Tree -->
    <svg
      ref="svgContainer"
      :width="width"
      :height="height"
      class="tree-svg"
    >
      <defs>
        <!-- Gradients for beautiful leaves -->
        <radialGradient id="leafGradient1">
          <stop offset="0%" style="stop-color:#9CCC65;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#8BC34A;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#7CB342;stop-opacity:1" />
        </radialGradient>

        <radialGradient id="leafGradient2">
          <stop offset="0%" style="stop-color:#AED581;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#9CCC65;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#8BC34A;stop-opacity:1" />
        </radialGradient>

        <radialGradient id="leafGradient3">
          <stop offset="0%" style="stop-color:#C5E1A5;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#AED581;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#9CCC65;stop-opacity:1" />
        </radialGradient>

        <!-- Trunk gradient -->
        <linearGradient id="trunkGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#5D4037;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#6D4C41;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#5D4037;stop-opacity:1" />
        </linearGradient>

        <!-- Shadow filters -->
        <filter id="leafShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2"/>
          <feOffset dx="1" dy="2" result="offsetblur"/>
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.4"/>
          </feComponentTransfer>
          <feMerge>
            <feMergeNode/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>

        <filter id="glowEffect">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Main tree group -->
      <g ref="treeGroup" class="tree-group"></g>
    </svg>

    <!-- Tooltip -->
    <div
      v-if="tooltip.show"
      class="tree-tooltip"
      :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }"
    >
      <h3>{{ tooltip.data.label }}</h3>
      <p v-if="tooltip.data.description">{{ tooltip.data.description }}</p>
      <p v-if="tooltip.data.value" class="value">{{ tooltip.data.value }}</p>
    </div>

    <!-- Details Panel -->
    <transition name="slide-up">
      <div v-if="selectedNode" class="details-panel">
        <button @click="selectedNode = null" class="close-btn">✕</button>
        <h2>{{ selectedNode.data.label }}</h2>
        <div class="details-grid">
          <div class="detail-card">
            <span class="label">الوصف</span>
            <span class="value">{{ selectedNode.data.description || 'غير متوفر' }}</span>
          </div>
          <div class="detail-card">
            <span class="label">القيمة</span>
            <span class="value">{{ selectedNode.data.value || 'غير متوفر' }}</span>
          </div>
          <div class="detail-card">
            <span class="label">المعرف</span>
            <span class="value">{{ selectedNode.data.id || 'غير محدد' }}</span>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';
import * as d3 from 'd3';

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

// Refs
const svgContainer = ref(null);
const treeGroup = ref(null);
const selectedNode = ref(null);
const tooltip = ref({
  show: false,
  x: 0,
  y: 0,
  data: {}
});

// D3 Tree Layout
let treeLayout = null;
let svg = null;
let g = null;

// Create leaf path (realistic leaf shape)
const createLeafPath = (size = 60) => {
  const w = size;
  const h = size * 0.7;

  return `
    M 0,-${h/2}
    C ${w/3},-${h/2} ${w/2},-${h/4} ${w/2},0
    C ${w/2},${h/4} ${w/3},${h/2} 0,${h/2}
    C -${w/3},${h/2} -${w/2},${h/4} -${w/2},0
    C -${w/2},-${h/4} -${w/3},-${h/2} 0,-${h/2}
    Z
  `;
};

// Create curved branch path (INVERTED - bottom to top)
const createBranchPath = (source, target) => {
  const midY = (source.y + target.y) / 2;

  return `M ${source.x},${source.y}
          C ${source.x},${midY}
            ${target.x},${midY}
            ${target.x},${target.y}`;
};

// Draw the tree
const drawTree = () => {
  if (!svgContainer.value || !treeGroup.value) return;

  // Clear previous content
  d3.select(treeGroup.value).selectAll('*').remove();

  // Convert flat data to hierarchy
  const hierarchyData = convertToHierarchy(props.treeData);

  // Create tree layout - INVERTED (bottom to top)
  treeLayout = d3.tree()
    .size([props.width - 200, props.height - 300])
    .separation((a, b) => (a.parent === b.parent ? 1.2 : 1.5));

  // Create hierarchy
  const root = d3.hierarchy(hierarchyData);
  const treeData = treeLayout(root);

  // Get SVG and group
  svg = d3.select(svgContainer.value);
  g = d3.select(treeGroup.value);

  // Position tree at bottom - ROOT AT BOTTOM CENTER
  g.attr('transform', `translate(${props.width / 2}, ${props.height - 80})`);

  // Draw root label and pot FIRST (at bottom)
  drawRootLabel(treeData);

  // Draw trunk (going UP from root)
  drawTrunk(treeData);

  // Calculate offsets to center the tree on the trunk
  const rootX = treeData.x;
  const trunkHeight = 100;
  const startY = trunkHeight + 10; // Start tree above trunk

  // Draw links (branches going UP)
  drawBranches(treeData, rootX, startY);

  // Draw nodes (leaves at TOP)
  drawLeaves(treeData, rootX, startY);
};

// Convert flat data to hierarchical structure
const convertToHierarchy = (data) => {
  const root = {
    name: data.root || 'الجذر',
    label: data.root || 'الجذر',
    id: 'root',
    children: []
  };

  if (!data.nodes || data.nodes.length === 0) {
    return root;
  }

  // Check if nodes have parentId
  const hasParentIds = data.nodes.some(node => node.parentId);

  if (hasParentIds) {
    // Build map for quick access
    const nodeMap = new Map();
    // Add root-like nodes
    nodeMap.set('root', root);
    // Add all other nodes
    data.nodes.forEach(node => {
      nodeMap.set(node.id, {
        ...node,
        name: node.label || node.name,
        children: []
      });
    });

    // Link nodes to parents
    data.nodes.forEach(node => {
      const hierarchyNode = nodeMap.get(node.id);
      const parentId = node.parentId || 'root';
      const parent = nodeMap.get(parentId);

      if (parent) {
        parent.children.push(hierarchyNode);
      } else {
        // Fallback if parent not found: add to root
        root.children.push(hierarchyNode);
      }
    });

    return root;
  }

  // Fallback: Group nodes by levels for better tree structure (Original Logic)
  const nodesPerLevel = Math.ceil(Math.sqrt(data.nodes.length));
  const levels = Math.ceil(data.nodes.length / nodesPerLevel);

  for (let level = 0; level < levels; level++) {
    const levelNodes = data.nodes.slice(
      level * nodesPerLevel,
      Math.min((level + 1) * nodesPerLevel, data.nodes.length)
    );

    if (level === 0) {
      // First level - direct children of root
      root.children = levelNodes.map(node => ({
        ...node,
        name: node.label || node.name,
        children: []
      }));
    } else {
      // Find all nodes at the current bottom of the tree to attach new nodes to
      let potentialParents = root.children;
      while (potentialParents.length > 0 && potentialParents[0].children && potentialParents[0].children.length > 0 && potentialParents.length * 2 < levelNodes.length) {
         // This logic is tricky to match general case, reverting to simple level distribution which was:
         // Distribute to existing children of PREVIOUS processed level (which is problematic in the original code as 'root.children' was constant)
         // The original code actually only distributed to root.children (Gen 1), which makes Gen 3+ grandchild of Gen 1 but siblings of Gen 2?
         // Let's improve the fallback slightly or just stick to the original "visual" distribution.
         break;
      }

      // Original logic used root.children as parentLevel for ALL subsequent levels.
      // This means Level 2 attached to Level 0 children. Level 3 attached to Level 0 children.
      // This creates a flat tree (star topology from lvl 1).
      // Let's keep the user's original fallback as requested but wrap it in the else.

      const parentLevel = root.children;
      levelNodes.forEach((node, idx) => {
        const parentIdx = idx % parentLevel.length;
        if (!parentLevel[parentIdx].children) {
          parentLevel[parentIdx].children = [];
        }
        parentLevel[parentIdx].children.push({
          ...node,
          name: node.label || node.name
        });
      });
    }
  }

  return root;
};

// Draw root label and pot (AT BOTTOM)
const drawRootLabel = (treeData) => {
  // Draw pot/base at the bottom (at position 0,0 which is the root)
  const potWidth = 120;
  const potHeight = 60;
  const potY = -10;

  g.append('rect')
    .attr('x', -potWidth / 2)
    .attr('y', potY)
    .attr('width', potWidth)
    .attr('height', potHeight)
    .attr('rx', 8)
    .attr('fill', '#D7CCC8')
    .attr('stroke', '#8D6E63')
    .attr('stroke-width', 2);

  g.append('rect')
    .attr('x', -potWidth / 2 + 10)
    .attr('y', potY + 5)
    .attr('width', potWidth - 20)
    .attr('height', 12)
    .attr('rx', 3)
    .attr('fill', '#BCAAA4');

  // Root text in the pot
  g.append('text')
    .attr('x', 0)
    .attr('y', potY + 35)
    .attr('text-anchor', 'middle')
    .style('font-family', 'Cairo, sans-serif')
    .style('font-size', '16px')
    .style('font-weight', '700')
    .style('fill', '#4E342E')
    .text(props.treeData.root || 'الجذر');
};

// Draw tree trunk (GOING UP from bottom)
const drawTrunk = (treeData) => {
  const trunkWidth = 40;
  const trunkHeight = 100;

  g.append('rect')
    .attr('x', -trunkWidth / 2)
    .attr('y', -trunkHeight - 10)
    .attr('width', trunkWidth)
    .attr('height', trunkHeight)
    .attr('fill', 'url(#trunkGradient)')
    .attr('stroke', '#4E342E')
    .attr('stroke-width', 2)
    .attr('rx', 5)
    .style('opacity', 0)
    .transition()
    .duration(800)
    .style('opacity', 1);
};

// Draw branches (GOING UP)
const drawBranches = (treeData, offsetX, offsetY) => {
  const links = treeData.links();

  g.selectAll('.branch')
    .data(links)
    .enter()
    .append('path')
    .attr('class', 'branch')
    .attr('d', d => {
      // Shift X by offsetX to center
      // Shift Y by offsetY to sit on trunk
      // Invert Y (multiply by -1) to grow UP

      const sourceX = d.source.x - offsetX;
      const sourceY = -(d.source.y + offsetY);

      const targetX = d.target.x - offsetX;
      const targetY = -(d.target.y + offsetY);

      // Special case for connection to trunk (root node)
      // If source is root, start exactly at trunk top center
      const finalSourceX = d.source.depth === 0 ? 0 : sourceX;
      const finalSourceY = d.source.depth === 0 ? -(offsetY) : sourceY;

      return createBranchPath(
        { x: finalSourceX, y: finalSourceY },
        { x: targetX, y: targetY }
      );
    })
    .attr('fill', 'none')
    .attr('stroke', '#6D4C41')
    .attr('stroke-width', d => Math.max(8 - d.target.depth * 1.5, 2))
    .attr('stroke-linecap', 'round')
    .style('opacity', 0)
    .transition()
    .duration(1000)
    .delay((d, i) => i * 50)
    .style('opacity', 1);
};

// Draw leaves (nodes) - AT TOP
const drawLeaves = (treeData, offsetX, offsetY) => {
  const nodes = treeData.descendants().filter(d => d.depth > 0);

  // Create node groups
  const nodeGroups = g.selectAll('.node')
    .data(nodes)
    .enter()
    .append('g')
    .attr('class', 'node')
    // Center X and lift Y
    .attr('transform', d => `translate(${d.x - offsetX}, ${-(d.y + offsetY)})`)
    .style('cursor', 'pointer')
    .style('opacity', 0)
    .on('click', handleNodeClick)
    .on('mouseenter', handleNodeHover)
    .on('mouseleave', handleNodeLeave);

  // Add leaf shapes
  nodeGroups.append('path')
    .attr('class', 'leaf')
    .attr('d', createLeafPath(props.nodeSize))
    .attr('fill', (d, i) => {
      const gradients = ['url(#leafGradient1)', 'url(#leafGradient2)', 'url(#leafGradient3)'];
      return gradients[i % gradients.length];
    })
    .attr('stroke', d => d.data.highlighted ? '#FFD700' : '#689F38')
    .attr('stroke-width', d => d.data.highlighted ? 3 : 1.5)
    .attr('filter', 'url(#leafShadow)')
    .style('transition', 'all 0.3s ease');

  // Add text labels
  nodeGroups.append('text')
    .attr('class', 'leaf-label')
    .attr('text-anchor', 'middle')
    .attr('dy', '0.35em')
    .style('font-family', 'Cairo, sans-serif')
    .style('font-size', '14px')
    .style('font-weight', '600')
    .style('fill', '#1B5E20')
    .style('pointer-events', 'none')
    .style('text-shadow', '0 1px 2px rgba(255,255,255,0.8)')
    .text(d => d.data.label || d.data.name);

  // Animate nodes
  nodeGroups
    .transition()
    .duration(800)
    .delay((d, i) => 1000 + i * 80)
    .style('opacity', 1);

  // Add hover effects
  nodeGroups.selectAll('.leaf')
    .on('mouseenter', function() {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('transform', 'scale(1.1)')
        .attr('filter', 'url(#glowEffect)');
    })
    .on('mouseleave', function() {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('transform', 'scale(1)')
        .attr('filter', 'url(#leafShadow)');
    });
};

// Event handlers
const handleNodeClick = (event, d) => {
  selectedNode.value = d;
  emit('node-click', d);
};

const handleNodeHover = (event, d) => {
  const [x, y] = d3.pointer(event, svgContainer.value);

  tooltip.value = {
    show: true,
    x: x + 10,
    y: y - 10,
    data: d.data
  };

  emit('node-hover', { node: d, isHovering: true });
};

const handleNodeLeave = (event, d) => {
  tooltip.value.show = false;
  emit('node-hover', { node: d, isHovering: false });
};

// Lifecycle
onMounted(() => {
  nextTick(() => {
    drawTree();
  });
});

// Watch for data changes
watch(() => props.treeData, () => {
  nextTick(() => {
    drawTree();
  });
}, { deep: true });
</script>

<style scoped>
.d3-tree-container {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(to bottom, #FFF8E1 0%, #FFECB3 50%, #FFE082 100%);
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  position: relative;
  overflow: hidden;
}

.tree-svg {
  max-width: 100%;
  height: auto;
}

/* Tooltip */
.tree-tooltip {
  position: absolute;
  background: rgba(255, 255, 255, 0.98);
  border: 2px solid #8BC34A;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  pointer-events: none;
  z-index: 1000;
  min-width: 150px;
  animation: fadeIn 0.2s ease;
  font-family: 'Cairo', sans-serif;
}

.tree-tooltip h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 700;
  color: #2E7D32;
}

.tree-tooltip p {
  margin: 4px 0;
  font-size: 13px;
  color: #424242;
}

.tree-tooltip .value {
  font-weight: 600;
  color: #1B5E20;
}

/* Details Panel */
.details-panel {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: white;
  border-radius: 24px 24px 0 0;
  padding: 32px;
  box-shadow: 0 -8px 32px rgba(0, 0, 0, 0.2);
  max-height: 50vh;
  overflow-y: auto;
  z-index: 1000;
  font-family: 'Cairo', sans-serif;
}

.close-btn {
  position: absolute;
  top: 16px;
  left: 16px;
  background: #f5f5f5;
  border: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #e0e0e0;
  transform: rotate(90deg);
}

.details-panel h2 {
  margin: 0 0 24px 0;
  color: #2E7D32;
  font-size: 28px;
  font-weight: 700;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.detail-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  background: linear-gradient(135deg, #f5f5f5 0%, #e8f5e9 100%);
  border-radius: 12px;
  border-right: 4px solid #8BC34A;
}

.detail-card .label {
  font-weight: 700;
  color: #424242;
  font-size: 14px;
}

.detail-card .value {
  color: #2E7D32;
  font-size: 16px;
  font-weight: 600;
}

/* Transitions */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .details-panel {
    padding: 24px 16px;
  }

  .details-grid {
    grid-template-columns: 1fr;
  }
}
</style>
