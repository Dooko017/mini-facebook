import express from "express";
import jsonWebToken from "jsonwebtoken";
import bcrypt from "bcryptjs";

const app = express();
app.use(express.json());

const SECRET = "my_secret_facebook";

const users = [
  {
    name: "Бат",
    email: "bat@mail.mn",
    password: "$2b$10$IVIi3MR3T/dpT/ECcK6I5Oi5Um0Cw.YcNXDO3wNom4y8msC.hxQBq",
  },
  {
    name: "Сараа",
    email: "saraa@mail.mn",
    password: "$2b$10$0kTJfkfR2FigHTgWa1SJNOemtT13nhUNimFjFtBplCtoMuYU3DrzW",
  },
];

let posts = [
  {
    id: 1,
    author: "Бат",
    text: "Сагс тоглох хүн байна уу?",
    likes: [],
  },
  {
    id: 2,
    author: "Сараа",
    text: "Шинэ гитар авлаа",
    likes: [],
  },
];

let nextId = 3;

const logger = (req, res, next) => {
  console.log(req.method, req.url);

  next();
};

app.use(logger);

const checkToken = (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");

  try {
    req.user = jsonWebToken.verify(token, SECRET);
  } catch {
    return res.status(401).json({ errorMessage: "Эхлээд нэвтэрнэ үү" });
  }
  next();
};

app.get("/", (req, res) => {
  res.send("server is working");
});

app.get("/posts", (req, res) => {
  res.status(200).json({ posts });
});

app.post("/posts", checkToken, (req, res) => {
  const { text } = req.body;

  const post = { id: nextId, author: req.user.name, text, likes: [] };

  nextId = nextId + 1;
  posts.push(post);

  res.status(201).json({ post });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = users.find((user) => user.email === email);

  if (!user) {
    return res
      .status(401)
      .json({ errorMessage: "Имэйл эсвэл нууц үг буруу байна" });
  }

  const token = jsonWebToken.sign({ name: user.name }, SECRET, {
    expiresIn: "1h",
  });

  const isSame = await bcrypt.compare(password, user.password);
  if (!isSame) {
    return res.status(401).json({ errorMessage: "нууц үг буруу байна" });
  }

  res.status(200).json({ token });
});

app.delete("/posts/:id", checkToken, (req, res) => {
  const id = Number(req.params.id);

  const post = posts.find((post) => post.id === id);

  if (!post) {
    return res.status(404).json({ errorMessage: "Пост олдсонгүй" });
  }

  if (post.author !== req.user.name) {
    return res.status(403).json({
      errorMessage: "Энэ таны пост биш",
    });
  }

  posts = posts.filter((post) => post.id !== id);
  res.status(200).json({ message: "Пост устлаа" });
});

app.post("/posts/:id/like", checkToken, (req, res) => {
  const id = Number(req.params.id);

  const post = posts.find((post) => post.id === id);

  if (!post) {
    return res.status(404).json({
      errorMessage: "Пост олдсонгүй",
    });
  }
  const userName = req.user.name;

  if (post.likes.includes(userName)) {
    return res.status(400).json({
      errorMessage: "Та like дарсан байна",
    });
  }

  post.likes.push(userName);

  return res.status(200).json({ post });
});

app.put("posts/:id", (req, res) => {
  const id = Number(req.params.id);
  const { text } = req.body;

  const post = posts.find((post) => post.id === id);

  if (!post) {
    return res.status(404).json({
      errorMessage: "Пост олдсонгүй",
    });
  }

  if (post.author !== req.user.name) {
    return res.status(403).json({
      errorMessage: "Энэ таны пост биш",
    });
  }

  post.text = text;

  return res.status(200).json({
    message: "Пост амжилттай засагдлаа",
    post,
  });
});

app.listen(4000, () => {
  console.log(" http://localhost:4000");
});
