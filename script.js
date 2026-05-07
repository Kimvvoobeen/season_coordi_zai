// Firebase Configuration (Replace with your config)
const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

// Global State
let currentUser = null;
let outfitData = null;
let likedItems = new Set(JSON.parse(localStorage.getItem('likedItems') || '[]'));

// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initModals();
  loadOutfitData();
});

// Auth Functions
function initAuth() {
  auth.onAuthStateChanged(user => {
    currentUser = user;
    updateAuthUI();
    
    // Check protected routes
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if ((currentPage === 'subpage_1.html' || currentPage === 'subpage_2.html') && !user) {
      alert('로그인이 필요한 페이지입니다.');
      window.location.href = 'index.html';
    }
  });
}

function updateAuthUI() {
  const authButtons = document.querySelectorAll('.auth-buttons');
  
  authButtons.forEach(container => {
    if (currentUser) {
      container.innerHTML = `
        <button class="btn-auth" onclick="goToMyPage()">마이페이지</button>
        <button class="btn-auth" onclick="logout()">로그아웃</button>
      `;
    } else {
      container.innerHTML = `
        <button class="btn-auth" onclick="showModal('login-modal')">로그인</button>
        <button class="btn-auth" onclick="showModal('signup-modal')">회원가입</button>
      `;
    }
  });
}

async function signUp(e) {
  e.preventDefault();
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;
  
  try {
    await auth.createUserWithEmailAndPassword(email, password);
    showToast('회원가입이 완료되었습니다!');
    hideModal('signup-modal');
  } catch (error) {
    alert(error.message);
  }
}

async function login(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  try {
    await auth.signInWithEmailAndPassword(email, password);
    showToast('환영합니다!');
    hideModal('login-modal');
  } catch (error) {
    alert(error.message);
  }
}

async function logout() {
  try {
    await auth.signOut();
    showToast('로그아웃 되었습니다.');
    if (window.location.pathname.includes('subpage')) {
      window.location.href = 'index.html';
    }
  } catch (error) {
    console.error(error);
  }
}

function goToMyPage() {
  showToast('마이페이지 기능은 곧 제공됩니다.');
}

// Modal Functions
function initModals() {
  // Close modal on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        hideModal(overlay.id);
      }
    });
  });
}

function showModal(modalId) {
  document.getElementById(modalId).classList.add('show');
}

function hideModal(modalId) {
  document.getElementById(modalId).classList.remove('show');
}

// Data Loading
async function loadOutfitData() {
  try {
    const response = await fetch('outfit.json');
    outfitData = await response.json();
    
    // Render based on current page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    if (currentPage === 'index.html' || currentPage === '') {
      renderFeaturedOutfits();
    } else if (currentPage === 'subpage_1.html') {
      renderOutfitList();
      initFilters();
    } else if (currentPage === 'subpage_2.html') {
      renderDetailPage();
    }
  } catch (error) {
    console.error('Error loading outfit data:', error);
  }
}

// Main Page Functions
function renderFeaturedOutfits() {
  const grid = document.getElementById('featured-grid');
  if (!grid || !outfitData) return;
  
  grid.innerHTML = outfitData.featured.map(item => `
    <div class="outfit-card" onclick="goToDetail(${item.id})">
      <div class="card-image">
        <img src="${item.image}" alt="${item.title}">
        <span class="card-badge">${item.category}</span>
        <button class="card-like ${likedItems.has(item.id) ? 'liked' : ''}" 
                onclick="event.stopPropagation(); toggleLike(${item.id}, this)">
          ${likedItems.has(item.id) ? '♥' : '♡'}
        </button>
      </div>
      <div class="card-info">
        <h3 class="card-title">${item.title}</h3>
        <div class="card-tags">
          ${item.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
        </div>
      </div>
    </div>
  `).join('');
}

function goToDetail(id) {
  // Find matching outfit from full list
  const outfit = outfitData?.outfits.find(o => o.id === id) || 
                 outfitData?.featured.find(f => f.id === id);
  if (outfit) {
    // For demo, redirect to subpage_2 with first outfit if no match
    window.location.href = `subpage_2.html?id=${id}`;
  }
}

