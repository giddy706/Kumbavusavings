const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data', 'database.json');

app.use(cors());
app.use(bodyParser.json());

// Logging for deployment debugging
console.log("Current Directory:", __dirname);
console.log("Public Directory exists:", fs.existsSync(path.join(__dirname, 'public')));

// Explicitly serve index.html for the root route with fallbacks
app.get('/', (req, res) => {
    const publicPath = path.join(__dirname, 'public', 'index.html');
    const rootPath = path.join(__dirname, 'index.html');

    if (fs.existsSync(publicPath)) {
        res.sendFile(publicPath);
    } else if (fs.existsSync(rootPath)) {
        res.sendFile(rootPath);
    } else {
        res.status(404).send(`
            <h1>Website Files Not Found</h1>
            <p>The server is running, but it cannot find your <b>index.html</b> file.</p>
            <p>Current directory content: [${fs.readdirSync(__dirname).join(', ')}]</p>
            <p>Please ensure you uploaded the <b>public</b> folder to GitHub, or at least the <b>index.html</b> file into the main folder.</p>
        `);
    }
});

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(__dirname)); // Fallback to root for static files

// Helper to read DB
const readDB = () => {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading database:", err);
        return { users: [], savings: [], investments: [], loans: [] };

    }
};

// Helper to write DB
const writeDB = (data) => {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("Error writing to database:", err);
    }
};

// API ROUTES

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const db = readDB();
    const user = db.users.find(u => u.username === username && u.password === password);

    if (user) {
        // Return user info sans password
        const { password, ...userWithoutPass } = user;
        res.json({ success: true, user: userWithoutPass });
    } else {
        res.status(401).json({ success: false, message: "Invalid credentials" });
    }
});

// Get all data (for Admin) or User specific data
app.get('/api/data', (req, res) => {
    const userId = parseInt(req.query.userId);
    const db = readDB();

    // In a real app, we'd check session token here.
    // For this prototype, we'll trust the userId if logic requires, 
    // but better to separate Admin vs Member endpoints or check roles properly.

    // Instead of complex auth middleware, let's just return what's needed for the dashboard.
    // Ideally we pass the role in query or header for this simple version.
    const role = req.query.role;

    if (role === 'admin') {
        res.json({
            savings: db.savings,
            investments: db.investments,
            loans: db.loans || [],
            users: db.users.map(u => ({ id: u.id, name: u.name, role: u.role }))
        });
    } else {
        // Members see their own savings records but also the TOTAL group savings amount (calculated or filtered)
        // However, the user asked "make all the members to be able to see the combined savings"
        // So we return ALL savings or at least the collective ones?
        // Let's return all savings for the chart/combined total, but maybe filter if they only want to see their own "recent transactions" on frontend.
        res.json({
            savings: db.savings, // Returning all savings so they can calculate total and see group growth
            investments: db.investments,
            loans: db.loans || [],
            users: db.users.map(u => ({ id: u.id, name: u.name, role: u.role }))
        });
    }

});

// Add Savings (Admin only)
app.post('/api/savings', (req, res) => {
    const { userId, amount, date, type } = req.body;
    // Real app: verify Admin role here
    const db = readDB();

    const newId = db.savings.length > 0 ? Math.max(...db.savings.map(s => s.id)) + 1 : 1;
    const newEntry = { id: newId, userId, amount: parseFloat(amount), date, type };

    db.savings.push(newEntry);
    writeDB(db);
    res.json({ success: true, message: "Savings added", entry: newEntry });
});

// Edit Savings (Admin only)
app.put('/api/savings/:id', (req, res) => {
    const { id } = req.params;
    const { amount, date, type } = req.body;
    const db = readDB();

    const index = db.savings.findIndex(s => s.id === parseInt(id));
    if (index !== -1) {
        db.savings[index] = { ...db.savings[index], amount: parseFloat(amount), date, type };
        writeDB(db);
        res.json({ success: true, message: "Savings updated" });
    } else {
        res.status(404).json({ success: false, message: "Entry not found" });
    }
});

