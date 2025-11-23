// API Configuration
const API_URL = '/api';


// State Management
let currentUser = null;
let token = localStorage.getItem('token');
let initiatives = [];
let posts = [];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initializeAuth();
    initializeNavigation();
    initializeModals();
    initializeForms();
    loadStats();
    
    if (token) {
        loadUserData();
    }
});

// ==================== Authentication ====================

function initializeAuth() {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const heroJoinBtn = document.getElementById('heroJoinBtn');

    loginBtn.addEventListener('click', () => openModal('loginModal'));
    registerBtn.addEventListener('click', () => openModal('registerModal'));
    heroJoinBtn.addEventListener('click', () => {
        if (token) {
            navigateToPage('explore');
        } else {
            openModal('registerModal');
        }
    });
    
    logoutBtn.addEventListener('click', logout);
}

async function loadUserData() {
    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            currentUser = await response.json();
            updateUIForLoggedInUser();
        } else {
            logout();
        }
    } catch (error) {
        console.error('Error loading user data:', error);
        logout();
    }
}

function updateUIForLoggedInUser() {
    document.getElementById('loginBtn').classList.add('hidden');
    document.getElementById('registerBtn').classList.add('hidden');
    document.getElementById('logoutBtn').classList.remove('hidden');
    document.getElementById('userName').classList.remove('hidden');
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('dashboardLink').classList.remove('hidden');

    // Update dashboard
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('userInitial').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('joinedDate').textContent = new Date(currentUser.joinedDate).toLocaleDateString();
    document.getElementById('userInitiatives').textContent = currentUser.initiativesCount;
    document.getElementById('userImpactPoints').textContent = currentUser.impactPoints;
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    
    document.getElementById('loginBtn').classList.remove('hidden');
    document.getElementById('registerBtn').classList.remove('hidden');
    document.getElementById('logoutBtn').classList.add('hidden');
    document.getElementById('userName').classList.add('hidden');
    document.getElementById('dashboardLink').classList.add('hidden');
    
    navigateToPage('home');
    showToast('Logged out successfully', 'success');
}

// ==================== Navigation ====================

function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const hamburger = document.getElementById('hamburger');
    const navLinksContainer = document.getElementById('navLinks');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            navigateToPage(page);
            navLinksContainer.classList.remove('active');
        });
    });

    hamburger.addEventListener('click', () => {
        navLinksContainer.classList.toggle('active');
    });

    // Handle explore buttons
    document.querySelectorAll('[data-page="explore"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            navigateToPage('explore');
        });
    });
}

function navigateToPage(pageName) {
    // Update active page
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageName).classList.add('active');

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-page') === pageName) {
            link.classList.add('active');
        }
    });

    // Load page-specific data
    if (pageName === 'explore') {
        loadInitiatives();
    } else if (pageName === 'forum') {
        loadPosts();
    } else if (pageName === 'dashboard') {
        if (!token) {
            showToast('Please login to view dashboard', 'warning');
            openModal('loginModal');
            return;
        }
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== Modals ====================

function initializeModals() {
    const modalCloses = document.querySelectorAll('.modal-close');
    const switchToRegister = document.getElementById('switchToRegister');
    const switchToLogin = document.getElementById('switchToLogin');

    modalCloses.forEach(close => {
        close.addEventListener('click', () => {
            const modalId = close.getAttribute('data-modal');
            closeModal(modalId);
        });
    });

    switchToRegister.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('loginModal');
        openModal('registerModal');
    });

    switchToLogin.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('registerModal');
        openModal('loginModal');
    });

    // Close modal on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal(modal.id);
            }
        });
    });
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ==================== Forms ====================

