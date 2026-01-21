// ===================================
// Authentication Functions
// ===================================

// Login user
function login(email, password) {
    const user = getUserByEmail(email);

    if (!user) {
        return { success: false, message: 'User not found' };
    }

    if (user.password !== password) {
        return { success: false, message: 'Incorrect password' };
    }

    // Store current user in session
    const userSession = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance
    };

    localStorage.setItem('currentUser', JSON.stringify(userSession));

    return { success: true, message: 'Login successful', user: userSession };
}

// Handle login form submission
function handleLoginForm(event) {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validate inputs
    if (!email || !password) {
        showAlert('Please enter both email and password', 'error');
        return;
    }

    if (!isValidEmail(email)) {
        showAlert('Please enter a valid email address', 'error');
        return;
    }

    // Attempt login
    const result = login(email, password);

    if (result.success) {
        showAlert('Login successful! Redirecting...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    } else {
        showAlert(result.message, 'error');
    }
}

// Handle logout
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        logout();
    }
}

// Change password
function changePassword(currentPassword, newPassword) {
    const user = getCurrentUser();
    if (!user) {
        return { success: false, message: 'Not logged in' };
    }

    const users = getAllUsers();
    const fullUser = users.find(u => u.id === user.id);

    if (!fullUser) {
        return { success: false, message: 'User not found' };
    }

    if (fullUser.password !== currentPassword) {
        return { success: false, message: 'Current password is incorrect' };
    }

    if (!isValidPassword(newPassword)) {
        return { success: false, message: 'New password must be at least 6 characters' };
    }

    // Update password
    fullUser.password = newPassword;
    updateUser(fullUser);

    return { success: true, message: 'Password changed successfully' };
}

// Handle password change form
function handlePasswordChangeForm(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showAlert('Please fill in all fields', 'error');
        return;
    }

    if (newPassword !== confirmPassword) {
        showAlert('New passwords do not match', 'error');
        return;
    }

    const result = changePassword(currentPassword, newPassword);

    if (result.success) {
        showAlert(result.message, 'success');
        event.target.reset();
    } else {
        showAlert(result.message, 'error');
    }
}

// Initialize login page
function initLoginPage() {
    // Redirect if already logged in
    if (isLoggedIn()) {
        window.location.href = 'dashboard.html';
        return;
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginForm);
    }
}

// Initialize authenticated pages
function initAuthenticatedPage() {
    if (!requireAuth()) {
        return;
    }

    initUserHeader();
    setActiveNavLink();

    // Add logout handler
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        login,
        handleLoginForm,
        handleLogout,
        changePassword,
        handlePasswordChangeForm,
        initLoginPage,
        initAuthenticatedPage
    };
}
