const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");

const User = require("./models/User");
const Message = require("./models/Message");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// ================= MIDDLEWARE =================

app.use(express.static("public"));
app.use(express.json());

// ================= MONGODB =================

mongoose.connect("mongodb://127.0.0.1:27017/chatapp")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// ================= USERS =================

let users = {};
let onlineUsers = {};

// ================= REGISTER =================

app.post("/register", async (req, res) => {

    const { username, password } = req.body;

    const checkUser = await User.findOne({ username });

    if(checkUser){

        return res.json({
            success:false,
            message:"Username đã tồn tại"
        });
    }

    const newUser = new User({
        username,
        password
    });

    await newUser.save();

    res.json({
        success:true,
        message:"Đăng ký thành công"
    });
});

// ================= LOGIN =================

app.post("/login", async (req, res) => {

    const { username, password } = req.body;

    const user = await User.findOne({
        username,
        password
    });

    if(!user){

        return res.json({
            success:false,
            message:"Sai tài khoản hoặc mật khẩu"
        });
    }

    // chống login nhiều nơi
    if(onlineUsers[username]){

        return res.json({
            success:false,
            message:"Tài khoản đang đăng nhập ở nơi khác"
        });
    }

    res.json({
        success:true,
        message:"Đăng nhập thành công"
    });
});

// ================= LOAD CHAT HISTORY =================

app.get("/messages/:user1/:user2", async (req, res) => {

    const { user1, user2 } = req.params;

    const messages = await Message.find({

        $or:[

            {
                sender:user1,
                receiver:user2
            },

            {
                sender:user2,
                receiver:user1
            }
        ]
    });

    res.json(messages);
});

// ================= SOCKET =================

io.on("connection", (socket) => {

    console.log("Có user kết nối");

    // JOIN
    socket.on("join", (username) => {

        users[socket.id] = username;

        onlineUsers[username] = socket.id;

        io.emit("onlineUsers", users);

        io.emit("userJoined", username);
    });

    // PRIVATE MESSAGE
    socket.on("privateMessage", async (data) => {

        const newMessage = new Message({

            sender: users[socket.id],

            receiver: data.receiverName,

            message: data.message
        });

        await newMessage.save();

        // gửi cho người nhận
        io.to(data.to).emit("message", {

            sender: users[socket.id],

            message: data.message,

            time: new Date().toLocaleTimeString()
        });

        // gửi lại cho chính mình
        socket.emit("myMessage", {

            sender: users[socket.id],

            message: data.message,

            time: new Date().toLocaleTimeString()
        });
    });

    // DISCONNECT
    socket.on("disconnect", () => {

        const username = users[socket.id];

        delete users[socket.id];

        delete onlineUsers[username];

        io.emit("onlineUsers", users);

        if(username){

            io.emit("userLeft", username);
        }

        console.log(username + " đã thoát");
    });

});

// ================= SERVER =================

server.listen(3000, () => {

    console.log("Server chạy tại http://localhost:3000");
});