const express = require('express');
const path = require('path');
const app = require('./api/index');

const PORT = process.env.PORT || 3000;

// Serve static public frontend
app.use(express.static(path.join(__dirname, 'public')));

// Serve index.html for non-API routes
app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
});

app.listen(PORT, () => {
    console.log('🌍 ====================================');
    console.log(`✅ EcoUnity server is running!`);
    console.log(`📱 Frontend: http://localhost:${PORT}`);
    console.log(`🔧 API: http://localhost:${PORT}/api`);
    console.log('🌍 ====================================');
});
