import express from "express";

const app = express();
app.use(express.json());

// In-memory store (resets on restart)
const posts = [];
let nextId = 1;

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

function isNonEmptyString(v) {
    return typeof v === "string" && v.trim().length > 0;
}

function normalizeTags(tags) {
    if (!Array.isArray(tags)) return [];
    return tags.map((t) => (typeof t === "string" ? t.trim() : "")).filter(Boolean);
}

function validatePostBody(body, isPatch = false) {
    const errors = [];

    if (!isPatch || body?.title !== undefined) {
    if (!isNonEmptyString(body?.title)) errors.push("title is required");
    }

    if (!isPatch || body?.content !== undefined) {
        if (!isNonEmptyString(body?.content)) errors.push("content is required");
    }

    if (!isPatch || body?.category !== undefined) {
        if (!isNonEmptyString(body?.category)) errors.push("category is required");
    }

    let tags = [];
    if (!isPatch || body?.tags !== undefined) {
        if (!Array.isArray(body?.tags)) {
        errors.push("tags must be an array of strings");
        } else {
        tags = normalizeTags(body.tags);
        if (tags.length === 0) errors.push("tags must contain at least one non-empty string");
        }
    }

    return { errors, tags };
}

function parseIdParam(req, res) {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
        res.status(400).json({ error: "Invalid post ID" });
        return null;
    }
    return id;
}

// List posts with pagination
app.get("/posts", (req, res) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);

    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    const paginatedPosts = posts.slice(startIndex, endIndex);

    res.status(200).json({
        page,
        limit,
        total: posts.length,
        data: paginatedPosts,
    });
});

// Get one post
app.get("/posts/:id", (req, res) => {
    const id = parseIdParam(req, res);
    if (id === null) return;

    const post = posts.find((p) => p.id === id);
    if (!post) return res.status(404).json({ error: "Post not found" });
    res.status(200).json(post);
});

// Create post
app.post("/posts", (req, res) => {
    const { errors, tags } = validatePostBody(req.body, false);
    if (errors.length) return res.status(400).json({ errors });

    const now = new Date().toISOString();
    const post = {
        id: nextId++,
        title: req.body.title.trim(),
        content: req.body.content.trim(),
        category: req.body.category.trim(),
        tags,
        createdAt: now,
        updatedAt: now,
    };

    posts.unshift(post);
    res.status(201).json(post);
});

// Replace post (full update)
app.put("/posts/:id", (req, res) => {
    const id = parseIdParam(req, res);
    if (id === null) return;

    const post = posts.find((p) => p.id === id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const { errors, tags } = validatePostBody(req.body, false);
    if (errors.length) return res.status(400).json({ errors });

    post.title = req.body.title.trim();
    post.content = req.body.content.trim();
    post.category = req.body.category.trim();
    post.tags = tags;
    post.updatedAt = new Date().toISOString();

    res.status(200).json(post);
});

// Update post
app.patch("/posts/:id", (req, res) => {
    const id = parseIdParam(req, res);
    if (id === null) return;

    const post = posts.find((p) => p.id === id);
    if (!post) return res.status(404).json({ error: "Post not found" });

    const { errors, tags } = validatePostBody(req.body, true);
    if (errors.length) return res.status(400).json({ errors });

    if (req.body.title !== undefined) post.title = req.body.title.trim();
    if (req.body.content !== undefined) post.content = req.body.content.trim();
    if (req.body.category !== undefined) post.category = req.body.category.trim();
    if (req.body.tags !== undefined) post.tags = tags;

    post.updatedAt = new Date().toISOString();
    res.status(200).json(post);
});

// Delete post
app.delete("/posts/:id", (req, res) => {
    const id = parseIdParam(req, res);
    if (id === null) return;

    const idx = posts.findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: "Post not found" });
    posts.splice(idx, 1);
    res.status(204).send();
});

app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
});