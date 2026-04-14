 ..<template>
  <div class="tree-container" dir="rtl">
    <!-- Tree SVG -->
    <svg
      :width="svgWidth"
      :height="svgHeight"
      class="tree-svg"
      ref="treeSvg"
    >
      <!-- Background gradient -->
      <defs>
        <linearGradient id="trunkGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:#5D4037;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#3E2723;stop-opacity:1" />
        </linearGradient>

        <linearGradient id="leafGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#8BC34A;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#7CB342;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#689F38;stop-opacity:1" />
        </linearGradient>

        <!-- Leaf shadow filter -->
        <filter id="leafShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3"/>
          <feOffset dx="2" dy="2" result="offsetblur"/>
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.3"/>
          </feComponentTransfer>
          <feMerge>
            <feMergeNode/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <!-- Tree Trunk -->
      <path
        :d="trunkPath"
        fill="url(#trunkGradient)"
        stroke="#3E2723"
        stroke-width="2"
        class="tree-trunk"
      />

      <!-- Branches -->
      <g v-for="(branch, index) in branches" :key="'branch-' + index">
        <path
          :d="branch.path"
          :stroke="branch.color || '#5D4037'"
          :stroke-width="branch.width || 4"
          fill="none"
          stroke-linecap="round"
          class="tree-branch"
          :style="{ animationDelay: `${index * 0.1}s` }"
        />
      </g>

      <!-- Leaves with text -->
      <g v-for="(leaf, index) in leaves" :key="'leaf-' + index">
        <!-- Leaf shape -->
        <path
          :d="getLeafPath(leaf.x, leaf.y, leaf.size || 60)"
          fill="url(#leafGradient)"
          :stroke="leaf.highlighted ? '#FFD700' : '#689F38'"
          :stroke-width="leaf.highlighted ? 3 : 1.5"
          filter="url(#leafShadow)"
          class="tree-leaf"
          :class="{ 'leaf-highlighted': leaf.highlighted }"
          :style="{ animationDelay: `${index * 0.05}s` }"
          @click="onLeafClick(leaf)"
          @mouseenter="onLeafHover(leaf, true)"
          @mouseleave="onLeafHover(leaf, false)"
        />

        <!-- Text on leaf -->
        <text
          :x="leaf.x"
          :y="leaf.y + 5"
          text-anchor="middle"
          class="leaf-text"
          :class="{ 'leaf-text-highlighted': leaf.highlighted }"
          @click="onLeafClick(leaf)"
          @mouseenter="onLeafHover(leaf, true)"
          @mouseleave="onLeafHover(leaf, false)"
        >
          {{ leaf.label }}
        </text>
      </g>

      <!-- Tree base/pot -->
      <g class="tree-pot">
        <rect
          :x="svgWidth / 2 - 60"
          :y="svgHeight - 80"
          width="120"
          height="60"
          rx="5"
          fill="#D7CCC8"
          stroke="#8D6E63"
          stroke-width="2"
        />
        <rect
          :x="svgWidth / 2 - 50"
          :y="svgHeight - 75"
          width="100"
          height="10"
          fill="#BCAAA4"
        />
        <!-- Root label -->
        <text
          :x="svgWidth / 2"
          :y="svgHeight - 40"
          text-anchor="middle"
          class="root-text"
        >
          {{ rootLabel }}
        </text>
      </g>
    </svg>

    <!-- Tooltip for leaf details -->
    <div
      v-if="hoveredLeaf"
      class="leaf-tooltip"
      :style="tooltipStyle"
    >
      <div class="tooltip-content">
        <h3>{{ hoveredLeaf.label }}</h3>
        <p v-if="hoveredLeaf.description">{{ hoveredLeaf.description }}</p>
        <p v-if="hoveredLeaf.value" class="tooltip-value">{{ hoveredLeaf.value }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';

const props = defineProps({
  treeData: {
    type: Object,
    required: true,
    default: () => ({
      root: 'الجذر',
      nodes: []
    })
  },
  width: {
    type: Number,
    default: 1200
  },
  height: {
    type: Number,
    default: 800
  }
});

const emit = defineEmits(['leaf-click', 'leaf-hover']);

// Reactive data
const svgWidth = ref(props.width);
const svgHeight = ref(props.height);
const treeSvg = ref(null);
const hoveredLeaf = ref(null);
const tooltipStyle = ref({});

// Computed properties
const rootLabel = computed(() => props.treeData.root || 'الجذر');

const trunkPath = computed(() => {
  const centerX = svgWidth.value / 2;
  const baseY = svgHeight.value - 80;
  const topY = svgHeight.value - 400;

  return `
    M ${centerX - 30} ${baseY}
    Q ${centerX - 35} ${baseY - 100}, ${centerX - 25} ${baseY - 200}
    Q ${centerX - 20} ${baseY - 300}, ${centerX - 15} ${topY}
    L ${centerX + 15} ${topY}
    Q ${centerX + 20} ${baseY - 300}, ${centerX + 25} ${baseY - 200}
    Q ${centerX + 35} ${baseY - 100}, ${centerX + 30} ${baseY}
    Z
  `;
});

// Generate branches and leaves from tree data
const branches = computed(() => {
  const branchList = [];
  const centerX = svgWidth.value / 2;
  const baseY = svgHeight.value - 80;

  if (!props.treeData.nodes || props.treeData.nodes.length === 0) {
    return branchList;
  }

  const nodes = props.treeData.nodes;
  const levels = Math.ceil(Math.sqrt(nodes.length));
  const nodesPerLevel = Math.ceil(nodes.length / levels);

  nodes.forEach((node, index) => {
    const level = Math.floor(index / nodesPerLevel);
    const posInLevel = index % nodesPerLevel;
    const totalInLevel = Math.min(nodesPerLevel, nodes.length - level * nodesPerLevel);

    // Calculate branch position
    const startY = baseY - 200 - (level * 120);
    const endY = startY - 80;

    const spread = 400 + (level * 50);
    const startX = centerX + ((posInLevel - totalInLevel / 2) * (spread / totalInLevel));
    const endX = centerX + ((posInLevel - totalInLevel / 2) * ((spread + 100) / totalInLevel));

    // Create curved branch
    const controlX = (startX + endX) / 2;
    const controlY = (startY + endY) / 2 - 30;

    branchList.push({
      path: `M ${centerX} ${startY} Q ${controlX} ${controlY}, ${endX} ${endY}`,
      width: 6 - level,
      color: '#5D4037'
    });
  });

  return branchList;
});

const leaves = computed(() => {
  const leafList = [];
  const centerX = svgWidth.value / 2;
  const baseY = svgHeight.value - 80;

  if (!props.treeData.nodes || props.treeData.nodes.length === 0) {
    return leafList;
  }

  const nodes = props.treeData.nodes;
  const levels = Math.ceil(Math.sqrt(nodes.length));
  const nodesPerLevel = Math.ceil(nodes.length / levels);

  nodes.forEach((node, index) => {
    const level = Math.floor(index / nodesPerLevel);
    const posInLevel = index % nodesPerLevel;
    const totalInLevel = Math.min(nodesPerLevel, nodes.length - level * nodesPerLevel);

    const y = baseY - 280 - (level * 120);
    const spread = 400 + (level * 50);
    const x = centerX + ((posInLevel - totalInLevel / 2) * ((spread + 100) / totalInLevel));

    leafList.push({
      x,
      y,
      size: 65,
      label: node.label || node.name || 'عنصر',
      description: node.description,
      value: node.value,
      id: node.id,
      highlighted: node.highlighted || false,
      data: node
    });
  });

  return leafList;
});

// Methods
const getLeafPath = (x, y, size) => {
  const width = size;
  const height = size * 0.8;

  // Create a realistic leaf shape
  return `
    M ${x} ${y - height / 2}
    Q ${x + width / 2} ${y - height / 4}, ${x + width / 2.5} ${y}
    Q ${x + width / 2} ${y + height / 4}, ${x} ${y + height / 2}
    Q ${x - width / 2} ${y + height / 4}, ${x - width / 2.5} ${y}
    Q ${x - width / 2} ${y - height / 4}, ${x} ${y - height / 2}
    Z
  `;
};

const onLeafClick = (leaf) => {
  emit('leaf-click', leaf);
};

const onLeafHover = (leaf, isHovering) => {
  if (isHovering) {
    hoveredLeaf.value = leaf;
    updateTooltipPosition(leaf);
  } else {
    hoveredLeaf.value = null;
  }
  emit('leaf-hover', { leaf, isHovering });
};

const updateTooltipPosition = (leaf) => {
  tooltipStyle.value = {
    left: `${leaf.x}px`,
    top: `${leaf.y - 100}px`,
    transform: 'translateX(-50%)'
  };
};

// Lifecycle
onMounted(() => {
  // Responsive sizing
  const updateSize = () => {
    if (treeSvg.value && treeSvg.value.parentElement) {
      const container = treeSvg.value.parentElement;
      svgWidth.value = Math.min(props.width, container.clientWidth);
    }
  };

  updateSize();
  window.addEventListener('resize', updateSize);
});
</script>

<style scoped>
.tree-container {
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

/* Tree animations */
.tree-trunk {
  animation: growTrunk 1.5s ease-out;
}

.tree-branch {
  animation: growBranch 1s ease-out backwards;
}

.tree-leaf {
  cursor: pointer;
  transition: all 0.3s ease;
  animation: growLeaf 0.8s ease-out backwards;
}

.tree-leaf:hover {
  filter: url(#leafShadow) brightness(1.1);
  transform: scale(1.05);
}

.leaf-highlighted {
  filter: url(#leafShadow) brightness(1.15) drop-shadow(0 0 8px #FFD700);
  animation: pulse 2s ease-in-out infinite;
}

/* Text styles */
.leaf-text {
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  font-size: 14px;
  font-weight: 600;
  fill: #1B5E20;
  pointer-events: none;
  text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
}

.leaf-text-highlighted {
  fill: #F57F17;
  font-weight: 700;
}

.root-text {
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  font-size: 16px;
  font-weight: 700;
  fill: #4E342E;
}

/* Tooltip */
.leaf-tooltip {
  position: absolute;
  background: rgba(255, 255, 255, 0.98);
  border: 2px solid #8BC34A;
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
  pointer-events: none;
  z-index: 1000;
  min-width: 150px;
  animation: fadeIn 0.3s ease;
}

.tooltip-content h3 {
  margin: 0 0 8px 0;
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #2E7D32;
}

.tooltip-content p {
  margin: 4px 0;
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  font-size: 13px;
  color: #424242;
}

.tooltip-value {
  font-weight: 600;
  color: #1B5E20;
}

/* Animations */
@keyframes growTrunk {
  from {
    opacity: 0;
    transform: scaleY(0);
    transform-origin: bottom;
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}

@keyframes growBranch {
  from {
    opacity: 0;
    stroke-dasharray: 1000;
    stroke-dashoffset: 1000;
  }
  to {
    opacity: 1;
    stroke-dashoffset: 0;
  }
}

@keyframes growLeaf {
  from {
    opacity: 0;
    transform: scale(0);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .tree-container {
    padding: 10px;
  }

  .leaf-text {
    font-size: 12px;
  }

  .root-text {
    font-size: 14px;
  }
}
</style>
