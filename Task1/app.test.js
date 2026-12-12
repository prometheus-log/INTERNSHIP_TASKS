// Tests ke liye real DB nahi, RAM wala temporary DB use hota hai.
// Ye line require se PEHLE honi chahiye, warna db.js asli file khol dega.
process.env.DB_PATH = ":memory:";

// supertest: bina server start kiye app ko fake HTTP requests bhejta hai
const request = require("supertest");
const app = require("./app");
const db = require("./db");

// Har test se pehle DB ko fresh state mein laata hai, taaki tests ek doosre ko disturb na karein.
// Pehle tasks delete hote hain, phir users (foreign key ki wajah se yahi order chahiye).
// Phir 4 users (id 1-4) aur 4 tasks (id 101-104) wapas insert hote hain.
beforeEach(() => {
    db.prepare("DELETE FROM tasks").run();
    db.prepare("DELETE FROM users").run();

    const insertUser = db.prepare(
        "INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)"
    );
    insertUser.run(1, "Aman Sharma", "aman@example.com", "Backend developer");
    insertUser.run(2, "Riya Gupta", "riya@example.com", "Frontend developer");
    insertUser.run(3, "Karan Mehta", "karan@example.com", "DB Designer");
    insertUser.run(4, "Neha Gupta", "neha@example.com", "Tester");

    const insertTask = db.prepare(
        "INSERT INTO tasks (id, title, priority) VALUES (?, ?, ?)"
    );
    insertTask.run(101, "Construct Login Page Authentication", "high");
    insertTask.run(102, "Dashboard UI design", "medium");
    insertTask.run(103, "Write API Testing Code", "low");
    insertTask.run(104, "Database schema review", "high");
});

// Happy path: valid task aur valid user par 200 aana chahiye aur assignedTo set hona chahiye
test("valid assign returns 200", async () => {
    const res = await request(app)
        .post("/tasks/101/assign")
        .send({ userID: 2 });

    expect(res.status).toBe(200);
    expect(res.body.task.assignedTo).toBe(2);
});

// Validation: body mein userID nahi hai to 400 (Bad Request)
test("missing userID returns 400", async () => {
    const res = await request(app)
        .post("/tasks/101/assign")
        .send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("userID must be a number");
});

// Invalid reference: aisa task jo exist nahi karta, 404
test("unknown task returns 404", async () => {
    const res = await request(app)
        .post("/tasks/999/assign")
        .send({ userID: 2 });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Task Not Found");
});

// Invalid reference: aisa user jo exist nahi karta, 404
test("unknown user returns 404", async () => {
    const res = await request(app)
        .post("/tasks/101/assign")
        .send({ userID: 99 });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("User Not Found");
});

// Business rule 1: pehli request sirf setup hai (task 101 ko user 2 ko diya).
// Doosri request mein wahi task user 3 ko dene par 409 (Conflict) aana chahiye.
test("already assigned task returns 409", async () => {
    await request(app).post("/tasks/101/assign").send({ userID: 2 });

    const res = await request(app)
        .post("/tasks/101/assign")
        .send({ userID: 3 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Task already assigned");
});

// Business rule 2: user 2 ke paas task 101 pehle se hai.
// Use dusra task (102) dene par 409 aana chahiye.
test("user who already has a task returns 409", async () => {
    await request(app).post("/tasks/101/assign").send({ userID: 2 });

    const res = await request(app)
        .post("/tasks/102/assign")
        .send({ userID: 2 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("User already has a task");
});

// Persistence check: response ke alawa DB mein bhi assignment sach mein save hua ya nahi
test("assignment is saved in the database", async () => {
    await request(app).post("/tasks/101/assign").send({ userID: 2 });

    const row = db.prepare("SELECT assignedTo FROM tasks WHERE id = 101").get();
    expect(row.assignedTo).toBe(2);
});