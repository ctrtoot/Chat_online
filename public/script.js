
const socket = io();

let currentUser = "";
let selectedUser = null;
let selectedUsername = "";

function showRegister(){

    document.getElementById("loginBox")
    .classList.add("hidden");

    document.getElementById("registerBox")
    .classList.remove("hidden");
}

function showLogin(){

    document.getElementById("registerBox")
    .classList.add("hidden");

    document.getElementById("loginBox")
    .classList.remove("hidden");
}

async function register(){

    const username =
    document.getElementById("registerUsername").value;

    const password =
    document.getElementById("registerPassword").value;

    const res = await fetch("/register", {

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body: JSON.stringify({
            username,
            password
        })
    });

    const data = await res.json();

    alert(data.message);

    if(data.success){

        showLogin();
    }
}

async function login(){

    const username =
    document.getElementById("loginUsername").value;

    const password =
    document.getElementById("loginPassword").value;

    const res = await fetch("/login", {

        method:"POST",

        headers:{
            "Content-Type":"application/json"
        },

        body: JSON.stringify({
            username,
            password
        })
    });

    const data = await res.json();

    if(data.success){

        currentUser = username;

        document.querySelector(".auth-container")
        .style.display = "none";

        document.querySelector(".container")
        .classList.remove("hidden");

        document.getElementById("welcome")
        .innerText = "Xin chào " + username;

        socket.emit("join", username);

    }else{

        alert(data.message);
    }
}
socket.on("onlineUsers", (users) => {

    const usersList = document.getElementById("users");

    usersList.innerHTML = "";

    for(let id in users){

        if(users[id] === currentUser) continue;

        const li = document.createElement("li");

        li.innerText = users[id];

       li.onclick = () => {

    selectedUser = id;

    selectedUsername = users[id];

    document.getElementById("chatWith")
    .innerText = "Đang chat với: " + users[id];

    loadMessages();
};
        usersList.appendChild(li);
    }
});

socket.on("userLeft", (username) => {

    if(!username) return;

    const chatBox = document.getElementById("chatBox");

    chatBox.innerHTML += `
        <div style="text-align:center;color:red;">
            ${username} đã thoát
        </div>
    `;
});

socket.on("join", (username) => {

    users[socket.id] = username;

    io.emit("onlineUsers", users);

    io.emit("userJoined", username);
});

socket.on("userJoined", (username) => {

    const chatBox = document.getElementById("chatBox");

    chatBox.innerHTML += `
        <div style="text-align:center;color:green;">
            ${username} đã tham gia
        </div>
    `;
});

function sendMessage(){

    const message = document.getElementById("message").value;

    if(!selectedUser){
        alert("Hãy chọn user");
        return;
    }

    socket.emit("privateMessage", {
        to:selectedUser,
        receiverName:selectedUsername,
        message:message
    });

    document.getElementById("message").value = "";
}


socket.on("message", (data) => {

    const chatBox = document.getElementById("chatBox");

    chatBox.innerHTML += `
        <div class="message other-message">

            <b>${data.sender}</b>

            <p>${data.message}</p>

            <small>${data.time}</small>

        </div>
    `;

    chatBox.scrollTop = chatBox.scrollHeight;
});


socket.on("myMessage", (data) => {

    const chatBox = document.getElementById("chatBox");

    chatBox.innerHTML += `
        <div class="message my-message">

            <b>You</b>

            <p>${data.message}</p>

            <small>${data.time}</small>

        </div>
    `;

    chatBox.scrollTop = chatBox.scrollHeight;
});

document.addEventListener("keydown", function(e){

    if(e.key === "Enter"){

        // LOGIN
        if(
            document.activeElement.id === "loginUsername" ||
            document.activeElement.id === "loginPassword"
        ){
            login();
        }

        // REGISTER
        else if(
            document.activeElement.id === "registerUsername" ||
            document.activeElement.id === "registerPassword"
        ){
            register();
        }

        // CHAT
        else if(
            document.activeElement.id === "message"
        ){
            sendMessage();
        }
    }
});


async function loadMessages(){

    const res = await fetch(

        `/messages/${currentUser}/${selectedUsername}`
    );

    const messages = await res.json();

    const chatBox = document.getElementById("chatBox");

    chatBox.innerHTML = "";

    messages.forEach(msg => {

        if(msg.sender === currentUser){

            chatBox.innerHTML += `
                <div class="message my-message">
                    <b>You</b>: ${msg.message}
                </div>
            `;

        }else{

            chatBox.innerHTML += `
                <div class="message other-message">
                    <b>${msg.sender}</b>: ${msg.message}
                </div>
            `;
        }
    });

    chatBox.scrollTop = chatBox.scrollHeight;
}

function logout(){

    socket.disconnect();

    currentUser = "";

    selectedUser = null;

    selectedUsername = "";

    document.querySelector(".container")
    .classList.add("hidden");

    document.querySelector(".auth-container")
    .style.display = "flex";

    document.getElementById("chatBox").innerHTML = "";

    document.getElementById("users").innerHTML = "";

    document.getElementById("chatWith")
    .innerText = "Chưa chọn người chat";

    // reset input login
    document.getElementById("loginUsername").value = "";

    document.getElementById("loginPassword").value = "";

    // reconnect socket
    socket.connect();
}