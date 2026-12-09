# AI Multi-Model Playground

## Galaxy and Monochrome

Open [Solaris](https://solaris-core.pages.dev/) and choose a visual mode. Both modes share the chatbot workspace. See [the version history](CHANGELOG.md) for the release catalog.

| Galaxy on desktop | Monochrome utility drawer |
| --- | --- |
| ![Galaxy workspace on desktop](docs/demo/galaxy.png) | ![Monochrome drawer at 773 pixels wide](docs/demo/monochrome-drawer.png) |

For local development, use Node 24, run `npm ci --ignore-scripts`, then `npm run dev`. Run `npm run lint`, `npm test`, and `npm run build` before publishing. Public chat uses a Pages Function and a shared quota Worker. The local Express server runs on loopback.


## 🚀 How to Export & Push to GitHub

When developing in Google AI Studio, the easiest and most secure way to push your project to GitHub is by using the built-in export features.

### Option 1: AI Studio Built-in Export (Highly Recommended)
1. In the Google AI Studio top-right corner, click on the **Settings Gear Icon** (or the main menu dropdown depending on your interface layout).
2. Click **Export to GitHub** (or **Download ZIP** if you prefer a manual upload).
3. Grant permission to your GitHub account.
4. Select your target repository or create a new one, and AI Studio will securely compile, commit, and push your entire codebase directly to your account.

---

### Option 2: Pushing via Local Terminal (If downloaded as a ZIP)
If you downloaded the code as a ZIP and extracted it locally, you can push it to your private or public GitHub repository by following these secure steps:

1. **Initialize Git & Stage Files**:
   ```bash
   git init
   git add .
   git commit -m "feat: initial commit from AI Studio"
   ```

2. **Configure Your GitHub Remote**:
   Create a new blank repository on GitHub (do NOT initialize it with a README or gitignore, as those are already included in this codebase). Then, copy your repository's URL:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git branch -M main
   ```

3. **Dealing with GitHub Authentication (Access Tokens & SSH)**:
   GitHub no longer accepts standard account passwords for git command-line authentication. You must use either an **SSH Key** or a **Personal Access Token (PAT)**:
   
   - **Using a Personal Access Token (PAT)**:
     1. Go to **Settings** -> **Developer Settings** -> **Personal Access Tokens** -> **Tokens (classic)** on GitHub.
     2. Generate a new token with the `repo` scope selected.
     3. Copy the token carefully.
     4. Paste this token as your password when running:
        ```bash
        git push -u origin main
        ```
   
   - **Using SSH (Alternative)**:
     If you have SSH configured, use the SSH remote URL:
     ```bash
     git remote set-url origin git@github.com:YOUR_USERNAME/YOUR_REPO_NAME.git
     git push -u origin main
     ```

---

## 🔒 Dealing with Secrets & API Keys (Strict Security)

This project has been thoroughly scrubbed of hardcoded developer credentials or fallback API keys. It utilizes extreme security compliance measures so that you can confidently host it on public platforms:

1. **Zero committed keys**: All active keys are configured via server-side system environment variables.
2. **Local browser overrides**: The UI contains an **"API Secrets"** menu in the header that lets end-users use their own keys securely (saved strictly in their browser's local `localStorage`).
3. **Automatic Ignore rules**: The `.gitignore` file is pre-configured to block any environment config files:
   ```gitignore
   # Ignore all local secrets configuration
   .env*
   !.env.example
   ```

### To Set Up Secrets Externally:
When deploying to **Vercel**, **Render**, **Heroku**, or **Cloud Run**, or running locally:
1. Rename `.env.example` to `.env` or create a new `.env` file at the root.
2. Fill in your secure credentials:
   ```env
   GEMINI_API_KEY="your_actual_gemini_key_here"
   OPENROUTER_API_KEY="your_actual_openrouter_key_here_if_using_multi_model"
   ```
3. Never reference or commit files named `.env` to public repositories.

---

## 💻 Local Workspace Command Guide

Initialize, compile, and boot your full-stack local server in seconds:

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server (Express + Vite Proxy)
```bash
npm run dev
```
Obeys port `3000` default and hosts the interactive workspace client.

### 3. Build & Produce Standalone Server Product
```bash
npm run build
npm run start
```
Bundles browser assets in `dist/` and runs a single compiled CJS production server safe from relative path issues.
