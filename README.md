# SkillBridge

A hackathon web app for setting a career target, seeing gaps against a role, and turning learning into evidence.

## Try it

1. With Node 24, run `npm ci --omit=optional --ignore-scripts`, then `npm start` or `npm run dev`. Open the printed URL (default `http://127.0.0.1:8000`). Both commands build the résumé readers and serve the site locally. Opening the HTML file directly prevents browser modules from loading. If you previously used `http://localhost:8000`, keep using that address to access your saved data.
2. Choose **Build my skill plan**. Enter a role and review its suggested requirements, or enter your own list. Then enter your education and profile details and list the skills you already have. For an older plan with no requirements, choose **Edit requirements** and save your reviewed list.
3. Upload a résumé (PDF, DOCX, or TXT, up to 10 MB) or continue without one. Your file stays in browser storage and can be downloaded, replaced, or removed. It is never sent.
4. Use the roadmap to see the current stage and next action. Open the next lesson, try the practice task, and save an artifact. A lesson visit alone does not add evidence.
5. **Compare a job** is optional: paste a real job description, review the required skills, and paste résumé text or explicitly extract it from your saved file. The comparison shows matching text and skill gaps, not hiring odds. Comparison text is not saved. Scanned or locked files can use pasted text.
6. For a custom role, provide an editable requirements list. A real job listing can be added after setup, and only an explicit click opens its employer link.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript. No model API keys or paid services. Newsreader and DM Sans are served locally under the SIL Open Font License. Pinned PDF.js (Apache-2.0) and fflate (MIT) are copied into the static build so document text stays in the browser.
- Profiles, role data, and practice are stored in this browser. Start with your own details; no example person is prefilled.
- Job matching is rule-based. There is no automatic job feed, account syncing, payment processing, or application submission.
- Use **Add a job or course** from the plan to enter a real role and a reviewed list of required skills. The application preview only offers to open an official HTTPS application link when one was entered.
- Saved learning resources appear under **Learning**. Courses for the selected skill appear first.
- Run `npm test` for unit tests. Run `npm run test:browser` with Google Chrome installed to exercise the main flows in temporary browser profiles using synthetic documents.
- Vercel runs `npm run build` to build the local parser assets and fonts and serves the static `dist` directory.
