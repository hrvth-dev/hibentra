"use strict";

const { Sequelize } = require("sequelize");
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const host = process.env.DB_HOST;

const isLocalHost =
    !host || host === "localhost" || host === "127.0.0.1";

const useSsl =
    process.env.DB_SSL !== undefined
        ? process.env.DB_SSL === "true"
        : !isLocalHost;

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host,
        port: Number(process.env.DB_PORT || 3306),
        dialect: "mysql",
        logging: false,
        dialectOptions: useSsl
            ? {
                  ssl: {
                      minVersion: "TLSv1.2",
                      rejectUnauthorized: true
                  }
              }
            : {}
    }
);

module.exports = sequelize;