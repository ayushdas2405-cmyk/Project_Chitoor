require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" })); // Supports base64 tree photos
app.use(express.static("public"));       // Serves public/web.html

const client = new MongoClient(process.env.MONGO_URI);
let treesCol, photosCol;

async function start() {
  await client.connect();
  const db = client.db("project_chitoor");
  treesCol = db.collection("trees");
  photosCol = db.collection("photos");
  await treesCol.createIndex({ id: 1 }, { unique: true });
  await photosCol.createIndex({ id: 1 }, { unique: true });
  console.log("Connected to MongoDB Atlas");

  app.listen(process.env.PORT || 3000, () => {
    console.log(`Server running at http://localhost:${process.env.PORT || 3000}/web.html`);
  });
}

// Get all trees
app.get("/api/trees", async (req, res) => {
  const trees = await treesCol.find({}, { projection: { _id: 0 } }).toArray();
  res.json(trees);
});

// Bulk-seed or save a single tree (upsert by tree ID)
app.put("/api/trees/:id", async (req, res) => {
  const tree = req.body;
  await treesCol.updateOne({ id: req.params.id }, { $set: tree }, { upsert: true });
  res.json({ ok: true });
});

// Get a tree's photo
app.get("/api/photos/:id", async (req, res) => {
  const photo = await photosCol.findOne({ id: req.params.id }, { projection: { _id: 0 } });
  res.json(photo || null);
});

// Save or replace a tree's photo
app.put("/api/photos/:id", async (req, res) => {
  const photo = req.body;
  await photosCol.updateOne({ id: req.params.id }, { $set: photo }, { upsert: true });
  res.json({ ok: true });
});

start().catch(console.error);
