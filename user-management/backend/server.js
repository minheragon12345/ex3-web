require("dotenv").config({ quiet: true });
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const uri = process.env.MONGO_URI;
const PORT = process.env.PORT || 3001;

if (!uri) {
  console.error("Missing MONGO_URI environment variable. Set it in .env (local) or in Render Environment Variables.");
  process.exit(1);
}

mongoose.set("strictQuery", true);

mongoose
  .connect(uri)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB Error:", err);
  });

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Tên là bắt buộc"],
    trim: true,
    minlength: 2
  },
  age: {
    type: Number,
    required: [true, "Tuổi là bắt buộc"],
    min: [0, "Tuổi phải >= 0"]
  },
  email: {
    type: String,
    required: [true, "Email là bắt buộc"],
    trim: true,
    lowercase: true,
    unique: true
  },
  address: {
    type: String,
    default: ""
  }
});

const User = mongoose.model("User", UserSchema);

app.get("/api/users", async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 5;
    const search = (req.query.search || "").trim();
    const filter = {};
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [{ name: regex }, { email: regex }, { address: regex }];
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);
    const totalPages = Math.ceil(total / limit) || 1;
    res.json({ data, total, page, totalPages });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/api/users", async (req, res) => {
  try {
    const payload = {
      name: (req.body.name || "").trim(),
      age: req.body.age,
      email: (req.body.email || "").trim(),
      address: req.body.address ? req.body.address.trim() : ""
    };
    const user = new User(payload);
    await user.save();
    res.status(201).json({ message: "Tạo người dùng thành công", user });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "Email đã tồn tại" });
    }
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/users/:id", async (req, res) => {
  try {
    const payload = {
      name: (req.body.name || "").trim(),
      age: req.body.age,
      email: (req.body.email || "").trim(),
      address: req.body.address ? req.body.address.trim() : ""
    };
    const updatedUser = await User.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!updatedUser) {
      return res.status(404).json({ error: "Không tìm thấy người dùng" });
    }
    res.json({ message: "Cập nhật người dùng thành công", user: updatedUser });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "Email đã tồn tại" });
    }
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/users/:id", async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) {
      return res.status(404).json({ error: "Không tìm thấy người dùng" });
    }
    res.json({ message: "Xóa người dùng thành công" });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
