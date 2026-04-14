<template>
  <div class="tree-view">
    <!-- Header -->
    <header class="tree-header">
      <h1>{{ pageTitle }}</h1>
      <p class="subtitle">{{ pageSubtitle }}</p>
    </header>

    <!-- Loading state -->
    <div v-if="loading" class="loading-container">
      <div class="loader"></div>
      <p>جاري تحميل البيانات...</p>
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="error-container">
      <div class="error-icon">⚠️</div>
      <h3>حدث خطأ</h3>
      <p>{{ error }}</p>
      <button @click="loadTreeData" class="retry-btn">إعادة المحاولة</button>
    </div>

    <!-- Tree Component (Canvas Powered) -->
    <div v-else class="tree-wrapper">
      <CanvasTreeComponent
        :tree-data="treeData"
        :width="1200"
        :height="800"
        :node-size="70"
        @node-click="handleLeafClick"
        @node-hover="handleLeafHover"
      />
    </div>

    <!-- Statistics Panel -->
    <div v-if="!loading && !error" class="stats-panel">
      <div class="stat-card">
        <div class="stat-icon">🌿</div>
        <div class="stat-content">
          <div class="stat-value">{{ treeData.nodes?.length || 0 }}</div>
          <div class="stat-label">إجمالي العناصر</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">🌳</div>
        <div class="stat-content">
          <div class="stat-value">{{ treeData.root || 'الجذر' }}</div>
          <div class="stat-label">العنصر الرئيسي</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import CanvasTreeComponent from '../components/CanvasTreeComponent.vue';
import { fetchTreeData } from '../services/treeService';

// Reactive state
const loading = ref(true);
const error = ref(null);
const treeData = ref({
  root: 'الجذر الرئيسي',
  nodes: []
});
const selectedLeaf = ref(null);
const pageTitle = ref('شجرة البيانات التفاعلية');
const pageSubtitle = ref('استكشف البيانات بطريقة مرئية وتفاعلية');

// Methods
const loadTreeData = async () => {
  loading.value = true;
  error.value = null;

  try {
    const data = await fetchTreeData();
    treeData.value = data;
  } catch (err) {
    error.value = err.message || 'فشل تحميل البيانات';
    console.error('Error loading tree data:', err);
  } finally {
    loading.value = false;
  }
};

const handleLeafClick = (node) => {
  selectedLeaf.value = node;
  console.log('Node clicked:', node);
};

const handleLeafHover = ({ node, isHovering }) => {
  if (isHovering) {
    console.log('Hovering over:', node.data.label);
  }
};

// Lifecycle
onMounted(() => {
  loadTreeData();
});
</script>

<style scoped>
.tree-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 40px 20px;
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  direction: rtl;
}

/* Header */
.tree-header {
  text-align: center;
  margin-bottom: 40px;
  color: white;
}

.tree-header h1 {
  font-size: 48px;
  font-weight: 800;
  margin: 0 0 12px 0;
  text-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  background: linear-gradient(to right, #fff, #f0f0f0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  font-size: 18px;
  opacity: 0.95;
  margin: 0;
  font-weight: 400;
}

/* Loading */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  color: white;
}

.loader {
  width: 60px;
  height: 60px;
  border: 5px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Error */
.error-container {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 40px;
  text-align: center;
  max-width: 500px;
  margin: 0 auto;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.error-icon {
  font-size: 64px;
  margin-bottom: 16px;
}

.error-container h3 {
  color: #d32f2f;
  margin: 0 0 12px 0;
  font-size: 24px;
}

.error-container p {
  color: #666;
  margin: 0 0 24px 0;
  font-size: 16px;
}

.retry-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 32px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
}

.retry-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
}

/* Tree Wrapper */
.tree-wrapper {
  max-width: 1400px;
  margin: 0 auto;
  animation: fadeIn 0.6s ease;
}

/* Stats Panel */
.stats-panel {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-top: 40px;
  flex-wrap: wrap;
}

.stat-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 24px 32px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s, box-shadow 0.3s;
  min-width: 250px;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.stat-icon {
  font-size: 48px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 800;
  color: #2E7D32;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: #666;
  font-weight: 500;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .tree-header h1 {
    font-size: 32px;
  }

  .subtitle {
    font-size: 16px;
  }

  .stat-card {
    min-width: 100%;
  }
}
</style>
