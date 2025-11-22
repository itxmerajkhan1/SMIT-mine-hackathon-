// --- Global State & Initial Load ---
let currentUser = null;
let isSignupMode = false;
let users = JSON.parse(localStorage.getItem('users') || '[]');
let posts = JSON.parse(localStorage.getItem('posts') || '[]');
let isDarkMode = JSON.parse(localStorage.getItem('darkMode') || 'false');
let deletePostId = null;

// DOM Elements
const authScreen = document.getElementById('auth-screen');
const feedScreen = document.getElementById('feed-screen');
const profileScreen = document.getElementById('profile-screen');

// Auth elements
const authTitle = document.getElementById('auth-title');
const authForm = document.getElementById('auth-form');
const authNameInput = document.getElementById('auth-name');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authToggleBtn = document.getElementById('auth-toggle-btn');

// Feed elements
const logoutBtn = document.getElementById('logout-btn');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const createPostForm = document.getElementById('create-post-form');
const postTextInput = document.getElementById('post-text');
const postImageInput = document.getElementById('post-image');
const searchInput = document.getElementById('search-input');
const sortSelect = document.getElementById('sort-select');
const postsFeed = document.getElementById('posts-feed');
const notificationContainer = document.getElementById('notification-container');

// Modal elements
const deleteModal = document.getElementById('delete-modal');
const deleteConfirmBtn = document.getElementById('delete-confirm-btn');
const deleteCancelBtn = document.getElementById('delete-cancel-btn');

// Profile elements
const profileBtn = document.getElementById('profile-btn');
const profileAvatar = document.getElementById('profile-avatar');
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const profilePostsContainer = document.getElementById('profile-posts-container');
const profileBackBtn = document.getElementById('profile-back-btn');

// --- Utility Functions ---
function saveState() {
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('posts', JSON.stringify(posts));
    localStorage.setItem('currentUser', JSON.stringify(currentUser ? { id: currentUser.id } : null));
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
}

function showNotification(message, isError = false) {
    const notification = document.createElement('div');
    notification.className = `px-6 py-3 rounded-lg shadow-lg transition-all duration-300 mb-2 ${isError ? 'bg-red-600' : 'bg-blue-600'} text-white`;
    notification.innerHTML = message;
    notificationContainer.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

function applyDarkMode() {
    if (isDarkMode) {
        document.documentElement.classList.add('dark');
        document.body.classList.add('dark', 'bg-gray-900');
        document.body.classList.remove('bg-gray-50');
        darkModeToggle.innerHTML = '☀️';
    } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.remove('dark', 'bg-gray-900');
        document.body.classList.add('bg-gray-50');
        darkModeToggle.innerHTML = '🌙';
    }
}

// --- Rendering Functions ---
function toggleAuthMode() {
    isSignupMode = !isSignupMode;
    
    authTitle.textContent = isSignupMode ? 'Create Account' : 'Welcome Back';
    authSubmitBtn.textContent = isSignupMode ? 'Sign Up' : 'Login';
    authToggleBtn.textContent = isSignupMode ? 'Login' : 'Sign Up';
    
    if (isSignupMode) {
        authNameInput.classList.remove('hidden');
        authNameInput.required = true;
    } else {
        authNameInput.classList.add('hidden');
        authNameInput.required = false;
    }
}

function renderApp() {
    applyDarkMode();
    
    if (currentUser) {
        authScreen.classList.add('hidden');
        feedScreen.classList.remove('hidden');
        profileScreen.classList.add('hidden');
        renderPosts();
    } else {
        authScreen.classList.remove('hidden');
        feedScreen.classList.add('hidden');
        profileScreen.classList.add('hidden');
    }
}

