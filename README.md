<!--
  FocusGuard — Chrome productivity extension
  Update the preview images below when screenshots are added to the repository.
-->

<div align="center">
  <img src="public/logo.png" alt="FocusGuard logo" width="104" />

  <h1>FocusGuard</h1>
  <p><strong>Take control of your time. Protect your focus.</strong></p>
  <p>A Chrome extension that helps you block distracting websites, build focused work sessions, understand your browsing habits, and stay motivated with productivity gamification.</p>

  <p>
    <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Manifest V3" />
    <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite" />
  </p>

  <p>
    <a href="#-features">Features</a> ·
    <a href="#-screenshots">Screenshots</a> ·
    <a href="#-getting-started">Getting Started</a> ·
    <a href="#-usage">Usage</a> ·
    <a href="#-project-structure">Project Structure</a>
  </p>
</div>

---

## ✨ About FocusGuard

Distractions are only one click away. **FocusGuard** puts practical tools for healthier browsing and intentional work directly in your Chrome browser.

Use it to put time limits on distracting websites, run a structured Pomodoro session in a dedicated timer tab, review where your browsing time goes, and earn progress as you build consistent focus habits.

## 🚀 Features

### 🛡️ Website blocking
- Add websites to your personal block list using a domain or URL.
- Choose a **timed block** by entering a duration in minutes, or leave the timer empty for a **permanent block**.
- See all blocked websites and their remaining time.
- Remove a website from the block list whenever you need to.
- Blocking a domain also covers its subdomains.

### ⏱️ Pomodoro focus mode
- Work in structured **25-minute focus sessions**.
- Take an automatic **5-minute short break** between focus sessions.
- After four completed focus sessions, take a long break.
- Choose a long-break duration of **15, 20, or 30 minutes**.
- Start, pause, resume, reset, or skip the current phase.
- Open the timer in a dedicated tab so it stays visible while you work.
- Get an audio alert when a timer phase completes.

### 📊 Daily usage insights
- Track time spent on websites throughout the day.
- See your total screen time for the day.
- Identify your most-visited websites with a ranked top-sites list.
- Explore usage with bar and distribution charts.

### 🎮 Gamification & progress
- Earn XP for completing focus sessions.
- Build daily focus streaks and track your best streak.
- Level up as you earn experience points.
- Complete weekly productivity challenges.
- Unlock achievement badges as you reach milestones.

## 📸 Screenshots

Explore the FocusGuard interface across its main productivity tools.

### 🧠 Focus Mode

Stay on track with a dedicated Pomodoro timer, session progress, and configurable long breaks.

<p align="center">
  <img src="screenshots/focus-mode.webp" alt="FocusGuard Focus Mode showing the 25-minute Pomodoro timer" width="360" />
</p>

### 🛡️ Website Blocking

Add distracting websites to your block list with an optional timer, then manage your blocked sites from the extension.

<p align="center">
  <img src="screenshots/website-blocking.webp" alt="FocusGuard website blocking screen" width="360" />
</p>

### 📊 Usage Insights

Understand your browsing habits with daily screen-time totals, a top-sites list, and usage charts.

<p align="center">
  <img src="screenshots/usage-insights.webp" alt="FocusGuard daily usage insights and top websites" width="360" />
</p>

### 🏆 Gamification

Build consistency through XP, levels, daily streaks, weekly challenges, and achievement badges.

<p align="center">
  <img src="screenshots/gamification.webp" alt="FocusGuard gamification dashboard with levels and weekly challenges" width="360" />
</p>

## 🧰 Tech Stack

