const express = require("express");
const mongoose = require("mongoose");

const path = require("path");
const app = express();

app.use(express.json());
app.use(express.static(__dirname));

mongoose
  .connect("mongodb://localhost:27017/interviewDB")
  .then(() => {
    console.log("Connected to mongo");
    //seedDropdowns();
  })
  .catch((err) => console.error("Database connection failed:", err));

const txSchema = new mongoose.Schema({
  transactionDate: { type: String, required: true },
  customer: { type: String, required: true },
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  memo: String,
  class: String,
  location: String,
  createdAt: { type: Date, default: Date.now },
});

const Transaction = mongoose.model("Transaction", txSchema);

const dropdownSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    unique: true,
  },
  values: {
    type: [String],
    default: [],
  },
});

const DropdownOption = mongoose.model("DropdownOption", dropdownSchema);

async function seedDropdowns() {
  const defaults = [
    {
      type: "customer",
      values: ["Acme Corp", "Tech Solutions Inc", "Global Ventures"],
    },
    {
      type: "category",
      values: ["Office Supplies", "Travel", "Utilities", "Software"],
    },
    {
      type: "class",
      values: ["Marketing", "Operations", "Sales", "IT"],
    },
    {
      type: "location",
      values: ["New York Office", "London Office", "Remote"],
    },
  ];

  for (const item of defaults) {
    const exists = await DropdownOption.findOne({ type: item.type });
    if (!exists) {
      await DropdownOption.create(item);
      console.log(`Seeded dropdown: ${item.type}`);
    } else {
      console.log(`Dropdown already exists, skipping: ${item.type}`);
    }
  }
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "form.html"));
});

app.post("/api/transactions", async (req, res) => {
  try {
    const { transactionDate, customer, amount, category } = req.body;
    if (!transactionDate || !customer || amount == null || !category) {
      return res
        .status(400)
        .json({ success: false, error: "Missing required fields" });
    }
    const record = new Transaction(req.body);
    await record.save();
    return res.status(201).json({
      success: true,
      message: "Record created successfully",
    });
  } catch (error) {
    console.error("Error handling submission:", error);
    return res.status(500).json({
      success: false,
      error: "Server failed to process entry",
    });
  }
});

app.patch("/api/transactions/:id", async (req, res) => {
  try {
    const updated = await Transaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      { returnDocument: "after" },
    );

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, error: "Transaction not found" });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating transaction:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to update transaction" });
  }
});

app.get("/api/transactions", async (req, res) => {
  try {
    const transactions = await Transaction.find();
    return res.status(200).json({ success: true, data: transactions });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to fetch transactions" });
  }
});

app.get("/api/options", async (req, res) => {
  try {
    const allOptions = await DropdownOption.find();
    const result = {};
    allOptions.forEach((doc) => {
      result[doc.type] = doc.values;
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Error fetching options:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to fetch options" });
  }
});

app.post("/api/options/:type", async (req, res) => {
  try {
    const { type } = req.params;
    const { value } = req.body;
    if (!value || value.trim() === "") {
      return res
        .status(400)
        .json({ success: false, error: "Value cannot be empty" });
    }
    const updated = await DropdownOption.findOneAndUpdate(
      { type: type },
      { $addToSet: { values: value.trim() } },
      { upsert: true, returnDocument: "after" },
    );

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error("Error adding option:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to add option" });
  }
});

app.delete("/api/transactions/:id", async (req, res) => {
  try {
    const deleted = await Transaction.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, error: "Transaction not found" });
    }
    return res
      .status(200)
      .json({ success: true, message: "Transaction deleted" });
  } catch (error) {
    console.error("Error deleting transaction:", error);
    return res
      .status(500)
      .json({ success: false, error: "Failed to delete transaction" });
  }
});

app.listen(3000, () => console.log(`Server running on port 3000`));
