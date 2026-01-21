// ===================================
// Savings Management Functions
// ===================================

// Get all transactions
function getAllTransactions() {
    const transactionsStr = localStorage.getItem('transactions');
    return transactionsStr ? JSON.parse(transactionsStr) : [];
}

// Save transactions
function saveTransactions(transactions) {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Add savings transaction
function addSavings(amount, description = '') {
    const user = getCurrentUser();
    if (!user) {
        return { success: false, message: 'Not logged in' };
    }

    const parsedAmount = parseFloat(amount);

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return { success: false, message: 'Please enter a valid amount' };
    }

    // Create transaction
    const transaction = {
        id: generateId(),
        userId: user.id,
        userName: user.name,
        type: 'deposit',
        amount: parsedAmount,
        description: description || 'Savings deposit',
        date: new Date().toISOString(),
        status: 'completed'
    };

    // Add to transactions
    const transactions = getAllTransactions();
    transactions.unshift(transaction);
    saveTransactions(transactions);

    // Update user balance
    const users = getAllUsers();
    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex !== -1) {
        users[userIndex].balance += parsedAmount;
        saveUsers(users);

        // Update current user session
        const updatedUser = { ...user, balance: users[userIndex].balance };
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    }

    // Update group total
    updateGroupTotal();

    return { success: true, message: 'Savings added successfully', transaction };
}

// Request withdrawal
function requestWithdrawal(amount, description = '') {
    const user = getCurrentUser();
    if (!user) {
        return { success: false, message: 'Not logged in' };
    }

    const parsedAmount = parseFloat(amount);

    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return { success: false, message: 'Please enter a valid amount' };
    }

    if (parsedAmount > user.balance) {
        return { success: false, message: 'Insufficient balance' };
    }

    // Create withdrawal request
    const transaction = {
        id: generateId(),
        userId: user.id,
        userName: user.name,
        type: 'withdrawal',
        amount: parsedAmount,
        description: description || 'Withdrawal request',
        date: new Date().toISOString(),
        status: 'pending'
    };

    // Add to transactions
    const transactions = getAllTransactions();
    transactions.unshift(transaction);
    saveTransactions(transactions);

    return { success: true, message: 'Withdrawal request submitted. Awaiting admin approval.', transaction };
}

// Approve withdrawal (admin only)
function approveWithdrawal(transactionId) {
    if (!isAdmin()) {
        return { success: false, message: 'Only admin can approve withdrawals' };
    }

    const transactions = getAllTransactions();
    const transaction = transactions.find(t => t.id === transactionId);

    if (!transaction) {
        return { success: false, message: 'Transaction not found' };
    }

    if (transaction.status !== 'pending') {
        return { success: false, message: 'Transaction already processed' };
    }

    // Update transaction status
    transaction.status = 'approved';
    transaction.approvedDate = new Date().toISOString();
    saveTransactions(transactions);

    // Update user balance
    const users = getAllUsers();
    const userIndex = users.findIndex(u => u.id === transaction.userId);
    if (userIndex !== -1) {
        users[userIndex].balance -= transaction.amount;
        saveUsers(users);
    }

    // Update group total
    updateGroupTotal();

    return { success: true, message: 'Withdrawal approved' };
}

// Reject withdrawal (admin only)
function rejectWithdrawal(transactionId) {
    if (!isAdmin()) {
        return { success: false, message: 'Only admin can reject withdrawals' };
    }

    const transactions = getAllTransactions();
    const transaction = transactions.find(t => t.id === transactionId);

    if (!transaction) {
        return { success: false, message: 'Transaction not found' };
    }

    if (transaction.status !== 'pending') {
        return { success: false, message: 'Transaction already processed' };
    }

    // Update transaction status
    transaction.status = 'rejected';
    transaction.rejectedDate = new Date().toISOString();
    saveTransactions(transactions);

    return { success: true, message: 'Withdrawal rejected' };
}

// Calculate total group savings
function calculateTotalSavings() {
    const users = getAllUsers();
    return users.reduce((total, user) => total + (user.balance || 0), 0);
}

// Update group total
function updateGroupTotal() {
    const groupInfo = getGroupInfo();
    if (groupInfo) {
        groupInfo.totalSavings = calculateTotalSavings();
        updateGroupInfo(groupInfo);
    }
}

// Get user transactions
function getUserTransactions(userId) {
    const transactions = getAllTransactions();
    return transactions.filter(t => t.userId === userId);
}

// Get pending withdrawals
function getPendingWithdrawals() {
    const transactions = getAllTransactions();
    return transactions.filter(t => t.type === 'withdrawal' && t.status === 'pending');
}

// Get member contributions summary
function getMemberContributions() {
    const users = getAllUsers();
    const totalSavings = calculateTotalSavings();

    return users.map(user => {
        const userTransactions = getUserTransactions(user.id);
        const deposits = userTransactions.filter(t => t.type === 'deposit' && t.status === 'completed');
        const totalDeposits = deposits.reduce((sum, t) => sum + t.amount, 0);
        const percentage = totalSavings > 0 ? (user.balance / totalSavings * 100).toFixed(1) : 0;

        return {
            id: user.id,
            name: user.name,
            balance: user.balance,
            totalDeposits: totalDeposits,
            transactionCount: deposits.length,
            percentage: percentage
        };
    }).sort((a, b) => b.balance - a.balance);
}

// Handle add savings form
function handleAddSavingsForm(event) {
    event.preventDefault();

    const amount = document.getElementById('savingsAmount').value;
    const description = document.getElementById('savingsDescription').value;

    const result = addSavings(amount, description);

    if (result.success) {
        showAlert(result.message, 'success');
        event.target.reset();

        // Refresh page data
        setTimeout(() => {
            window.location.reload();
        }, 1000);
    } else {
        showAlert(result.message, 'error');
    }
}

// Handle withdrawal request form
function handleWithdrawalForm(event) {
    event.preventDefault();

    const amount = document.getElementById('withdrawalAmount').value;
    const description = document.getElementById('withdrawalDescription').value;

    const result = requestWithdrawal(amount, description);

    if (result.success) {
        showAlert(result.message, 'success');
        event.target.reset();

        // Close modal if exists
        const modal = document.getElementById('withdrawalModal');
        if (modal) {
            modal.classList.remove('active');
        }

        // Refresh page data
        setTimeout(() => {
            window.location.reload();
        }, 1000);
    } else {
        showAlert(result.message, 'error');
    }
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        getAllTransactions,
        saveTransactions,
        addSavings,
        requestWithdrawal,
        approveWithdrawal,
        rejectWithdrawal,
        calculateTotalSavings,
        updateGroupTotal,
        getUserTransactions,
        getPendingWithdrawals,
        getMemberContributions,
        handleAddSavingsForm,
        handleWithdrawalForm
    };
}
