const db=require("./db");

const insert_users=db.prepare(
    "INSERT OR IGNORE INTO users(id,name,email,role) VALUES (?,?,?,?)"
)

insert_users.run(1, "Aman Sharma", "aman@example.com", "Backend developer");
insert_users.run(2, "Riya Gupta", "riya@example.com", "Frontend developer");
insert_users.run(3, "Karan Mehta", "karan@example.com", "DB Designer");
insert_users.run(4, "Neha Gupta", "neha@example.com", "Tester");


const insert_task=db.prepare(
    "INSERT OR  IGNORE INTO  tasks( id,title,priority) VALUES (?,?,?)"
)

insert_task.run(101, "Construct Login Page Authentication", "high");
insert_task.run(102, "Dashboard UI design", "medium");
insert_task.run(103, "Write API Testing Code", "low");
insert_task.run(104, "Database schema review", "high");

console.log(db.prepare("SELECT * from tasks").all(),db.prepare("SELECT * from users").all());