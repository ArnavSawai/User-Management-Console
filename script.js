// script.js

// Storage key
const STORAGE_KEY = 'user_management_users';
// Dark mode storage key
const DARK_MODE_KEY = 'user_management_dark_mode';

// Current state
let users = [];
let currentUserId = null;
let userToDelete = null;

// Sample data
const sampleUsers = [
    {
        id: '1',
        name: 'Dr. Alice Johnson',
        email: 'alice.johnson@college.edu',
        role: 'Faculty',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: '2',
        name: 'Bob Smith',
        email: 'bob.smith@college.edu',
        role: 'Student',
        status: 'Active',
        createdAt: new Date().toISOString()
    },
    {
        id: '3',
        name: 'Carol White',
        email: 'carol.white@college.edu',
        role: 'Staff',
        status: 'Inactive',
        createdAt: new Date().toISOString()
    }
];

// Initialize when DOM is ready
function init() {
    loadUsers();
    renderUsers();
    updateStats();

    // Initialize dark mode from saved preference
    const toggle = document.getElementById('darkModeToggle');
    if (toggle) {
        toggle.addEventListener('click', toggleDarkMode);
    }
    const switchEl = document.getElementById('darkModeSwitch');
    if (switchEl) {
        switchEl.addEventListener('change', () => toggleDarkMode());
    }
    loadDarkModeSetting();

    // Overlay click handlers
    const userModal = document.getElementById('userModal');
    const deleteModal = document.getElementById('deleteModal');

    if (userModal) {
        userModal.addEventListener('click', (e) => {
            if (e.target.id === 'userModal') closeUserModal();
        });
    }
    if (deleteModal) {
        deleteModal.addEventListener('click', (e) => {
            if (e.target.id === 'deleteModal') closeDeleteModal();
        });
    }
}

// Apply dark mode by toggling class on body
function applyDarkMode(isDark) {
    if (isDark) {
        document.body.classList.add('dark');
        const btn = document.getElementById('darkModeToggle');
        if (btn) {
            btn.classList.add('btn-toggle-active');
            btn.setAttribute('aria-pressed', 'true');
            const ic = document.getElementById('darkModeIcon');
            const lbl = document.getElementById('darkModeLabel');
            if (ic) ic.textContent = '☀️';
            if (lbl) lbl.textContent = 'Light Mode';
        }
        const sw = document.getElementById('darkModeSwitch');
        if (sw) {
            sw.checked = true;
            sw.setAttribute('aria-checked', 'true');
        }
    } else {
        document.body.classList.remove('dark');
        const btn = document.getElementById('darkModeToggle');
        if (btn) {
            btn.classList.remove('btn-toggle-active');
            btn.setAttribute('aria-pressed', 'false');
            const ic = document.getElementById('darkModeIcon');
            const lbl = document.getElementById('darkModeLabel');
            if (ic) ic.textContent = '🌙';
            if (lbl) lbl.textContent = 'Dark Mode';
        }
        const sw = document.getElementById('darkModeSwitch');
        if (sw) {
            sw.checked = false;
            sw.setAttribute('aria-checked', 'false');
        }
    }
}

function toggleDarkMode() {
    const isDark = document.body.classList.contains('dark');
    applyDarkMode(!isDark);
    try {
        localStorage.setItem(DARK_MODE_KEY, JSON.stringify(!isDark));
    } catch (e) {
        console.warn('Could not save dark mode preference', e);
    }
}

function loadDarkModeSetting() {
    try {
        const saved = localStorage.getItem(DARK_MODE_KEY);
        if (saved !== null) {
            const val = JSON.parse(saved);
            applyDarkMode(!!val);
            return;
        }
    } catch (e) {
        console.warn('Error reading dark mode setting', e);
    }

    // Default: match prefers-color-scheme if available
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        applyDarkMode(true);
    }
}

// Load users from localStorage
function loadUsers() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            users = [...sampleUsers];
            saveUsers();
        } else {
            users = JSON.parse(stored);
        }
    } catch (error) {
        console.error('Error loading users:', error);
        users = [];
    }
}

// Save users to localStorage
function saveUsers() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    } catch (error) {
        console.error('Error saving users:', error);
        showToast('Error', 'Failed to save changes', 'error');
    }
}