// Add Investment (Admin only)
app.post('/api/investments', (req, res) => {
    const { name, amount, date, currentValue, userId } = req.body;
    const db = readDB();

    const newId = (db.investments.length > 0 ? Math.max(...db.investments.map(s => s.id)) : 0) + 1;
    const newInv = {
        id: newId,
        name,
        amount: parseFloat(amount),
        date,
        currentValue: parseFloat(currentValue),
        userId: userId || null // null means group investment
    };

    db.investments.push(newInv);
    writeDB(db);
    res.json({ success: true, message: "Investment added" });
});

// Edit Investment (Admin only)
app.put('/api/investments/:id', (req, res) => {
    const { id } = req.params;
    const { name, amount, date, currentValue, userId } = req.body;
    const db = readDB();

    const index = db.investments.findIndex(i => i.id === parseInt(id));
    if (index !== -1) {
        db.investments[index] = {
            ...db.investments[index],
            name,
            amount: parseFloat(amount),
            date,
            currentValue: parseFloat(currentValue),
            userId: userId || null
        };
        writeDB(db);
        res.json({ success: true, message: "Investment updated" });
    } else {
        res.status(404).json({ success: false, message: "Investment not found" });
    }
});

// Delete Investment (Admin only)
app.delete('/api/investments/:id', (req, res) => {
    const { id } = req.params;
    const db = readDB();

    const initialLength = db.investments.length;
    db.investments = db.investments.filter(i => i.id !== parseInt(id));

    if (db.investments.length < initialLength) {
        writeDB(db);
        res.json({ success: true, message: "Investment deleted" });
    } else {
        res.status(404).json({ success: false, message: "Investment not found" });
    }
});

// Delete Savings (Admin only)
app.delete('/api/savings/:id', (req, res) => {
    const { id } = req.params;
    const db = readDB();

    const initialLength = db.savings.length;
    db.savings = db.savings.filter(s => s.id !== parseInt(id));

    if (db.savings.length < initialLength) {
        writeDB(db);
        res.json({ success: true, message: "Savings deleted" });
    } else {
        res.status(404).json({ success: false, message: "Entry not found" });
    }
});

// Add Loan (Admin only)
app.post('/api/loans', (req, res) => {
    const { userId, amount, date, interestRate, status } = req.body;
    const db = readDB();

    const newId = (db.loans && db.loans.length > 0 ? Math.max(...db.loans.map(l => l.id)) : 0) + 1;
    const newLoan = {
        id: newId,
        userId: parseInt(userId),
        amount: parseFloat(amount),
        date,
        interestRate: parseFloat(interestRate) || 0,
        status: status || 'active'
    };

    if (!db.loans) db.loans = [];
    db.loans.push(newLoan);
    writeDB(db);
    res.json({ success: true, message: "Loan added", loan: newLoan });
});

// Edit Loan (Admin only)
app.put('/api/loans/:id', (req, res) => {
    const { id } = req.params;
    const { userId, amount, date, interestRate, status } = req.body;
    const db = readDB();

    const index = db.loans.findIndex(l => l.id === parseInt(id));
    if (index !== -1) {
        db.loans[index] = {
            ...db.loans[index],
            userId: parseInt(userId),
            amount: parseFloat(amount),
            date,
            interestRate: parseFloat(interestRate),
            status
        };
        writeDB(db);
        res.json({ success: true, message: "Loan updated" });
    } else {
        res.status(404).json({ success: false, message: "Loan not found" });
    }
});

// Delete Loan (Admin only)
app.delete('/api/loans/:id', (req, res) => {
    const { id } = req.params;
    const db = readDB();

    if (!db.loans) return res.status(404).json({ success: false, message: "No loans found" });

    const initialLength = db.loans.length;
    db.loans = db.loans.filter(l => l.id !== parseInt(id));

    if (db.loans.length < initialLength) {
        writeDB(db);
        res.json({ success: true, message: "Loan deleted" });
    } else {
        res.status(404).json({ success: false, message: "Loan not found" });
    }
});

const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
    console.error('Server error:', err);
});

process.on('exit', (code) => {
    console.log(`Process exiting with code: ${code}`);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});
