// Check Auth
const userJson = localStorage.getItem('user');
if (!userJson) {
    window.location.href = 'index.html';
}

const user = JSON.parse(userJson);
const API_URL = '/api';

// DOM Elements
const userNameDisplay = document.getElementById('userNameDisplay');
const adminControls = document.getElementById('adminControls');
const totalSavingsDisplay = document.getElementById('totalSavingsDisplay');
const totalInvestmentsDisplay = document.getElementById('totalInvestmentsDisplay');
const myContributionDisplay = document.getElementById('myContributionDisplay');
const investmentCount = document.getElementById('investmentCount');
const savingsTableBody = document.getElementById('savingsTableBody');
const investmentsList = document.getElementById('investmentsList');
const loansList = document.getElementById('loansList');
const loanUserSelect = document.getElementById('loanUserSelect');
const loanForm = document.getElementById('loanForm');


// State
let allUsers = [];
let allSavings = [];
let allLoans = [];


// Init
function init() {
    userNameDisplay.textContent = user.name;
    if (user.role === 'admin') {
        adminControls.style.display = 'flex';
        userFilter.style.display = 'block';
    }
    fetchData();
}

// Fetch Data
async function fetchData() {
    try {
        const res = await fetch(`${API_URL}/data?userId=${user.id}&role=${user.role}`);
        const data = await res.json();

        allUsers = data.users || [];
        allSavings = data.savings;
        allLoans = data.loans || [];

        renderOverview(data.savings, data.investments);
        renderSavingsTable(data.savings);
        renderInvestments(data.investments);
        renderLoans(allLoans);
        renderChart(data.savings);

        if (user.role === 'admin') {
            populateUserSelects(allUsers);
        }

    } catch (err) {
        console.error("Failed to fetch data", err);
    }
}

// Render Overview
function renderOverview(savings, investments) {
    const totalSavings = savings.reduce((sum, s) => s.type === 'deposit' ? sum + s.amount : sum - s.amount, 0);

    // Total Combined = sum of all group investments (where userId is null)
    const combinedInvestments = investments.filter(i => i.userId === null);
    const totalCombinedValue = combinedInvestments.reduce((sum, i) => sum + i.currentValue, 0);

    // Calculate My Total (Savings + Personal Investments)
    const mySavings = savings.filter(s => s.userId === user.id);
    const myTotalSavings = mySavings.reduce((sum, s) => s.type === 'deposit' ? sum + s.amount : sum - s.amount, 0);

    const myInvestments = investments.filter(i => i.userId === user.id);
    const myTotalInvestmentsValue = myInvestments.reduce((sum, i) => sum + i.currentValue, 0);

    totalSavingsDisplay.textContent = formatCurrency(totalSavings);
    totalInvestmentsDisplay.textContent = formatCurrency(totalCombinedValue);

    if (user.role === 'admin') {
        myContributionDisplay.textContent = formatCurrency(myTotalSavings);
    } else {
        // Members see their Personal Investments + Savings in "My Contribution"
        const totalPersonalValue = myTotalSavings + myTotalInvestmentsValue;
        myContributionDisplay.textContent = formatCurrency(totalPersonalValue);
        const subtext = document.querySelector('#myContributionDisplay + span');
        if (subtext) subtext.textContent = `Collective Savings + Your ${myInvestments.length} Pers. Invests`;
    }


    investmentCount.textContent = combinedInvestments.length;
}

// Render Table
function renderSavingsTable(savings) {
    savingsTableBody.innerHTML = '';
    const sorted = [...savings].sort((a, b) => new Date(b.date) - new Date(a.date));

    sorted.slice(0, 10).forEach((s, index) => {
        const u = allUsers.find(u => u.id === s.userId) || { name: 'Unknown' };
        const row = document.createElement('tr');
        row.className = `animate-fade-in stagger-${Math.min(index + 1, 5)}`;
        row.style.borderBottom = '1px solid var(--glass-border)';
        row.innerHTML = `
            <td style="padding: 1rem 0;">${s.date}</td>
            <td style="padding: 1rem 0;">
                <span style="font-weight: 600; font-size: 0.9rem;">${u.name}</span>
            </td>
            <td style="padding: 1rem 0; color: ${s.type === 'deposit' ? 'var(--primary)' : '#ef4444'};">
                ${s.type === 'deposit' ? '+' : '-'} ${formatCurrency(s.amount)}
            </td>
            <td style="padding: 1rem 0;">
                <div class="flex gap-2">
                    ${user.role === 'admin' ? `
                        <button onclick="editMsg(${s.id})" class="text-sm" style="background:none; border:none; color: var(--primary); cursor:pointer;">Edit</button>
                        <button onclick="deleteSavings(${s.id})" class="text-sm" style="background:none; border:none; color: #ef4444; cursor:pointer;">Delete</button>
                    ` : '<span class="text-muted text-sm">View Only</span>'}
                </div>
            </td>
        `;
        savingsTableBody.appendChild(row);
    });
}