// Weather Selection
function selectWeather(element, type) {
  document.querySelectorAll('.weather-card').forEach(card => card.classList.remove('active'));
  element.classList.add('active');
  
  // Navigate to filtered page
  setTimeout(() => {
    window.location.href = `subpage_1.html?temp=${type}`;
  }, 300);
}

// Like Functions
function toggleLike(id, btn) {
  if (likedItems.has(id)) {
    likedItems.delete(id);
    btn.classList.remove('liked');
    btn.innerHTML = '♡';
  } else {
    likedItems.add(id);
    btn.classList.add('liked');
    btn.innerHTML = '♥';
    showToast('찜 목록에 추가되었습니다.');
  }
  localStorage.setItem('likedItems', JSON.stringify([...likedItems]));
}

// Subpage 1 Functions
let currentFilters = {
  temp: '15-20',
  style: '전체',
  occasion: '전체'
};

function initFilters() {
  // Get URL params
  const params = new URLSearchParams(window.location.search);
  const tempParam = params.get('temp');
  
  if (tempParam) {
    currentFilters.temp = tempParam;
    updateFilterButtons();
  }
  
  // Add event listeners
  document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const filterType = btn.dataset.filter;
      const value = btn.dataset.value;
      
      currentFilters[filterType] = value;
      
      // Update active state
      document.querySelectorAll(`.filter-btn[data-filter="${filterType}"]`).forEach(b => {
        b.classList.remove('active');
      });
      btn.classList.add('active');
      
      renderOutfitList();
    });
  });
}

function updateFilterButtons() {
  document.querySelectorAll('.filter-btn[data-filter="temp"]').forEach(btn => {
    if (btn.dataset.value === currentFilters.temp) {
      btn.classList.add('active');
    }
  });
}

function renderOutfitList() {
  const grid = document.getElementById('outfits-grid');
  const countEl = document.getElementById('results-count');
  
  if (!grid || !outfitData) return;
  
  let filtered = [...outfitData.outfits];
  
  // Apply filters (demo - in real app would parse properly)
  if (currentFilters.style !== '전체') {
    filtered = filtered.filter(item => item.style === currentFilters.style);
  }
  if (currentFilters.occasion !== '전체') {
    filtered = filtered.filter(item => item.occasion === currentFilters.occasion);
  }
  
  countEl.textContent = `총 ${filtered.length}개의 코디`;
  
  grid.innerHTML = filtered.map(item => `
    <div class="outfit-card" onclick="window.location.href='subpage_2.html?id=${item.id}'">
      <div class="card-image">
        <img src="${item.image}" alt="${item.title}">
        <span class="card-badge">${item.category}</span>
        <button class="card-like ${likedItems.has(item.id) ? 'liked' : ''}" 
                onclick="event.stopPropagation(); toggleLike(${item.id}, this)">
          ${likedItems.has(item.id) ? '♥' : '♡'}
        </button>
      </div>
      <div class="card-info">
        <h3 class="card-title">${item.title}</h3>
        <p style="font-size: 13px; color: #888; margin-bottom: 8px;">${item.description}</p>
        <div class="card-tags">
          ${item.tags.slice(0, 2).map(tag => `<span class="tag">${tag}</span>`).join('')}
        </div>
        <p style="font-size: 13px; color: #666; margin-top: 8px;">${item.temperature}</p>
      </div>
    </div>
  `).join('');
}

function refreshResults() {
  showToast('결과를 새로고침합니다.');
  renderOutfitList();
}

