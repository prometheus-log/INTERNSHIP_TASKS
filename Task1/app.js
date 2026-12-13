// Express framework import kar rahe hain (API banane ke liye)
const express = require("express");
// SQLite database ka connection (db.js se aa raha hai)
const db = require("./db");

// Express app banaya, saare routes isi par judenge
const app = express();
// Incoming JSON body ko padhne ke liye middleware (req.body isi se milta hai)
app.use(express.json());

// Home route: live link browser mein kholne par "Cannot GET /" na dikhe,
// isliye ek chhota welcome message aur endpoints ki list return karte hain.
app.get("/" , (request,response)=>{
    response.json({
        message:"Task Assignment API is running!",
        endpoints:["GET /health" , "GET /users" , "GET /tasks" , "POST /tasks/:taskID/assign"],
    });
});

// Health check: server chal raha hai ya nahi, ye batata hai
app.get("/health", (request, response) => {
    response.json({ status: "ok" });
});

// Saare users ki list return karta hai
app.get("/users", (request, response) => {
    // .all() = table ki saari rows ka array
    const users = db.prepare("SELECT * from users").all();
    response.json(users);
});

// Saare tasks ki list return karta hai
app.get("/tasks", (request, response) => {
    const tasks = db.prepare("SELECT * from tasks").all();
    response.json(tasks);
});

// Task ko user ko assign karne wala main endpoint
// URL mein taskID, body mein userID aata hai
app.post("/tasks/:taskID/assign", (request, response) => {
    // URL se aayi value string hoti hai, isliye Number() se convert kiya
    let taskID = Number(request.params.taskID);
    // Request body se userID liya
    let userID = request.body.userID;

    // Validation: userID number hona chahiye, warna 400 (Bad Request)
    if (typeof userID !== "number") {
        return response.status(400).json({ error: "userID must be a number" });
    }

    // DB se task dhundo (.get() = ek row, nahi mili to undefined)
    let task = db.prepare("SELECT * FROM tasks WHERE id=?").get(taskID);

    // Task exist nahi karta to 404 (Not Found)
    if (!task) {
        return response.status(404).json({ error: "Task Not Found" });
    }

    // DB se user dhundo
    let user = db.prepare("SELECT * FROM users WHERE id=?").get(userID);
    // User exist nahi karta to 404
    if (!user) {
        return response.status(404).json({ error: "User Not Found" });
    }

    // Business rule 1: task pehle se kisi ko assigned hai to 409 (Conflict)
    if (task.assignedTo !== null) {
        return response.status(409).json({ error: "Task already assigned" });
    }

    // Business rule 2: user ke paas pehle se task hai to 409
    if (user.isassigned) {
        return response.status(409).json({ error: "User already has a task" });
    }

    // Saare checks pass: task ko user se jodo aur user ko "busy" mark karo
    db.prepare("UPDATE tasks SET assignedTo=? WHERE id=?").run(userID, taskID);
    db.prepare("UPDATE users SET isassigned=1 WHERE id=?").run(userID);

    // Update ke baad fresh row dobara padhi, taaki response mein naya assignedTo dikhe
    const updatedTask = db.prepare("SELECT * FROM tasks WHERE id=?").get(taskID);
    return response.json({ message: "Task Successfully Assigned", task: updatedTask });
});

// App ko export kiya, taaki index.js (server) aur app.test.js (tests) use kar sakein
module.exports = app;