// Render Investments
function renderInvestments(investments) {
    investmentsList.innerHTML = '';
    investments.forEach((inv, index) => {
        const gain = inv.currentValue - inv.amount;
        const gainPercent = ((gain / inv.amount) * 100).toFixed(1);
        const isPositive = gain >= 0;

        const isPersonal = inv.userId !== null;
        const ownerName = isPersonal ? (allUsers.find(u => u.id === inv.userId)?.name || 'Member') : 'Group';

        const card = document.createElement('div');
        card.className = `glass animate-scale-in stagger-${Math.min(index + 1, 5)}`;
        card.style.background = 'rgba(255,255,255,0.03)';
        card.style.padding = '1.5rem';
        card.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <h4 style="margin: 0;">${inv.name}</h4>
                        <span class="badge ${isPersonal ? 'badge-secondary' : 'badge-primary'}">
                            ${isPersonal ? 'Personal' : 'Combined'}
                        </span>
                    </div>
                    <p class="text-muted text-sm" style="margin: 0;">Owner: ${ownerName}</p>
                    <p class="text-muted text-sm" style="margin: 0.2rem 0;">Bought: ${formatCurrency(inv.amount)}</p>
                </div>
                <div class="text-right">
                    <h4 style="margin: 0; color: ${isPositive ? 'var(--primary)' : '#ef4444'}">${formatCurrency(inv.currentValue)}</h4>
                    <span class="text-sm" style="color: ${isPositive ? 'var(--primary)' : '#ef4444'}">
                        ${isPositive ? '▲' : '▼'} ${gainPercent}%
                    </span>
                </div>
            </div>
            ${user.role === 'admin' ? `
                <div class="flex gap-2 mt-4 pt-4" style="border-top: 1px solid var(--glass-border);">
                    <a href="add-investment.html?edit=${inv.id}" class="btn-edit">Edit</a>
                    <button onclick="deleteInvestment(${inv.id})" class="btn-danger">Delete</button>
                </div>
            ` : ''}
        `;
        investmentsList.appendChild(card);
    });
}

// Render Chart
let chartInstance = null;
function renderChart(savings) {
    const canvas = document.getElementById('savingsChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const monthlyData = {};
    savings.forEach(s => {
        const date = new Date(s.date);
        const key = `${date.toLocaleString('default', { month: 'short' })} ${date.getFullYear()}`;
        if (!monthlyData[key]) monthlyData[key] = 0;
        monthlyData[key] += (s.type === 'deposit' ? s.amount : -s.amount);
    });

    const labels = Object.keys(monthlyData);
    let runningTotal = 0;
    const dataPoints = Object.values(monthlyData).map(val => {
        runningTotal += val;
        return runningTotal;
    });

    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Savings Growth',
                data: dataPoints,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#10b981'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// Helpers
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(amount);
}

function logout() {
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
        el.classList.add('active');
        if (id === 'savingsModal') {
            const form = document.getElementById('savingsForm');
            if (form) form.reset();
            const editId = document.getElementById('editSavingsId');
            if (editId) editId.value = '';
            document.getElementById('savingsModalTitle').textContent = 'Add Savings';
        } else if (id === 'loanModal') {
            const form = document.getElementById('loanForm');
            if (form) form.reset();
            const editId = document.getElementById('editLoanId');
            if (editId) editId.value = '';
            document.getElementById('loanModalTitle').textContent = 'Add Loan';
        }

    }
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
}

function populateUserSelects(users) {
    if (savingsUserSelect) {
        savingsUserSelect.innerHTML = '';
        users.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            savingsUserSelect.appendChild(opt);
        });
    }
    if (loanUserSelect) {
        loanUserSelect.innerHTML = '';
        users.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            loanUserSelect.appendChild(opt);
        });
    }
}


function editMsg(id) {
    const s = allSavings.find(s => s.id === id);
    if (!s) return;
    openModal('savingsModal');
    document.getElementById('savingsModalTitle').textContent = 'Edit Savings';
    document.getElementById('editSavingsId').value = s.id;
    document.getElementById('savingsUserSelect').value = s.userId;
    document.getElementById('savingsAmount').value = s.amount;
    document.getElementById('savingsDate').value = s.date;
    document.getElementById('savingsType').value = s.type;
}

async function deleteSavings(id) {
    if (!confirm('Are you sure you want to delete this savings record?')) return;
    try {
        const res = await fetch(`${API_URL}/savings/${id}`, { method: 'DELETE' });
        if (res.ok) fetchData();
    } catch (err) { console.error("Delete failed", err); }
}

async function deleteInvestment(id) {
    if (!confirm('Are you sure you want to delete this investment?')) return;
    try {
        const res = await fetch(`${API_URL}/investments/${id}`, { method: 'DELETE' });
        if (res.ok) fetchData();
    } catch (err) { console.error("Delete failed", err); }
}


async function deleteLoan(id) {
    if (!confirm('Are you sure you want to delete this loan record?')) return;
    try {
        const res = await fetch(`${API_URL}/loans/${id}`, { method: 'DELETE' });
        if (res.ok) fetchData();
    } catch (err) { console.error("Delete failed", err); }
}

function renderLoans(loans) {
    if (!loansList) return;
    loansList.innerHTML = '';

    if (loans.length === 0) {
        loansList.innerHTML = '<p class="text-muted text-sm">No active loans.</p>';
        return;
    }

    loans.forEach((loan, index) => {
        const u = allUsers.find(u => u.id === loan.userId) || { name: 'Unknown' };
        const card = document.createElement('div');
        card.className = `glass animate-scale-in stagger-${Math.min(index + 1, 5)}`;
        card.style.background = 'rgba(255,255,255,0.03)';
        card.style.padding = '1.5rem';
        card.innerHTML = `
            <div class="flex justify-between items-start">
                <div>
                    <h4 style="margin: 0; display: flex; align-items: center; gap: 0.5rem;">
                        ${u.name}
                        <span class="badge ${loan.status === 'paid' ? 'badge-primary' : 'badge-danger'}" style="font-size: 0.7rem; background: ${loan.status === 'active' ? '#ef4444' : (loan.status === 'paid' ? '#10b981' : '#f59e0b')}">
                            ${loan.status.toUpperCase()}
                        </span>
                    </h4>
                    <p class="text-muted text-sm" style="margin: 0.2rem 0;">Amount: ${formatCurrency(loan.amount)}</p>
                    <p class="text-muted text-sm" style="margin: 0;">Rate: ${loan.interestRate}% | Date: ${loan.date}</p>
                </div>
                ${user.role === 'admin' ? `
                    <div class="flex gap-2">
                        <button onclick="editLoan(${loan.id})" class="text-sm" style="background:none; border:none; color: var(--primary); cursor:pointer;">Edit</button>
                        <button onclick="deleteLoan(${loan.id})" class="text-sm" style="background:none; border:none; color: #ef4444; cursor:pointer;">Delete</button>
                    </div>
                ` : ''}
            </div>
        `;
        loansList.appendChild(card);
    });
}

function editLoan(id) {
    const loan = allLoans.find(l => l.id === id);
    if (!loan) return;
    openModal('loanModal');
    document.getElementById('loanModalTitle').textContent = 'Edit Loan';
    document.getElementById('editLoanId').value = loan.id;
    document.getElementById('loanUserSelect').value = loan.userId;
    document.getElementById('loanAmount').value = loan.amount;
    document.getElementById('loanDate').value = loan.date;
    document.getElementById('loanInterest').value = loan.interestRate;
    document.getElementById('loanStatus').value = loan.status;
}

// Forms
const savingsForm = document.getElementById('savingsForm');
if (savingsForm) {
    savingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('editSavingsId').value;
        const userId = document.getElementById('savingsUserSelect').value;
        const amount = document.getElementById('savingsAmount').value;
        const date = document.getElementById('savingsDate').value;
        const type = document.getElementById('savingsType').value;

        const url = id ? `${API_URL}/savings/${id}` : `${API_URL}/savings`;
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: parseInt(userId), amount, date, type })
            });

            if (response.ok) {
                alert(id ? 'Savings updated successfully!' : 'Savings added successfully!');
                closeModal('savingsModal');
                fetchData();
            } else {
                const errData = await response.json();
                alert(`Error: ${errData.message || 'Failed to save savings'}`);
            }
        } catch (err) {
            console.error("Failed to save savings", err);
            alert("An error occurred while saving.");
        }
    });
}

if (loanForm) {
    loanForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('editLoanId').value;
        const userId = document.getElementById('loanUserSelect').value;
        const amount = document.getElementById('loanAmount').value;
        const date = document.getElementById('loanDate').value;
        const interestRate = document.getElementById('loanInterest').value;
        const status = document.getElementById('loanStatus').value;

        const url = id ? `${API_URL}/loans/${id}` : `${API_URL}/loans`;
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: parseInt(userId), amount, date, interestRate, status })
            });

            if (response.ok) {
                alert(id ? 'Loan updated successfully!' : 'Loan added successfully!');
                closeModal('loanModal');
                fetchData();
            } else {
                const errData = await response.json();
                alert(`Error: ${errData.message || 'Failed to save loan'}`);
            }
        } catch (err) {
            console.error("Failed to save loan", err);
            alert("An error occurred while saving.");
        }
    });
}


// Filter
if (userFilter) {
    userFilter.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'all') {
            renderSavingsTable(allSavings);
            renderChart(allSavings);
        } else {
            const filtered = allSavings.filter(s => s.userId === parseInt(val));
            renderSavingsTable(filtered);
            renderChart(filtered);
        }
    });
}

// Run
init();