// Subpage 2 Functions
function renderDetailPage() {
  const params = new URLSearchParams(window.location.search);
  const id = parseInt(params.get('id')) || 101;
  
  const outfit = outfitData?.outfits.find(o => o.id === id) || outfitData?.outfits[0];
  if (!outfit) return;
  
  // Update page title
  document.title = `${outfit.title} - SEASON COORDI`;
  
  // Render gallery
  const galleryMain = document.querySelector('.gallery-main img');
  if (galleryMain) galleryMain.src = outfit.image;
  
  // Render thumbnails
  const thumbsContainer = document.querySelector('.gallery-thumbs');
  if (thumbsContainer) {
    const thumbs = [outfit.image, ...Array(3).fill(outfit.thumbnail)];
    thumbsContainer.innerHTML = thumbs.map((src, i) => `
      <div class="thumb-item ${i === 0 ? 'active' : ''}" onclick="changeImage(this, '${src}')">
        <img src="${src}" alt="">
      </div>
    `).join('');
  }
  
  // Render info
  const titleEl = document.querySelector('.detail-title');
  if (titleEl) titleEl.textContent = outfit.title;
  
  const descEl = document.querySelector('.detail-desc');
  if (descEl) descEl.textContent = outfit.description;
  
  // Badges
  const badgesEl = document.querySelector('.detail-badges');
  if (badgesEl) {
    badgesEl.innerHTML = `
      <span class="badge">${outfit.category}</span>
      <span class="badge">${outfit.style}</span>
    `;
  }
  
  // Meta info
  const tempEl = document.querySelector('.meta-value.temp');
  if (tempEl) tempEl.textContent = outfit.temperature;
  
  const seasonEl = document.querySelector('.meta-value.season');
  if (seasonEl) seasonEl.textContent = outfit.season;
  
  // Tags
  const tagsEl = document.querySelector('.tags-list');
  if (tagsEl) {
    tagsEl.innerHTML = outfit.tags.map(tag => `<span class="tag-pill">${tag}</span>`).join('');
  }
  
  // Tip
  const tipEl = document.querySelector('.tip-content');
  if (tipEl) tipEl.textContent = outfit.tip;
  
  // Components
  renderComponents(outfit.components);
  
  // Related outfits
  renderRelatedOutfits(outfit.id);
}

function changeImage(thumb, src) {
  document.querySelectorAll('.thumb-item').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
  document.querySelector('.gallery-main img').src = src;
}

function renderComponents(components) {
  const grid = document.querySelector('.components-grid');
  if (!grid) return;
  
  const componentImages = {
    'OUTER': '🧥',
    'TOP': '👕',
    'BOTTOM': '👖',
    'SHOES': '👟',
    'BAG': '👜'
  };
  
  grid.innerHTML = components.map(comp => `
    <div class="component-card">
      <div class="component-img">
        <span style="font-size: 48px;">${componentImages[comp.type] || '📦'}</span>
      </div>
      <div class="component-type">${comp.type}</div>
      <div class="component-name">${comp.name}</div>
      <div class="component-color">
        <span class="color-dot" style="background: ${getColorCode(comp.color)}"></span>
        ${comp.color}
      </div>
    </div>
  `).join('');
}

function getColorCode(colorName) {
  const colors = {
    '라이트 그레이': '#d4d4d4',
    '블랙': '#1a1a1a',
    '차콜': '#36454f',
    '화이트': '#ffffff',
    '베이지': '#f5f5dc',
    '브라운': '#964b00',
    '네이비': '#000080',
    '그레이': '#808080'
  };
  return colors[colorName] || '#ccc';
}

function renderRelatedOutfits(currentId) {
  const relatedGrid = document.getElementById('related-outfits');
  const similarGrid = document.getElementById('similar-outfits');
  
  if (!outfitData) return;
  
  const others = outfitData.outfits.filter(o => o.id !== currentId);
  const related = others.slice(0, 3);
  const similar = others.slice(3, 6);
  
  if (relatedGrid) {
    relatedGrid.innerHTML = related.map(item => `
      <div class="related-card" onclick="window.location.href='subpage_2.html?id=${item.id}'">
        <div class="related-img">
          <img src="${item.image}" alt="${item.title}">
        </div>
        <div class="related-info">
          <h4 class="related-title">${item.title}</h4>
          <p class="related-temp">${item.temperature}</p>
        </div>
      </div>
    `).join('');
  }
  
  if (similarGrid) {
    similarGrid.innerHTML = similar.map(item => `
      <div class="related-card" onclick="window.location.href='subpage_2.html?id=${item.id}'">
        <div class="related-img">
          <img src="${item.image}" alt="${item.title}">
        </div>
        <div class="related-info">
          <h4 class="related-title">${item.title}</h4>
          <p class="related-temp">${item.temperature}</p>
        </div>
      </div>
    `).join('');
  }
}

function goBackToList() {
  window.history.back();
}

// Toast Notification
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  
  toast.textContent = message;
  toast.classList.add('show');
  
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}