function getFilteredAndSortedPosts(postList) {
    const query = searchInput.value.toLowerCase();
    const sortBy = sortSelect.value;

    let filtered = postList.filter(post =>
        post.text.toLowerCase().includes(query) ||
        post.userName.toLowerCase().includes(query)
    );

    // Agar search hai, to matching posts ko priority do
    if (query) {
        filtered.sort((a, b) => {
            const aUserMatch = a.userName.toLowerCase().includes(query);
            const bUserMatch = b.userName.toLowerCase().includes(query);
            const aTextMatch = a.text.toLowerCase().includes(query);
            const bTextMatch = b.text.toLowerCase().includes(query);
            
            // Username match ko sabse upar
            if (aUserMatch && !bUserMatch) return -1;
            if (!aUserMatch && bUserMatch) return 1;
            
            // Text match next priority
            if (aTextMatch && !bTextMatch) return -1;
            if (!aTextMatch && bTextMatch) return 1;
            
            // Agar dono match hain to latest first
            return b.timestamp - a.timestamp;
        });
    } else {
        // Agar search nahi hai to normal sorting
        if (sortBy === 'latest') {
            filtered.sort((a, b) => b.timestamp - a.timestamp);
        } else if (sortBy === 'oldest') {
            filtered.sort((a, b) => a.timestamp - b.timestamp);
        } else if (sortBy === 'most-liked') {
            filtered.sort((a, b) => b.likes.length - a.likes.length);
        }
    }

    return filtered;
}

function renderPosts() {
    const filteredPosts = getFilteredAndSortedPosts(posts);
    postsFeed.innerHTML = '';

    if (filteredPosts.length === 0) {
        postsFeed.innerHTML = `<div class="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-12 text-center transition-colors">
            <p class="text-gray-600 dark:text-gray-400 text-lg">
                ${searchInput.value ? 'No posts found matching your search.' : 'No posts yet. Be the first to post!'}
            </p>
        </div>`;
        return;
    }

    filteredPosts.forEach(post => {
        const isLiked = post.likes.includes(currentUser.id);
        const isOwner = post.userId === currentUser.id;
        const postElement = document.createElement('div');
        postElement.className = 'bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-all';
        postElement.innerHTML = `
            <div class="flex items-start justify-between mb-4">
                <div>
                    <h3 class="font-bold text-gray-900 dark:text-gray-100">${post.userName}</h3>
                    <p class="text-sm text-gray-600 dark:text-gray-400">
                        ${new Date(post.timestamp).toLocaleDateString()} at ${new Date(post.timestamp).toLocaleTimeString()}
                    </p>
                </div>
                ${isOwner ? `
                    <button data-post-id="${post.id}" class="delete-post-btn text-red-500 hover:text-red-600 transition">Delete</button>
                ` : ''}
            </div>
            <p class="text-gray-900 dark:text-gray-100 mb-4 whitespace-pre-wrap">${post.text}</p>
            ${post.imageUrl ? `<img src="${post.imageUrl}" alt="Post" class="w-full rounded-lg mb-4 max-h-96 object-cover" onerror="this.style.display='none'"/>` : ''}
            <div class="flex items-center gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button data-post-id="${post.id}" class="like-btn flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition 
                    ${isLiked 
                        ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-300' 
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }">
                    ❤ ${post.likes.length}
                </button>
            </div>
        `;
        postsFeed.appendChild(postElement);
    });

    document.querySelectorAll('.like-btn').forEach(button => {
        button.addEventListener('click', handleLike);
    });
    document.querySelectorAll('.delete-post-btn').forEach(button => {
        button.addEventListener('click', (e) => showDeleteModal(e.currentTarget.dataset.postId));
    });
}

// --- Handlers ---
function handleAuth(e) {
    e.preventDefault();

    const name = authNameInput.value.trim();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value.trim();

    if (isSignupMode) {
        if (users.some(u => u.email === email)) {
            showNotification('Email already exists!', true);
            return;
        }
        if (!name) {
            showNotification('Name is required for signup!', true);
            return;
        }

        const newUser = { id: Date.now().toString(), name, email, password, profilePic: 'https://via.placeholder.com/150' };
        users.push(newUser);
        currentUser = newUser;
        showNotification('Account created successfully!');
    } else {
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            currentUser = user;
            showNotification('Welcome back!');
        } else {
            showNotification('Invalid credentials!', true);
            return;
        }
    }

    authForm.reset();
    saveState();
    renderApp();
}

