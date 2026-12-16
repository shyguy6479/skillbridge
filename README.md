# SkillBridge

A hackathon web app for setting a career target, seeing gaps against a role, and turning learning into evidence.

## Try it

1. Run `python3 -m http.server 8000 --directory dist` and visit `http://localhost:8000`.
2. Choose **Build My Skill Plan**. Type a target role, enter your education and profile details, and list skills on the separate skills screen.
3. Upload a résumé (PDF, DOCX, or TXT, up to 10 MB) or continue without one. Your file stays in browser storage and can be downloaded, replaced, or removed; it is not parsed or sent.
4. Use the roadmap to see the current stage and next action. Open the next lesson, try the practice task, and save an artifact. A lesson visit alone does not add evidence.
5. For a custom role, provide an editable requirements list. A real job listing can be added after setup, and only an explicit click opens its employer link.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript. No model API keys or paid services.
- Profiles, role data, and practice are stored in this browser. Start with your own details; no example person is prefilled.
- Job matching is rule-based. There is no automatic job feed, account syncing, payment processing, or application submission.
- Use **Add a real job listing** from the plan to enter a real role and a reviewed list of required skills. The application preview only offers to open an official HTTPS application link when one was entered.
- Tests: `node --test`. Vercel serves the static `dist` directory without a build.