function initializeForms() {
    // Login Form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                token = data.token;
                currentUser = data.user;
                localStorage.setItem('token', token);
                updateUIForLoggedInUser();
                closeModal('loginModal');
                showToast('Login successful!', 'success');
                document.getElementById('loginForm').reset();
            } else {
                showToast(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            showToast('Network error. Please try again.', 'error');
        }
    });

    // Register Form
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;

        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (response.ok) {
                token = data.token;
                currentUser = data.user;
                localStorage.setItem('token', token);
                updateUIForLoggedInUser();
                closeModal('registerModal');
                showToast('Registration successful!', 'success');
                document.getElementById('registerForm').reset();
            } else {
                showToast(data.error || 'Registration failed', 'error');
            }
        } catch (error) {
            showToast('Network error. Please try again.', 'error');
        }
    });

    // Create Initiative Button
    document.getElementById('createInitiativeBtn').addEventListener('click', () => {
        if (!token) {
            showToast('Please login to create initiatives', 'warning');
            openModal('loginModal');
            return;
        }
        openModal('createInitiativeModal');
    });

    // Create Initiative Form
    document.getElementById('createInitiativeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const initiative = {
            title: document.getElementById('initiativeTitle').value,
            description: document.getElementById('initiativeDescription').value,
            category: document.getElementById('initiativeCategory').value,
            location: document.getElementById('initiativeLocation').value,
            targetDate: document.getElementById('initiativeDate').value
        };

        try {
            const response = await fetch(`${API_URL}/initiatives`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(initiative)
            });

            if (response.ok) {
                closeModal('createInitiativeModal');
                showToast('Initiative created successfully!', 'success');
                document.getElementById('createInitiativeForm').reset();
                loadInitiatives();
                loadUserData();
            } else {
                const data = await response.json();
                showToast(data.error || 'Failed to create initiative', 'error');
            }
        } catch (error) {
            showToast('Network error. Please try again.', 'error');
        }
    });

    // Create Post
    document.getElementById('createPostBtn').addEventListener('click', async () => {
        if (!token) {
            showToast('Please login to post', 'warning');
            openModal('loginModal');
            return;
        }

        const content = document.getElementById('postContent').value.trim();
        if (!content) {
            showToast('Please write something', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ content })
            });

            if (response.ok) {
                document.getElementById('postContent').value = '';
                showToast('Post created!', 'success');
                loadPosts();
            } else {
                const data = await response.json();
                showToast(data.error || 'Failed to create post', 'error');
            }
        } catch (error) {
            showToast('Network error. Please try again.', 'error');
        }
    });
}

// ==================== Data Loading ====================

