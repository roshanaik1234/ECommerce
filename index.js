import express from 'express';
import cors from 'cors';
import {connectDB} from "./config/db.js";
import dotenv from "dotenv"
import OpenAI from "openai";
import jwt from "jsonwebtoken";

dotenv.config();
const app = express();
console.log("process.env.PORT",process.env.PORT)
const PROT = process.env.PORT || 5000;
const API_KEY = process.env.OPENAI_API_KEY;
app.use(cors()); 
app.use(express.json());
let db;



app.get('/', async (req, res) => {
  try {
    const usersCollection = db.collection('Products');
    const users = await usersCollection.find({}).toArray();
    res.json({
      Success:"true",
      data:users
    })
  } catch (err) {
    console.error("Failed to fetch users:", err);
    res.status(500).send("Database connection or query error");
  }
});


app.post("/submit", async (req, res) => {
  try {
      const { email, name, contact } = req.body;
    const existingUser = await db.collection("UserDetails").findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already exists",
      });
    }

    // Insert new user
    const result = await db.collection("UserDetails").insertOne(req.body);
    res.status(201).json({
      success: true,
      message: "User added successfully",
      id: result.insertedId,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const usersCollection = db.collection("UserDetails");

    const user = await usersCollection.findOne({
      email: email,
      password: password
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid Email or Password"
      });
    }

        const token = jwt.sign(
      {
        id: user._id,
        email: user.email
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      success: true,
      message: "Login Successful",
      token,
      user: {
        name: user.name,
        email: user.email,
        contact: user.contact
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server Error"
    });
  }
});

async function startServer() {
  try {
        db = await connectDB();

    app.listen(PROT, () => {
      console.log("Server running on port",PROT);
    });
  } catch (err) {
    console.error("Failed to connect MongoDB:", err);
  }
}

startServer();
