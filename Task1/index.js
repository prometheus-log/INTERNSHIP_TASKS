//Creating a hello API at first 
require("dotenv").config();

const app=require("./app");

const PORT=process.env.PORT || 3000;

app.listen(app.PORT,()=>{
    console.log(`Server is running on port:${PORT}`);
});