// Render users
function renderUsers() {
    const grid = document.getElementById('userGrid');
    const emptyState = document.getElementById('emptyState');
    if (!grid || !emptyState) return;

    const filteredUsers = getFilteredUsers();

    if (filteredUsers.length === 0) {
        grid.innerHTML = '';
        emptyState.style.display = 'block';

        const hasFilters = document.getElementById('searchInput').value ||
                          document.getElementById('roleFilter').value !== 'all' ||
                          document.getElementById('statusFilter').value !== 'all';

        document.getElementById('emptyMessage').textContent = hasFilters
            ? 'Try adjusting your filters'
            : 'Get started by adding your first user';
    } else {
        emptyState.style.display = 'none';
        // Sort the filtered users
        const sortedUsers = sortUsers(filteredUsers, currentSort.column, currentSort.direction);
        
        grid.innerHTML = `
            <div class="user-list-header">
                <div class="list-column name-column sortable" onclick="handleSort('name')">
                    Name ${currentSort.column === 'name' ? (currentSort.direction === 'asc' ? '↓' : '↑') : ''}
                </div>
                <div class="list-column email-column sortable" onclick="handleSort('email')">
                    Email ${currentSort.column === 'email' ? (currentSort.direction === 'asc' ? '↓' : '↑') : ''}
                </div>
                <div class="list-column role-column sortable" onclick="handleSort('role')">
                    Role ${currentSort.column === 'role' ? (currentSort.direction === 'asc' ? '↓' : '↑') : ''}
                </div>
                <div class="list-column status-column sortable" onclick="handleSort('status')">
                    Status ${currentSort.column === 'status' ? (currentSort.direction === 'asc' ? '↓' : '↑') : ''}
                </div>
                <div class="list-column actions-column">Actions</div>
            </div>
            ${sortedUsers.map((user, index) => `
                <div class="user-list-item" data-role="${escapeHtml(user.role)}">
                    <div class="list-column name-column">
                        <h3>${escapeHtml(user.name)}</h3>
                    </div>
                    <div class="list-column email-column">
                        <div class="user-email">✉️ ${escapeHtml(user.email)}</div>
                    </div>
                    <div class="list-column role-column">
                        <span class="badge badge-${user.role.toLowerCase()}">
                            🛡️ ${user.role}
                        </span>
                    </div>
                    <div class="list-column status-column">
                        <span class="badge badge-${user.status.toLowerCase()}">
                            ${user.status}
                        </span>
                    </div>
                    <div class="list-column actions-column">
                        <button class="btn btn-ghost" onclick="openEditUserModal('${user.id}')" title="Edit">
                            ✏️
                        </button>
                        <button class="btn btn-ghost" onclick="openDeleteModal('${user.id}')" title="Delete" style="color: var(--destructive)">
                            🗑️
                        </button>
                    </div>
                </div>
            `).join('')}
        `;
    }
}

// Sorting state
let currentSort = {
    column: 'name',
    direction: 'asc'
};

// Sort users
function sortUsers(users, column, direction) {
    return [...users].sort((a, b) => {
        let valueA = a[column].toLowerCase();
        let valueB = b[column].toLowerCase();
        
        return direction === 'asc' 
            ? valueA.localeCompare(valueB)
            : valueB.localeCompare(valueA);
    });
}

// Handle column header click
function handleSort(column) {
    if (currentSort.column === column) {
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.column = column;
        currentSort.direction = 'asc';
    }
    renderUsers();
}

// Get filtered users
function getFilteredUsers() {
    let filtered = [...users];

    const search = document.getElementById('searchInput').value.toLowerCase().trim();
    const role = document.getElementById('roleFilter').value;
    const status = document.getElementById('statusFilter').value;

    if (search) {
        filtered = filtered.filter(u =>
            u.name.toLowerCase().includes(search) ||
            u.email.toLowerCase().includes(search)
        );
    }

    if (role !== 'all') {
        filtered = filtered.filter(u => u.role === role);
    }

    if (status !== 'all') {
        filtered = filtered.filter(u => u.status === status);
    }

    return filtered;
}

// Apply filters
function applyFilters() {
    renderUsers();
}

