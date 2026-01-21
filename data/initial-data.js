// ===================================
// Initial Data Setup
// ===================================

// Initialize default users if not exists
function initializeData() {
    // Check if users already exist
    const existingUsers = localStorage.getItem('users');

    if (!existingUsers) {
        // Create default users
        const defaultUsers = [
            {
                id: 'user_giddy',
                name: 'Giddy',
                email: 'giddy@kumbavu.com',
                password: 'giddy123', // In production, this should be hashed
                role: 'admin',
                balance: 0,
                joinedDate: new Date().toISOString()
            },
            {
                id: 'user_mark',
                name: 'Mark',
                email: 'mark@kumbavu.com',
                password: 'mark123',
                role: 'member',
                balance: 0,
                joinedDate: new Date().toISOString()
            },
            {
                id: 'user_ragnar',
                name: 'Ragnar',
                email: 'ragnar@kumbavu.com',
                password: 'ragnar123',
                role: 'member',
                balance: 0,
                joinedDate: new Date().toISOString()
            }
        ];

        localStorage.setItem('users', JSON.stringify(defaultUsers));
        console.log('Default users initialized');
    }

    // Check if transactions exist
    const existingTransactions = localStorage.getItem('transactions');

    if (!existingTransactions) {
        // Initialize empty transactions array
        localStorage.setItem('transactions', JSON.stringify([]));
        console.log('Transactions initialized');
    }

    // Check if group info exists
    const existingGroupInfo = localStorage.getItem('groupInfo');

    if (!existingGroupInfo) {
        const groupInfo = {
            name: 'Kumbavu zangu investments',
            purpose: 'Saving money together and tracking it online',
            createdDate: new Date().toISOString(),
            totalSavings: 0,
            currency: 'KSH'
        };

        localStorage.setItem('groupInfo', JSON.stringify(groupInfo));
        console.log('Group info initialized');
    }
}

// Reset all data (for testing purposes)
function resetAllData() {
    if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
        localStorage.removeItem('users');
        localStorage.removeItem('transactions');
        localStorage.removeItem('groupInfo');
        localStorage.removeItem('currentUser');

        initializeData();
        alert('All data has been reset. Please login again.');
        window.location.href = 'index.html';
    }
}

// Get group info
function getGroupInfo() {
    const groupInfoStr = localStorage.getItem('groupInfo');
    return groupInfoStr ? JSON.parse(groupInfoStr) : null;
}

// Update group info
function updateGroupInfo(groupInfo) {
    localStorage.setItem('groupInfo', JSON.stringify(groupInfo));
}

// Initialize data on page load
document.addEventListener('DOMContentLoaded', function () {
    initializeData();
});

// Export functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initializeData,
        resetAllData,
        getGroupInfo,
        updateGroupInfo
    };
}
