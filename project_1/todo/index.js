
import express from "express";
import "dotenv/config";
import mongoose from "mongoose";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const app = express();

app.set("view engine", "ejs");

app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

const todoSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        default: "",
        trim: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
});

const Todo = mongoose.model("Todo", todoSchema);

// Read
app.get("/", async (req, res) => {
    const todos = await Todo.find();
    res.render("index", { todos });
});

// Create
app.post("/todo", async (req, res) => {
    await Todo.create({
        title: req.body.title?.trim(),
        description: req.body.description?.trim(),
    });

    res.redirect("/");
});

// Update
app.post("/todo/:id", async (req, res) => {
    try {
        await Todo.findByIdAndUpdate(req.params.id, {
            title: req.body.title?.trim(),
            description: req.body.description?.trim(),
        });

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

// MongoDB Connection
mongoose.connect(process.env.MONGO_URL)
    .then(() => {
        console.log("Connected to database");

        app.listen(4000, () => {
            console.log("Server is running at http://localhost:4000");
        });
    })
    .catch(err => {
        console.error("Error connecting to database:", err);
    });
