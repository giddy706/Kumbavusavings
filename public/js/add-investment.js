// Check Auth
const userJson = localStorage.getItem('user');
if (!userJson) {
    window.location.href = 'index.html';
}

const user = JSON.parse(userJson);
if (user.role !== 'admin') {
    window.location.href = 'dashboard.html';
}

const API_URL = '/api';
const form = document.getElementById('manageInvestmentForm');
const pageTitle = document.getElementById('pageTitle');
const submitBtnText = document.getElementById('submitBtnText');
const editInvId = document.getElementById('editInvId');
const invOwner = document.getElementById('invOwner');

// Check for edit mode in URL
const urlParams = new URLSearchParams(window.location.search);
const editId = urlParams.get('edit');

async function init() {
    await populateUsers();

    if (editId) {
        pageTitle.textContent = 'Edit Investment';
        submitBtnText.textContent = 'Update Investment';
        loadInvestment(editId);
    }
}

async function populateUsers() {
    try {
        const res = await fetch(`${API_URL}/data?userId=${user.id}&role=${user.role}`);
        const data = await res.json();

        data.users.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            invOwner.appendChild(opt);
        });
    } catch (err) {
        console.error("Failed to fetch users", err);
    }
}

async function loadInvestment(id) {
    try {
        const res = await fetch(`${API_URL}/data?userId=${user.id}&role=${user.role}`);
        const data = await res.json();
        const inv = data.investments.find(i => i.id === parseInt(id));

        if (inv) {
            editInvId.value = inv.id;
            document.getElementById('invName').value = inv.name;
            document.getElementById('invAmount').value = inv.amount;
            document.getElementById('invCurrent').value = inv.currentValue;
            document.getElementById('invDate').value = inv.date;
            invOwner.value = inv.userId || "";
        }
    } catch (err) {
        console.error("Failed to load investment", err);
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = editInvId.value;
    const formData = {
        name: document.getElementById('invName').value,
        amount: document.getElementById('invAmount').value,
        currentValue: document.getElementById('invCurrent').value,
        date: document.getElementById('invDate').value,
        userId: invOwner.value ? parseInt(invOwner.value) : null
    };

    const url = id ? `${API_URL}/investments/${id}` : `${API_URL}/investments`;
    const method = id ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            alert(id ? 'Investment updated successfully!' : 'Investment added successfully!');
            window.location.href = 'dashboard.html';
        } else {
            const errData = await response.json();
            alert(`Error: ${errData.message || 'Failed to save investment'}`);
        }
    } catch (err) {
        console.error("Failed to save investment", err);
        alert("An error occurred while saving.");
    }
});

init();