async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        if (response.ok) {
            const stats = await response.json();
            animateCounter('statUsers', stats.totalUsers);
            animateCounter('statInitiatives', stats.totalInitiatives);
            animateCounter('statPosts', stats.activePosts);
            animateCounter('statImpact', stats.totalImpact);
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function animateCounter(elementId, target) {
    const element = document.getElementById(elementId);
    const duration = 2000;
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

async function loadInitiatives() {
    const container = document.getElementById('initiativesContainer');
    container.innerHTML = '<div class="loading">Loading initiatives...</div>';

    try {
        const response = await fetch(`${API_URL}/initiatives`);
        if (response.ok) {
            initiatives = await response.json();
            renderInitiatives(initiatives);
        } else {
            container.innerHTML = '<div class="loading">Failed to load initiatives</div>';
        }
    } catch (error) {
        container.innerHTML = '<div class="loading">Network error</div>';
    }
}

function renderInitiatives(initiativesToRender) {
    const container = document.getElementById('initiativesContainer');
    
    if (initiativesToRender.length === 0) {
        container.innerHTML = '<div class="loading">No initiatives found</div>';
        return;
    }

    container.innerHTML = initiativesToRender.map(initiative => `
        <div class="initiative-card">
            <div class="initiative-header">
                <span class="initiative-category">${formatCategory(initiative.category)}</span>
                <h3 class="initiative-title">${initiative.title}</h3>
            </div>
            <div class="initiative-body">
                <p class="initiative-description">${initiative.description}</p>
                <div class="initiative-meta">
                    <span>📍 ${initiative.location}</span>
                    <span>📅 ${new Date(initiative.targetDate).toLocaleDateString()}</span>
                </div>
            </div>
            <div class="initiative-footer">
                <span class="initiative-creator">By ${initiative.creatorName}</span>
                <button class="btn btn-primary" onclick="joinInitiative('${initiative.id}')">Join</button>
            </div>
        </div>
    `).join('');
}

async function joinInitiative(initiativeId) {
    if (!token) {
        showToast('Please login to join initiatives', 'warning');
        openModal('loginModal');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/initiatives/${initiativeId}/join`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            showToast('Joined initiative successfully!', 'success');
            loadUserData();
        } else {
            showToast(data.error || 'Failed to join', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

async function loadPosts() {
    const container = document.getElementById('postsContainer');
    container.innerHTML = '<div class="loading">Loading posts...</div>';

    try {
        const response = await fetch(`${API_URL}/posts`);
        if (response.ok) {
            posts = await response.json();
            renderPosts(posts);
        } else {
            container.innerHTML = '<div class="loading">Failed to load posts</div>';
        }
    } catch (error) {
        container.innerHTML = '<div class="loading">Network error</div>';
    }
}

function renderPosts(postsToRender) {
    const container = document.getElementById('postsContainer');
    
    if (postsToRender.length === 0) {
        container.innerHTML = '<div class="loading">No posts yet. Be the first to post!</div>';
        return;
    }

    container.innerHTML = postsToRender.map(post => `
        <div class="post-card">
            <div class="post-header">
                <div class="post-author">
                    <div class="author-avatar">${post.authorName.charAt(0).toUpperCase()}</div>
                    <div class="author-info">
                        <h4>${post.authorName}</h4>
                        <span class="post-date">${formatDate(post.createdAt)}</span>
                    </div>
                </div>
            </div>
            <p class="post-content">${post.content}</p>
            <div class="post-actions">
                <button class="post-action-btn ${post.likes.includes(currentUser?.id) ? 'liked' : ''}" onclick="likePost('${post.id}')">
                    ❤️ ${post.likes.length} Likes
                </button>
                <button class="post-action-btn" onclick="toggleComments('${post.id}')">
                    💬 ${post.comments.length} Comments
                </button>
            </div>
            <div class="post-comments" id="comments-${post.id}" style="display: none;">
                ${post.comments.map(comment => `
                    <div class="comment">
                        <div class="comment-header">
                            <span class="comment-author">${comment.authorName}</span>
                            <span class="comment-date">${formatDate(comment.createdAt)}</span>
                        </div>
                        <p class="comment-content">${comment.content}</p>
                    </div>
                `).join('')}
                <div class="comment-form">
                    <input type="text" class="comment-input" id="comment-input-${post.id}" placeholder="Write a comment...">
                    <button class="btn btn-primary" onclick="addComment('${post.id}')">Comment</button>
                </div>
            </div>
        </div>
    `).join('');
}

async function likePost(postId) {
    if (!token) {
        showToast('Please login to like posts', 'warning');
        openModal('loginModal');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/posts/${postId}/like`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            loadPosts();
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

function toggleComments(postId) {
    const commentsDiv = document.getElementById(`comments-${postId}`);
    commentsDiv.style.display = commentsDiv.style.display === 'none' ? 'block' : 'none';
}

async function addComment(postId) {
    if (!token) {
        showToast('Please login to comment', 'warning');
        openModal('loginModal');
        return;
    }

    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();

    if (!content) {
        showToast('Please write a comment', 'warning');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ content })
        });

        if (response.ok) {
            input.value = '';
            loadPosts();
        } else {
            const data = await response.json();
            showToast(data.error || 'Failed to add comment', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
}

// ==================== Filter & Search ====================

document.getElementById('categoryFilter')?.addEventListener('change', filterInitiatives);
document.getElementById('searchInitiatives')?.addEventListener('input', filterInitiatives);

function filterInitiatives() {
    const category = document.getElementById('categoryFilter').value;
    const search = document.getElementById('searchInitiatives').value.toLowerCase();

    let filtered = initiatives;

    if (category !== 'all') {
        filtered = filtered.filter(i => i.category === category);
    }

    if (search) {
        filtered = filtered.filter(i => 
            i.title.toLowerCase().includes(search) ||
            i.description.toLowerCase().includes(search) ||
            i.location.toLowerCase().includes(search)
        );
    }

    renderInitiatives(filtered);
}

// ==================== Utility Functions ====================

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function formatCategory(category) {
    return category.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
}

// Make functions globally accessible
window.joinInitiative = joinInitiative;
window.likePost = likePost;
window.toggleComments = toggleComments;
window.addComment = addComment;