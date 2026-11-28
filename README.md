# Kinsus Interview Coach

An independent, offline-capable study app for entry-level semiconductor manufacturing interviews in Taiwan. The practice questions are unofficial. The application has no account, backend, API key, or paid service.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build with the service worker:

```sh
npm run lint
npm run typecheck
npm run build
npm test
npm run preview
```

The development server omits the service worker so cached assets do not interfere with editing. Production assets, icons, and the app shell are precached on the first successful load. Offline support starts after installation of the service worker completes. Close and reopen existing tabs after a new deployment if they have been open for a long time.

## Study workflow

- Use the dashboard to review daily activity, question ratings, lesson progress, and recent mock sessions. Readiness is the sum of the most recent difficulty ratings divided by three times the question count. Unrated questions count as zero and ratings range from one for Difficult to three for Easy. This is a study indicator.
- Search questions, filter by category, bookmark items, and keep notes or a personal answer. Answers that depend on a real event or availability include guidance for substantiating the facts.
- Run a timed mock interview in Beginner, Intermediate, Advanced, or Strict mode. Save the session after reviewing the summary. A fixed-rule word count and keyword check support an eight-part self-evaluation rubric. Confidence and rubric scores are self-reported.
- Flashcards return after 10 minutes for Difficult, one day for Moderate, and three or more days for Easy. The due queue shows difficult cards first and opens automatically when you enter Flashcards with reviews due.
- The technical learning center includes 18 short lessons with a concept diagram, production example, and quiz. Communication lessons cover answer structure, delivery, and credible follow-ups. Mandarin uses Traditional Chinese, Pinyin, and English.
- Speech synthesis and optional dictation use browser features. Voice availability depends on device, language, and browser settings. Dictation may require internet access and use the browser provider’s speech service. Reminders are checked while the app is open.

## Private answers and backup

Progress, notes, edits, and imported answer packs are stored in the current browser. Use **Study Tools → Export progress** to back up or transfer your work. Exported files can contain private material.

Use **Study Tools → Import answer pack** to install a separate local JSON file. The pack is an object keyed by question ID with `answer` and `alternate` strings.

```json
{
  "personal-introduction-1": {
    "answer": "Example of your own answer.",
    "alternate": "A shorter version in your own words."
  }
}
```

Personal answer packs and exports belong outside the source repository and build directory.

## Update the question bank

Edit `src/questions.ts`. Each category contains question rows with the prompt, concise answer, alternate answer, interviewer focus, comma-separated keywords, follow-up, and common mistake. The mapping builds each card’s explanation, interviewer intent, second follow-up, difficulty, and priority. Check those values when adding questions. Add new entries at the end of their category to preserve existing question IDs, which use the category slug and row number. Keep category names and existing question positions stable for saved progress. Update `src/learning.ts` for technical lessons, communication guides, or Mandarin vocabulary. Run lint, type checking, and the production build before updating the repository.

## GitHub Pages deployment

The configured destination is [robdojo88science/Kinsus](https://github.com/robdojo88science/Kinsus). The expected Pages URL is [robdojo88science.github.io/Kinsus/](https://robdojo88science.github.io/Kinsus/).

1. Authenticate with a GitHub account that can push to the repository and configure Pages. Use `gh auth status`, `gh api user --jq .login`, and `gh api repos/robdojo88science/Kinsus --jq .permissions` to verify access.
2. Verify the remote with `git remote -v` and its branch history with `git ls-remote origin`. Push the initial commit with `git push -u origin main` if the repository is still empty. If a remote branch now exists, fetch and integrate the changes before pushing.
3. In the repository’s **Settings → Pages**, choose **GitHub Actions** as the build source.
4. Under **Actions → Deploy to GitHub Pages**, run the workflow on `main` if needed. The workflow installs the locked dependencies, lints, type checks, builds, uploads `dist`, runs the production DOM and offline-cache smoke tests, and deploys. Vite derives the repository base path from the Actions environment.
5. Open the deployment URL from the workflow and verify the dashboard and an end-to-end practice flow. To check offline support, wait for the service worker to become ready, take the browser offline, then reload.

## Install on iPhone or iPad

Open the deployed HTTPS URL in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if Safari offers it, then tap **Add**. Open the home-screen icon once while online. If progress from a different browser or installation is missing, export it there and use **Study Tools → Import progress** in the installed app.

## Company information

Confirm role requirements and recruitment details against the current job posting and the [official Kinsus website](https://www.kinsus.com.tw/en).
