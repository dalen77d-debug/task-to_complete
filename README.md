# Simple To-Do List

Stack: HTML/CSS/Vanilla JS · Node.js + Express · MongoDB Atlas (Mongoose) · Nginx + PM2 on AWS EC2

```
todo-homework/
├── api/        (server.js, models/Todo.js, routes/todoRoutes.js, package.json, .env.example, .env)
├── frontend/   (index.html, style.css, script.js, config.js)
├── .gitignore
└── README.md
```

## ការពន្យល់ឯកសារ (Khmer)
- `api/server.js` – ចំណុចចាប់ផ្តើមនៃ server: ភ្ជាប់ MongoDB, ដាក់ CORS, និងភ្ជាប់ routes។
- `api/models/Todo.js` – កំណត់រចនាសម្ព័ន្ធ និងច្បាប់ validate របស់ task (title, priority, dueDate…)។
- `api/routes/todoRoutes.js` – API ទាំង ៦ (GET, GET/:id, POST, PUT, PATCH, DELETE) ព្រមទាំងការពិនិត្យ ID និង error។
- `api/package.json` – បញ្ជី package ដែលត្រូវការ (express, mongoose, cors, dotenv)។
- `api/.env.example` – ឧទាហរណ៍ការកំណត់ (ដាក់ក្នុង GitHub បាន)។ `api/.env` – តម្លៃពិតរបស់អ្នក (មិនដាក់ក្នុង GitHub)។
- `frontend/index.html` – ទំព័រសាមញ្ញ: ប្រអប់បន្ថែម task, tabs, និងបញ្ជី task។
- `frontend/style.css` – រចនាប័ទ្ម: ពណ៌ lavender, dark mode, responsive។
- `frontend/script.js` – ទាញទិន្នន័យពី API ដោយ Fetch, បង្ហាញ task, filter/sort/search, edit/delete។
- `frontend/config.js` – កំណត់ API URL (localhost ពេលអភិវឌ្ឍ, `/api` ពេល production)។
- `.gitignore` – បញ្ជីឯកសារដែល Git មិនត្រូវ upload (`.env`, `node_modules`)។

## 1. Run locally (ដំណើរការលើកុំព្យូទ័រ)
1. Install Node.js 18+ (https://nodejs.org).
2. `cd api && npm install`
3. Fill `api/.env` (see step 2), then `npm start` → "Connected to MongoDB Atlas".
4. Open `frontend/index.html` in the browser (or `npx serve frontend` in another terminal).

## 2. MongoDB Atlas
1. Create a free account at https://cloud.mongodb.com → create a free **M0** cluster.
2. **Database Access** → Add user (username + password; avoid special characters).
3. **Network Access** → Add IP: `0.0.0.0/0` for homework (or your EC2 public IP later).
4. **Connect → Drivers** → copy the connection string, put it in `api/.env`:
   `MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/taskflow?retryWrites=true&w=majority`

## 3. Test the API
```bash
curl http://localhost:5000/api/health
curl -X POST http://localhost:5000/api/todos -H "Content-Type: application/json" -d '{"title":"Test","priority":"high"}'
curl http://localhost:5000/api/todos
curl -X PATCH http://localhost:5000/api/todos/<ID> -H "Content-Type: application/json" -d '{"completed":true}'
curl -X PUT http://localhost:5000/api/todos/<ID> -H "Content-Type: application/json" -d '{"title":"Updated"}'
curl -X DELETE http://localhost:5000/api/todos/<ID>
curl -X POST http://localhost:5000/api/todos -H "Content-Type: application/json" -d '{"title":""}'   # 400 error
curl http://localhost:5000/api/todos/abc    # 400 Invalid task ID
```

## 4. Upload to GitHub
```bash
cd todo-homework
git init && git add . && git commit -m "TaskFlow"
git branch -M main
git remote add origin https://github.com/<your-username>/todo-homework.git
git push -u origin main
```
Check on GitHub that `.env` is NOT uploaded.

## 5. Deploy on AWS EC2
**a) Launch instance:** Ubuntu 22.04, t2.micro, create/download a key pair (.pem).
**b) Security Group inbound rules:** SSH (22) from My IP · HTTP (80) from 0.0.0.0/0. (Do NOT open 5000; Nginx reaches it locally.)
**c) Connect:** `chmod 400 key.pem && ssh -i key.pem ubuntu@<PUBLIC_IPV4>`
**d) Install:**
```bash
sudo apt update && sudo apt install -y git nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```
**e) Clone + configure:**
```bash
cd ~ && git clone https://github.com/<your-username>/todo-homework.git
cd todo-homework/api && npm install --omit=dev
cp .env.example .env && nano .env     # paste MongoDB URI; set CORS_ORIGIN=http://<PUBLIC_IPV4>
```
In Atlas Network Access, allow the EC2 public IP (or 0.0.0.0/0).
**f) PM2:**
```bash
pm2 start server.js --name taskflow-api
pm2 save && pm2 startup     # run the command it prints
```
**g) Nginx:** `sudo nano /etc/nginx/sites-available/taskflow`
```nginx
server {
    listen 80;
    server_name _;

    root /home/ubuntu/todo-homework/frontend;
    index index.html;

    location / { try_files $uri $uri/ /index.html; }

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/taskflow /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx
chmod o+x /home/ubuntu /home/ubuntu/todo-homework   # let Nginx read the frontend files
```

## 6. Test deployment
- Browser: `http://<PUBLIC_IPV4>` → app loads; add/edit/complete/delete a task, refresh to confirm persistence.
- `curl http://<PUBLIC_IPV4>/api/health` → `{"status":"ok"}`

## Troubleshooting
| Problem | Fix |
|---|---|
| Site won't open | Security Group must allow port 80; `sudo systemctl status nginx` |
| 403 Forbidden | Run the `chmod o+x` commands above |
| 502 Bad Gateway | API down: `pm2 logs taskflow-api`, `pm2 restart taskflow-api` |
| MongoDB connection failed | Check password, URI, and Atlas Network Access IP list |
| Tasks fail to load | Browser DevTools → Network; confirm `/api/todos` returns JSON |
| Updated code not showing | `git pull && pm2 restart taskflow-api` (hard refresh the browser) |
