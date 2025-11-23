const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'ecounity_secret_key_2024_secure';

// Middleware - CORS configuration for local development
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Add request logging
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`, req.body ? JSON.stringify(req.body).substring(0, 100) : '');
    next();
});

// In-memory database
let users = [];
let initiatives = [];
let posts = [];

// Middleware to verify token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) return res.status(401).json({ error: 'Access denied' });
    
    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (err) {
        res.status(400).json({ error: 'Invalid token' });
    }
};

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        if (!name || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        const existingUser = users.find(u => u.email === email);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const user = {
            id: Date.now().toString(),
            name,
            email,
            password: hashedPassword,
            joinedDate: new Date().toISOString(),
            initiativesCount: 0,
            impactPoints: 0
        };
        
        users.push(user);
        
        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
        
        console.log('✅ User registered:', user.email);
        
        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                joinedDate: user.joinedDate,
                initiativesCount: user.initiativesCount,
                impactPoints: user.impactPoints
            }
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        const user = users.find(u => u.email === email);
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET);
        
        console.log('✅ User logged in:', user.email);
        
        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                joinedDate: user.joinedDate,
                initiativesCount: user.initiativesCount,
                impactPoints: user.impactPoints
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        joinedDate: user.joinedDate,
        initiativesCount: user.initiativesCount,
        impactPoints: user.impactPoints
    });
});

// ==================== INITIATIVES ROUTES ====================

app.get('/api/initiatives', (req, res) => {
    const initiativesWithUsers = initiatives.map(initiative => {
        const creator = users.find(u => u.id === initiative.creatorId);
        return {
            ...initiative,
            creatorName: creator ? creator.name : 'Unknown'
        };
    });
    res.json(initiativesWithUsers);
});

app.post('/api/initiatives', authenticateToken, (req, res) => {
    try {
        const { title, description, category, location, targetDate } = req.body;
        
        if (!title || !description || !category || !location || !targetDate) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        
        const initiative = {
            id: Date.now().toString(),
            title,
            description,
            category,
            location,
            targetDate,
            creatorId: req.user.id,
            participants: [req.user.id],
            status: 'active',
            createdAt: new Date().toISOString()
        };
        
        initiatives.push(initiative);
        
        const user = users.find(u => u.id === req.user.id);
        if (user) {
            user.initiativesCount++;
            user.impactPoints += 10;
        }
        
        const creator = users.find(u => u.id === initiative.creatorId);
        res.json({
            ...initiative,
            creatorName: creator ? creator.name : 'Unknown'
        });
    } catch (err) {
        console.error('Create initiative error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/initiatives/:initiativeId/join', authenticateToken, (req, res) => {
    try {
        const initiativeId = req.params.initiativeId;
        const initiative = initiatives.find(i => i.id === initiativeId);
        
        if (!initiative) {
            return res.status(404).json({ error: 'Initiative not found' });
        }
        
        if (initiative.participants.includes(req.user.id)) {
            return res.status(400).json({ error: 'Already joined' });
        }
        
        initiative.participants.push(req.user.id);
        
        const user = users.find(u => u.id === req.user.id);
        if (user) {
            user.impactPoints += 5;
        }
        
        res.json({ message: 'Joined successfully', participants: initiative.participants.length });
    } catch (err) {
        console.error('Join initiative error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== POSTS ROUTES ====================

app.get('/api/posts', (req, res) => {
    const postsWithUsers = posts.map(post => {
        const author = users.find(u => u.id === post.authorId);
        return {
            ...post,
            authorName: author ? author.name : 'Unknown'
        };
    });
    res.json(postsWithUsers);
});

app.post('/api/posts', authenticateToken, (req, res) => {
    try {
        const { content } = req.body;
        
        if (!content) {
            return res.status(400).json({ error: 'Content is required' });
        }
        
        const post = {
            id: Date.now().toString(),
            content,
            authorId: req.user.id,
            likes: [],
            comments: [],
            createdAt: new Date().toISOString()
        };
        
        posts.push(post);
        
        const author = users.find(u => u.id === post.authorId);
        res.json({
            ...post,
            authorName: author ? author.name : 'Unknown'
        });
    } catch (err) {
        console.error('Create post error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/posts/:postId/like', authenticateToken, (req, res) => {
    try {
        const postId = req.params.postId;
        const post = posts.find(p => p.id === postId);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        
        const likeIndex = post.likes.indexOf(req.user.id);
        
        if (likeIndex > -1) {
            post.likes.splice(likeIndex, 1);
        } else {
            post.likes.push(req.user.id);
        }
        
        res.json({ likes: post.likes.length, liked: likeIndex === -1 });
    } catch (err) {
        console.error('Like post error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/posts/:postId/comment', authenticateToken, (req, res) => {
    try {
        const { content } = req.body;
        const postId = req.params.postId;
        
        if (!content) {
            return res.status(400).json({ error: 'Content is required' });
        }
        
        const post = posts.find(p => p.id === postId);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        
        const user = users.find(u => u.id === req.user.id);
        
        const comment = {
            id: Date.now().toString(),
            content,
            authorId: req.user.id,
            authorName: user ? user.name : 'Unknown',
            createdAt: new Date().toISOString()
        };
        
        post.comments.push(comment);
        
        res.json(comment);
    } catch (err) {
        console.error('Add comment error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== STATS ROUTE ====================

app.get('/api/stats', (req, res) => {
    res.json({
        totalUsers: users.length,
        totalInitiatives: initiatives.length,
        activePosts: posts.length,
        totalImpact: users.reduce((sum, user) => sum + user.impactPoints, 0)
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        message: 'EcoUnity API is running',
        timestamp: new Date().toISOString()
    });
});

app.get('/api', (req, res) => {
    res.json({ 
        message: 'EcoUnity API',
        version: '1.0.0',
        endpoints: {
            auth: ['/api/auth/register', '/api/auth/login', '/api/auth/me'],
            initiatives: ['/api/initiatives', '/api/initiatives/:id/join'],
            posts: ['/api/posts', '/api/posts/:id/like', '/api/posts/:id/comment'],
            stats: ['/api/stats']
        }
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// For local development
const PORT = process.env.PORT || 3000;

if (require.main === module) {
    // Only listen if running directly, not when imported by Vercel
    app.listen(PORT, () => {
        console.log(`🌍 EcoUnity server running on http://localhost:${PORT}`);
        console.log(`📊 API health check: http://localhost:${PORT}/api/health`);
    });
}

module.exports = app; // for Vercel deployment
