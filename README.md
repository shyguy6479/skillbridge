# SkillBridge

A hackathon web app for setting a career target, seeing gaps against a role, and turning learning into evidence.

## Try it

1. With Node 24, run `npm ci --omit=optional --ignore-scripts`, then `npm start` or `npm run dev`. Open the printed URL (default `http://127.0.0.1:8000`). Both commands build and serve the optimized site locally. Restart after editing the source files. Opening the HTML file directly prevents browser modules from loading. If you previously used `http://localhost:8000`, keep using that address to access your saved data.
2. Choose **Build my skill plan**. Enter a role and review its suggested requirements, or enter your own list. Then enter your education and profile details and list the skills you already have. For an older plan with no requirements, choose **Edit requirements** and save your reviewed list.
3. Upload a résumé (PDF, DOCX, or TXT, up to 10 MB) or continue without one. Your saved file stays in browser storage and can be downloaded, replaced, or removed. In your plan, choose **Find skills in my saved résumé** to check for missing skills mentioned in the file. Only the skills you confirm are added to your profile as self-reported skills.
4. Use the roadmap to see your next action. Your plan remembers lesson and practice progress for each skill. Drafts started from your plan survive refreshes in the same tab when session storage is available. Choose **Save evidence** to add a finished project to your profile.
5. In **Compare a job**, paste a job description and leave requirements blank for automatic suggestions, or enter the skills yourself. Paste résumé text, read a file once without saving it, or use a saved file. Paste text manually for scanned or locked files. Review the results and choose **Build a plan from these skills** to carry over only the skill names, with missing mentions first. Comparison text clears on exit.
6. For a custom role, provide an editable requirements list. A real job listing can be added after setup, and only an explicit click opens its employer link.

## Accounts and storage

- Choose **Sign in** and then **Create account**. Sign in with the same username and password on another device. Use a password manager because there is no email reset. **Account** lets you sign out, change your password or permanently delete the account.
- Guests keep their existing browser-only plans. To transfer one, check **Move my guest profile and plan** when creating an account or signing into an empty account. A transfer removes the guest copy after the server accepts it. Signed-in profiles, roles, saved evidence, course links, checklists and milestones sync to PostgreSQL. Résumé files, comparison text and unsaved drafts stay local.
- Wait for **Saved** before changing devices. Reopen the plan or refresh to load updates. A stale device cannot silently overwrite newer changes. If you see a conflict, copy your unsaved edits before reloading the saved plan. Plans are limited to 512 KB per account.
- To enable accounts locally, set the server environment variable `DATABASE_URL` to a dedicated PostgreSQL database before running `npm start`. For instance, with a local PostgreSQL server and permission to create databases, run `createdb skillbridge_dev` and then `DATABASE_URL=postgresql://localhost/skillbridge_dev npm start`. Guest mode also runs without a database. Production uses the Vercel Node function in `api/account.js` and a production-only Neon connection. Keep credentials outside the repository and the static build.
- On first use the server creates `sb_users`, `sb_sessions` and `sb_attempts`. It uses salted scrypt password hashes, a 30-day HTTP-only session cookie, server-side session revocation, same-origin requests and database-backed throttling. Production requires HTTPS.
- With Chrome installed, run `npm run test:accounts` with `DATABASE_URL` pointing at a **test** database. The suite creates temporary accounts, tests cross-device sync, checks session and file isolation, and removes the accounts. Set `SKILLBRIDGE_URL` instead to run against a deployment you control.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript. No model API keys or paid services. Newsreader and DM Sans are served locally under the SIL Open Font License. Pinned PDF.js (Apache-2.0) and fflate (MIT) are copied into the static build so document text stays in the browser.
- Job matching is rule-based. There is no automatic job feed, payment processing, or application submission.
- Use **Add a job or course** from the plan to enter a real role and a reviewed list of required skills. The application preview only offers to open an official HTTPS application link when one was entered.
- Saved learning resources appear under **Learning**. Courses for the selected skill appear first.
- Run `npm test` for unit tests. Run `npm run test:browser` with Google Chrome installed to exercise the main flows in temporary browser profiles using synthetic documents. To repeat the browser suite against a deployment, run `SKILLBRIDGE_URL=https://your-deployment.example/ node --test checks/browser.mjs`.
- Edit the sources in `dist/`. Vercel and the local server use the output in `build/`. Running `npm run build` recreates that directory.

## Loading performance

The build bundles application code and CSS in the HTML. Document readers load only when needed. The browser downloads one of three WebP sizes and two local font files. These files use content-based names so new releases can update them while browsers keep unchanged files cached.

The static Newsreader fonts in `dist/assets/` were created with FontTools from the pinned Fontsource Latin standard variable fonts. The upright instance uses weight 490 and optical size 54. The italic uses weight 440 and optical size 60, subset to “Build the skills.” and digits 0–9. Update that subset if the italic text changes. The original high-resolution illustration remains in `dist/crossing.webp` and is excluded from the production output.
