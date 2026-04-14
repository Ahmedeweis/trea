<template>
  <div class="home-view">
    <div class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">مرحباً بك في تطبيق الشجرة التفاعلية</h1>
        <p class="hero-subtitle">استكشف البيانات بطريقة مرئية جميلة وتفاعلية</p>

        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon">🌳</div>
            <h3>تصميم جميل</h3>
            <p>شجرة تفاعلية مع أوراق وفروع مصممة بعناية</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">📊</div>
            <h3>بيانات ديناميكية</h3>
            <p>تحميل البيانات من API وعرضها بشكل تلقائي</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">✨</div>
            <h3>تفاعلية</h3>
            <p>انقر على الأوراق لعرض التفاصيل والمعلومات</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">🎨</div>
            <h3>رسوم متحركة</h3>
            <p>تأثيرات بصرية سلسة وجذابة</p>
          </div>
        </div>

        <router-link to="/tree" class="cta-button">
          <span>استكشف الشجرة</span>
          <span class="arrow">←</span>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
// No script logic needed for static layout yet
</script>

<style scoped>
.home-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: 'Cairo', 'Segoe UI', Tahoma, sans-serif;
  direction: rtl;
}

.hero-section {
  max-width: 1200px;
  width: 100%;
}

.hero-content {
  text-align: center;
  color: white;
}

.hero-title {
  font-size: 56px;
  font-weight: 800;
  margin: 0 0 20px 0;
  text-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  background: linear-gradient(to right, #fff, #f0f0f0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: fadeInDown 0.8s ease;
}

.hero-subtitle {
  font-size: 24px;
  margin: 0 0 60px 0;
  opacity: 0.95;
  font-weight: 400;
  animation: fadeInUp 0.8s ease 0.2s backwards;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
  margin-bottom: 60px;
  animation: fadeInUp 0.8s ease 0.4s backwards;
}

.feature-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  padding: 32px 24px;
  transition: all 0.3s ease;
}

.feature-card:hover {
  transform: translateY(-8px);
  background: rgba(255, 255, 255, 0.15);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
}

.feature-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.feature-card h3 {
  font-size: 22px;
  font-weight: 700;
  margin: 0 0 12px 0;
}

.feature-card p {
  font-size: 16px;
  margin: 0;
  opacity: 0.9;
  line-height: 1.6;
}

.cta-button {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: white;
  color: #667eea;
  padding: 18px 48px;
  border-radius: 50px;
  font-size: 20px;
  font-weight: 700;
  text-decoration: none;
  transition: all 0.3s ease;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  animation: fadeInUp 0.8s ease 0.6s backwards;
}

.cta-button:hover {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
}

.arrow {
  font-size: 24px;
  transition: transform 0.3s ease;
}

.cta-button:hover .arrow {
  transform: translateX(-4px);
}

/* Animations */
@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .hero-title {
    font-size: 36px;
  }

  .hero-subtitle {
    font-size: 18px;
    margin-bottom: 40px;
  }

  .features-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .cta-button {
    padding: 14px 36px;
    font-size: 18px;
  }
}
</style>