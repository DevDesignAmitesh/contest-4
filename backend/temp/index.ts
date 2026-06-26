import express, { Request, Response } from "express";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.send("Hello from Express server!");
});

app.listen(port, () => {
  console.log(`HTTP server is running on http://localhost:${port}`);
});
