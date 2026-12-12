"use strict";

const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");

const authRoutes = require("../backend/routes/authRoutes");
const adminRoutes = require("../backend/routes/adminRoutes");
const userRoutes = require("../backend/routes/userRoutes");

const roomRouters = require("../backend/routes/roomRoutes");
const categoryRouters = require("../backend/routes/categoryRoutes");
const ticketRoutes = require("../backend/routes/ticketRoutes");

dotenv.config();

const app = express();


app.use(express.json());
app.use(cors({
    origin: process.env.FRONTEND_URL,
    allowedHeaders: ['Content-Type', 'Authorization']

}));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes)


app.use("/api/rooms", roomRouters);
app.use("/api/category", categoryRouters);
app.use("/api/ticket", ticketRoutes);


const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Szerver fut a ${PORT} porton`);
});