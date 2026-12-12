
import express from "express";
import mongoose from "mongoose";
import path from "node:path";

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "views"));

app.use(express.static(path.join(process.cwd(), "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const todoSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: "",
        trim: true
    },
    date: {
        type: Date,
        default: Date.now
    }
});

const Todo = mongoose.models.Todo ||
    mongoose.model("Todo", todoSchema);

let connectionPromise;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.MONGO_URL)
            .catch(err => {
                connectionPromise = null;
                throw err;
            });
    }

    await connectionPromise;
}

app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error("MongoDB connection error:", err);
        res.status(500).send("Database connection failed");
    }
});

// Read
app.get("/", async (req, res) => {
    try {
        const todos = await Todo.find();
        res.render("index", { todos });
    } catch (err) {
        console.error(err);
        res.status(500).send("Error loading todos");
    }
});

// Create
app.post("/todo", async (req, res) => {
    try {
        await Todo.create({
            title: req.body.title?.trim(),
            description: req.body.description?.trim()
        });

        res.redirect("/");
    } catch (err) {
        console.error(err);
        res.status(500).send("Error creating todo");
    }
});

// Update
app.post("/todo/:id", async (req, res) => {
    try {
        await Todo.findByIdAndUpdate(req.params.id, {
            title: req.body.title?.trim(),
            description: req.body.description?.trim()
        }, { runValidators: true });

        res.redirect("/");
    } catch (err) {
        console.error(err);
        res.status(500).send("Error updating todo");
    }
});

// Delete
app.delete("/todo/:id", async (req, res) => {
    try {
        await Todo.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false });
    }
});

export default app;