function handleLogout() {
    currentUser = null;
    saveState();
    showNotification('Logged out successfully!');
    renderApp();
}

function handleCreatePost(e) {
    e.preventDefault();

    const text = postTextInput.value.trim();
    const imageUrl = postImageInput.value.trim();

    if (!text) {
        showNotification('Post content cannot be empty!', true);
        return;
    }

    const newPost = {
        id: Date.now().toString(),
        userId: currentUser.id,
        userName: currentUser.name,
        text,
        imageUrl,
        likes: [],
        timestamp: Date.now()
    };

    posts.unshift(newPost);
    saveState();
    postTextInput.value = '';
    postImageInput.value = '';
    showNotification('Post created successfully!');
    renderPosts();
}

function handleLike(e) {
    const postId = e.currentTarget.dataset.postId;

    posts = posts.map(post => {
        if (post.id === postId) {
            const userId = currentUser.id;
            const newLikes = post.likes.includes(userId)
                ? post.likes.filter(id => id !== userId)
                : [...post.likes, userId];
            return { ...post, likes: newLikes };
        }
        return post;
    });

    saveState();
    renderPosts();
}

function showDeleteModal(postId) {
    deletePostId = postId;
    deleteModal.classList.remove('hidden');
    deleteModal.classList.add('flex');
}

function hideDeleteModal() {
    deletePostId = null;
    deleteModal.classList.add('hidden');
    deleteModal.classList.remove('flex');
}

function handleDeletePost() {
    if (!deletePostId) return;

    posts = posts.filter(post => post.id !== deletePostId);
    saveState();
    showNotification('Post deleted successfully!');
    hideDeleteModal();
    renderPosts();
}

function handleDarkModeToggle() {
    isDarkMode = !isDarkMode;
    saveState();
    applyDarkMode();
}

// --- Profile Functions ---
function showProfile() {
    if (!currentUser) return;

    feedScreen.classList.add('hidden');
    profileScreen.classList.remove('hidden');

    profileAvatar.src = currentUser.profilePic || 'https://via.placeholder.com/150';
    profileName.textContent = currentUser.name;
    profileEmail.textContent = currentUser.email;

    profilePostsContainer.innerHTML = '';
    const userPosts = posts.filter(p => p.userId === currentUser.id);
    
    if (userPosts.length === 0) {
        profilePostsContainer.innerHTML = `<p class="text-gray-500 dark:text-gray-400">You haven't posted anything yet.</p>`;
    } else {
        userPosts.forEach(post => {
            const postDiv = document.createElement('div');
            postDiv.className = 'bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-100 dark:border-gray-600';
            postDiv.innerHTML = `
                <p class="text-gray-800 dark:text-gray-200 mb-2">${post.text}</p>
                ${post.imageUrl ? `<img src="${post.imageUrl}" class="w-full max-h-64 object-cover rounded-lg mb-2" onerror="this.style.display='none'">` : ''}
                <div class="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
                    <span>${new Date(post.timestamp).toLocaleDateString()} • ${new Date(post.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                    <span>❤ ${post.likes.length} likes</span>
                </div>
            `;
            profilePostsContainer.appendChild(postDiv);
        });
    }
}

function hideProfile() {
    profileScreen.classList.add('hidden');
    feedScreen.classList.remove('hidden');
}

// --- Event Listeners ---
authToggleBtn.addEventListener('click', toggleAuthMode);
authForm.addEventListener('submit', handleAuth);
logoutBtn.addEventListener('click', handleLogout);
createPostForm.addEventListener('submit', handleCreatePost);
darkModeToggle.addEventListener('click', handleDarkModeToggle);
searchInput.addEventListener('input', renderPosts);
sortSelect.addEventListener('change', renderPosts);

deleteConfirmBtn.addEventListener('click', handleDeletePost);
deleteCancelBtn.addEventListener('click', hideDeleteModal);

profileBtn.addEventListener('click', showProfile);
profileBackBtn.addEventListener('click', hideProfile);

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    const storedUser = JSON.parse(localStorage.getItem('currentUser'));
    if (storedUser) currentUser = users.find(u => u.id === storedUser.id) || null;
    renderApp();
});