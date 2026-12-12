import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// instantiate express
const app = express();

// config ejs (absolute paths so it also works on Vercel)
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

// ---------- Database ----------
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

// Reuse one connection (important on Vercel, where the app runs as a serverless function)
let dbPromise;
function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!dbPromise) {
    dbPromise = mongoose.connect(process.env.MONGO_URI).catch((err) => {
      dbPromise = null; // allow retry on the next request
      throw err;
    });
  }
  return dbPromise;
}

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error(`${err}: error while connecting to database`);
    res.status(500).send("Database connection failed");
  }
});

// escape user input so it is treated as plain text inside a RegExp
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- Routes ----------

// 1. Read all (+ search by title or description using ?q=...)
app.get("/", async (req, res) => {
  try {
    const q = String(req.query.q ?? "").trim();

    let filter = {};
    if (q) {
      const regex = new RegExp(escapeRegex(q), "i");
      filter = { $or: [{ title: regex }, { description: regex }] };
    }

    const todos = await Todo.find(filter).sort({ date: -1 });
    res.render("home", { todos, q });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading todos");
  }
});

// 2. Create
app.post("/todo", async (req, res) => {
  try {
    await Todo.create({
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
    });
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(400).send("Error creating todo (title is required)");
  }
});

// 3. Update
app.post("/todo/:id", async (req, res) => {
  try {
    await Todo.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title?.trim(),
        description: req.body.description?.trim(),
      },
      { runValidators: true },
    );
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating todo");
  }
});

// 4. Delete
app.delete("/todo/:id", async (req, res) => {
  try {
    await Todo.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// Locally: start the server. On Vercel: just export the app (Vercel runs it).
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`Server is running at http://localhost:${PORT}`));
}

export default app;