| Technology | Purpose |
|---|---|
| [React 18](https://react.dev/) | Component-based user interface |
| [TypeScript](https://www.typescriptlang.org/) | Typed application logic |
| [Vite](https://vitejs.dev/) | Development server and production build |
| [Tailwind CSS](https://tailwindcss.com/) | Utility-first styling |
| [shadcn/ui](https://ui.shadcn.com/) & [Radix UI](https://www.radix-ui.com/) | Accessible UI primitives |
| [Recharts](https://recharts.org/) | Usage charts and visualizations |
| [Lucide](https://lucide.dev/) | Interface icons |
| Chrome Extension APIs | Storage, tabs, alarms, navigation and background processing |

The extension uses **Manifest V3** with a background service worker and content script. Extension data is stored locally with Chrome's `storage` API.

## 📦 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (an active LTS version is recommended)
- npm (included with Node.js)
- Google Chrome

### 1. Clone the repository

```bash
git clone https://github.com/Sabbirhossain97/FocusGuard-Chrome-Extension.git
cd FocusGuard-Chrome-Extension
```

### 2. Install dependencies

```bash
npm install
```

### 3. Build the extension

```bash
npm run build
```

Vite generates the production build in the `dist/` directory. The build is configured with both the popup (`index.html`) and dedicated focus timer (`focus.html`) entry points, along with the extension assets from `public/`.

### 4. Load it in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the generated `dist/` folder from this project.
5. Pin **FocusGuard** to your Chrome toolbar for quick access.

> **Note:** Load the built `dist/` directory, not the project root. After making code changes, run `npm run build` again and reload the extension from `chrome://extensions`.

## 💻 Local Development

Start the Vite development server:

```bash
npm run dev
```

The development server is configured to use port `8080`.

Available scripts:

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create the production build |
| `npm run build:dev` | Build using Vite's development mode |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

The Vite development server is useful for working on the interface. To test Chrome extension APIs such as website blocking and background alarms, build the project and load the `dist/` folder in Chrome.

## 🧭 Usage

1. **Block distractions:** Enter a website such as `youtube.com`. Optionally set a duration in minutes, then click **Block Site**.
2. **Manage your list:** Review the blocked sites and their remaining time. Unblock a site when needed.
3. **Start focusing:** Open FocusGuard and start a focus session. The dedicated timer tab provides session controls and progress.
4. **Review your habits:** Check Daily Usage Insights to see total screen time, top sites, and charts.
5. **Keep building momentum:** Complete focus sessions to earn XP, maintain streaks, finish weekly challenges, and unlock badges.

## 🗂️ Project Structure

```text
FocusGuard-Chrome-Extension/
├── public/
│   ├── background.js       # Extension service worker
│   ├── content.js          # Website interaction and tracking
│   ├── manifest.json       # Chrome Manifest V3 configuration
│   ├── blocked.html        # Blocked-page UI
│   ├── blocked.js          # Blocked-page behavior
│   ├── offscreen.html      # Offscreen document for audio
│   ├── offscreen.js        # Timer completion sound
│   └── icon*.png           # Extension icons
├── src/
│   ├── components/
│   │   ├── AddBlockSite.tsx
│   │   ├── BlockedSitesList.tsx
│   │   ├── FocusMode.tsx
│   │   ├── GameHub.tsx
│   │   └── UsageInsights.tsx
│   ├── lib/
│   │   ├── focusGuardApi.ts
│   │   ├── pomodoro.ts
│   │   ├── game.ts
│   │   └── domain.ts
│   ├── pages/
│   │   ├── Index.tsx
│   │   └── FocusTimer.tsx
│   └── main.tsx
├── focus.html              # Dedicated timer entry point
├── index.html              # Extension popup entry point
├── package.json
└── vite.config.ts
```

## 🔐 Permissions

FocusGuard requests the following Chrome permissions, as declared in `public/manifest.json`:

| Permission | Why it is used |
|---|---|
| `storage` | Save blocked sites, usage data, timer state and progress locally |
| `tabs` | Open/focus the dedicated timer tab and work with browser tabs |
| `alarms` | Schedule background timer events |
| `webNavigation` | Support website blocking and navigation handling |
| `offscreen` | Play the focus-session completion sound |

The extension also declares access to all URLs so it can apply website blocking and collect time spent on visited websites. Usage tracking is intended to help you understand your own browsing activity.

## 🛣️ Roadmap

Ideas for future development:

- [ ] Add configurable focus-session and short-break durations.
- [ ] Add exportable usage reports.
- [ ] Add more productivity challenges and achievement badges.
- [ ] Add optional schedules for recurring website blocks.
- [ ] Publish on the Chrome Web Store.

Have an idea? Feel free to open an issue or submit a pull request.

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome.

1. Fork the repository.
2. Create a branch: `git checkout -b feat/your-feature`.
3. Make your changes and run `npm run lint` and `npm run build`.
4. Commit your work: `git commit -m "Add: your feature"`.
5. Push your branch and open a pull request.

## 👨‍💻 Author

**Sabbir Hossain**

- GitHub: [@Sabbirhossain97](https://github.com/Sabbirhossain97)

---

<div align="center">
  <p><strong>Stay intentional. Stay focused. Guard your time. 🛡️</strong></p>
  <sub>Built to make focused work a little easier, one session at a time.</sub>
</div>