// Reset filters
function resetFilters() {
    // Reset all filter inputs
    document.getElementById('searchInput').value = '';
    document.getElementById('roleFilter').value = 'all';
    document.getElementById('statusFilter').value = 'all';
    
    // Force UI update
    renderUsers();
    updateStats();
    
    // Show confirmation toast
    showToast('Filters Reset', 'All filters have been cleared', 'success');
}

// Update stats
function updateStats() {
    const totalEl = document.getElementById('totalUsers');
    const activeEl = document.getElementById('activeUsers');
    const inactiveEl = document.getElementById('inactiveUsers');

    if (totalEl) totalEl.textContent = users.length;
    if (activeEl) activeEl.textContent = users.filter(u => u.status === 'Active').length;
    if (inactiveEl) inactiveEl.textContent = users.filter(u => u.status === 'Inactive').length;
}

// Open add user modal
function openAddUserModal() {
    currentUserId = null;
    document.getElementById('modalTitle').textContent = 'Add New User';
    document.getElementById('modalDescription').textContent = 'Enter the details for the new user.';
    document.getElementById('submitBtn').textContent = 'Add User';
    const form = document.getElementById('userForm');
    if (form) form.reset();
    document.getElementById('userRole').value = 'Viewer';
    document.getElementById('userStatus').value = 'Active';
    clearErrors();
    document.getElementById('userModal').classList.add('show');
}

// Open edit user modal
function openEditUserModal(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    currentUserId = userId;
    document.getElementById('modalTitle').textContent = 'Edit User';
    document.getElementById('modalDescription').textContent = 'Update the user information below.';
    document.getElementById('submitBtn').textContent = 'Save Changes';
    document.getElementById('userName').value = user.name;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userRole').value = user.role;
    document.getElementById('userStatus').value = user.status;
    clearErrors();
    document.getElementById('userModal').classList.add('show');
}

// Close user modal
function closeUserModal() {
    document.getElementById('userModal').classList.remove('show');
    currentUserId = null;
}

// Handle form submit
function handleSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('userName').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const role = document.getElementById('userRole').value;
    const status = document.getElementById('userStatus').value;

    // Validate
    clearErrors();
    let hasErrors = false;

    if (!name || name.length > 100) {
        document.getElementById('nameError').textContent = name ? 'Name must be less than 100 characters' : 'Name is required';
        hasErrors = true;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email) || email.length > 255) {
        document.getElementById('emailError').textContent = !email ? 'Email is required' :
            !emailRegex.test(email) ? 'Please enter a valid email' :
            'Email must be less than 255 characters';
        hasErrors = true;
    }

    if (hasErrors) return;

    // Save
    if (currentUserId) {
        // Update existing user
        const index = users.findIndex(u => u.id === currentUserId);
        if (index !== -1) {
            users[index] = { ...users[index], name, email, role, status };
            saveUsers();
            showToast('User updated', `${name}'s information has been updated.`, 'success');
        }
    } else {
        // Add new user
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            role,
            status,
            createdAt: new Date().toISOString()
        };
        users.push(newUser);
        saveUsers();
        showToast('User added', `${name} has been added successfully.`, 'success');
    }

    renderUsers();
    updateStats();
    closeUserModal();
}

// Clear validation errors
function clearErrors() {
    const nameErr = document.getElementById('nameError');
    const emailErr = document.getElementById('emailError');
    if (nameErr) nameErr.textContent = '';
    if (emailErr) emailErr.textContent = '';
}

// Open delete modal
function openDeleteModal(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    userToDelete = user;
    document.getElementById('deleteUserName').textContent = user.name;
    document.getElementById('deleteModal').classList.add('show');
}

// Close delete modal
function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('show');
    userToDelete = null;
}

// Confirm delete
function confirmDelete() {
    if (!userToDelete) return;

    users = users.filter(u => u.id !== userToDelete.id);
    saveUsers();
    showToast('User deleted', `${userToDelete.name} has been removed.`, 'error');

    renderUsers();
    updateStats();
    closeDeleteModal();
}

// Show toast notification
function showToast(title, description, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastDescription').textContent = description;

    // reset class then add appropriate classes
    toast.className = `toast ${type}`;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    if (typeof text !== 'string') return text;
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Wire up DOMContentLoaded
window.addEventListener('DOMContentLoaded', init);
