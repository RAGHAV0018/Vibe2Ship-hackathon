# AI Productivity Companion - Google Cloud Platform (GCP) Deployment Guide

This guide details how to deploy your React + Node.js + SQLite project to Google Cloud Platform (GCP) completely **for free** (using the GCP Always Free tier), ensuring your environment variables (`.env`) are kept secure and never exposed.

---

## 🔒 Security Rule: Do NOT Upload `.env` Files
Your `.env` file contains sensitive information like your `GEMINI_API_KEY`, `JWT_SECRET`, and `BREVO_API_KEY`. 
1. Ensure `.env` is added to your `.gitignore` file:
   ```bash
   # Add this line to your root .gitignore file:
   .env
   ```
2. When deploying to the cloud, you will **manually configure these variables** in the hosting environment (GCP Console or shell environment) instead of uploading the file.

---

## ⚡ Option 1: Deploy on Google Compute Engine (VM)
*This is the **easiest** and **highly recommended** method for SQLite databases. GCP offers a permanently free VM instance.*

### GCP Always Free VM Tier Specifications:
* **Machine Type**: `e2-micro` (2 vCPUs, 1 GB RAM)
* **Region**: `us-central1` (Iowa), `us-east1` (South Carolina), or `us-west1` (Oregon)
* **Disk**: 30 GB standard persistent HDD
* **Cost**: $0.00/month (perpetual free tier, no billing charge)

---

### Step-by-Step VM Deployment Flow:

#### Step 1: Create the Virtual Machine (VM)
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select **Compute Engine** $\rightarrow$ **VM Instances** and click **Create Instance**.
3. Configure the VM:
   * **Name**: `productivity-companion`
   * **Region**: Choose `us-central1` (Iowa), `us-east1`, or `us-west1`.
   * **Machine configuration**: Select **General-purpose** $\rightarrow$ **E2** $\rightarrow$ **e2-micro** (under "Shared-core").
   * **Boot disk**: Select **Ubuntu** (22.04 LTS or 24.04 LTS) and change size to **30 GB**.
   * **Firewall**: Check both **Allow HTTP traffic** and **Allow HTTPS traffic**.
4. Click **Create**.

#### Step 2: Configure GCP Network Firewall
Since your frontend runs on port `3000` and the API runs on port `5000`, you must open these ports:
1. Search for **VPC Network** $\rightarrow$ **Firewall** in the GCP search bar.
2. Click **Create Firewall Rule**:
   * **Name**: `allow-app-ports`
   * **Targets**: Select *All instances in the network*.
   * **Source IPv4 ranges**: `0.0.0.0/0`
   * **Protocols and ports**: Select *Specified protocols and ports*, check **tcp**, and enter `3000,5000`.
3. Click **Create**.

#### Step 3: Connect to the VM and Install Node.js
1. On your VM Instances screen, click the **SSH** button next to your instance.
2. In the terminal pop-up, update system packages and install Node.js:
   ```bash
   sudo apt update
   sudo apt install -y curl git build-essential
   
   # Install Node.js 22 LTS
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Verify installations
   node -v
   npm -v
   ```

#### Step 4: Clone Your Project
1. Clone your project repository onto the VM:
   ```bash
   git clone <YOUR_GITHUB_REPOSITORY_URL>
   cd GOOGLE_VIBECODE
   ```
2. Install all dependencies for both directories:
   ```bash
   npm run install:all
   ```

#### Step 5: Configure Production Settings
Create the backend `.env` file directly on the VM:
1. Open the nano editor:
   ```bash
   nano backend/.env
   ```
2. Paste your production environment variables (do NOT upload your local key values to GitHub, copy/paste them here manually!):
   ```env
   PORT=5000
   JWT_SECRET=use_a_strong_random_string_here
   GEMINI_API_KEY=your_gemini_api_key
   BREVO_API_KEY=your_brevo_api_key
   BREVO_SENDER_EMAIL=your_sender_email
   BREVO_SENDER_NAME=Productivity AI
   NODE_ENV=production
   ```
3. Press `CTRL + O` then `Enter` to save, and `CTRL + X` to exit.

#### Step 6: Start the Application using PM2 (Background Manager)
To prevent the application from stopping when you close your SSH terminal, use the PM2 process manager:
1. Install PM2 globally:
   ```bash
   sudo npm install pm2 -g
   ```
2. Start the backend:
   ```bash
   cd backend
   pm2 start server.js --name "productivity-backend"
   ```
3. Build and start the frontend:
   ```bash
   cd ../frontend
   # Update production API endpoint before building
   nano src/main.jsx # Or confirm Vite configuration points to port 5000
   npm run build
   
   # Serve frontend on port 3000
   sudo npm install -g serve
   pm2 start "serve -s dist -l 3000" --name "productivity-frontend"
   ```
4. Save PM2 state so it auto-restarts if the VM rebooted:
   ```bash
   pm2 save
   pm2 startup
   ```
5. Your application is now live on `http://<YOUR_VM_EXTERNAL_IP>:3000`!

---

## ☁️ Option 2: Serverless (GCP Cloud Run + Firebase)
*Google Cloud Run runs containers serverlessly, charging $0.00 if traffic is low. Firebase Hosting serves the React frontend.*

### Step 1: Prepare the Backend Container
1. Create a `backend/Dockerfile` in your root folder:
   ```dockerfile
   FROM node:22-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --production
   COPY . .
   EXPOSE 5000
   CMD ["node", "server.js"]
   ```

### Step 2: Deploy Backend to Google Cloud Run
1. Install the [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) locally.
2. Initialize and authenticate Google CLI:
   ```bash
   gcloud init
   gcloud auth login
   ```
3. Build and deploy the backend container:
   ```bash
   cd backend
   gcloud run deploy productivity-backend \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```
4. Set Environment Variables securely in the console (or via flags):
   ```bash
   gcloud run services update productivity-backend \
     --set-env-vars="GEMINI_API_KEY=your_key,JWT_SECRET=secret,BREVO_API_KEY=key,BREVO_SENDER_EMAIL=mail"
   ```
5. The CLI will output a live URL (e.g. `https://productivity-backend-xxxx.run.app`). Copy this link!

> [!WARNING]
> **Cloud Run SQLite Constraint**: Cloud Run instances are stateless. If a container stops or goes idle, SQLite database changes will be reset.
> To persist SQLite data serverlessly, you must mount a **Cloud Storage bucket** as a volume, OR switch the production database connection to a free remote PostgreSQL service (like Neon.tech or Supabase).

### Step 3: Deploy Frontend to Firebase Hosting
Firebase Hosting has a permanent free tier and serves static Vite assets.
1. Install Firebase tools globally:
   ```bash
   npm install -g firebase-tools
   ```
2. Build your frontend Vite app pointing to the deployed Cloud Run Backend URL:
   ```bash
   cd frontend
   # Edit configuration to point to the Cloud Run API URL
   npm run build
   ```
3. Initialize Firebase:
   ```bash
   firebase login
   firebase init hosting
   ```
   * Select your project.
   * Public directory: `dist`
   * Configure as single-page app: **Yes**
   * Overwrite index.html: **No**
4. Deploy to Firebase:
   ```bash
   firebase deploy --only hosting
   ```
5. Your React app is live on a secure HTTPS domain (e.g. `https://your-project.web.app`) for free!