import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

/* this code have something weird thing when i send to task simontennously i got one of them a error 
when seach on google i see there is pool and client are different to fix that i use pool */
const db = new pg.Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
  max: 10,
});

db.on("error", (error) => {
  console.log("error comes from db.js :", error);
});

export default db;
